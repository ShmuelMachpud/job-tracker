import { computed, inject, Injectable, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { from, mergeMap, Observable, tap, toArray } from 'rxjs';

import { NextActionUpdate } from '../../activities/models/activity';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { ApplicationsApi } from '../data/applications-api';
import { computeMetrics } from '../logic/application-metrics';
import { getFollowUps } from '../logic/follow-ups';
import { sortApplications } from '../logic/sort-applications';
import { todayIsoDate } from '../logic/iso-date';
import { ApplicationDetailsRequest } from '../models/application-details-request';
import { ApplicationStatus } from '../models/application-status';
import { CreateApplicationRequest } from '../models/create-application-request';
import { JobApplication } from '../models/job-application';

/** כמה בקשות שינוי סטטוס נשלחות לשרת בבת אחת בהעברה לארכיון. */
const ARCHIVE_CONCURRENCY = 4;

export type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

@Injectable({ providedIn: 'root' })
export class ApplicationsStore {
  private readonly api = inject(ApplicationsApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly organizations = inject(OrganizationsStore);

  private readonly items = signal<JobApplication[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /** כל ההגשות, החדשה ביותר למעלה (לפי תאריך ושעת הגשה). */
  readonly applications = computed(() => sortApplications(this.items()));

  /** המדדים מחושבים על כל המשרות, בלי קשר לסינון במסך. */
  readonly metrics = computed(() => computeMetrics(this.items()));

  readonly followUps = computed(() => getFollowUps(this.items(), todayIsoDate()));

  load(): void {
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (applications) => {
        this.items.set(applications);
        this.state.set('loaded');
      },
      error: () => this.state.set('error'),
    });
  }

  /** טוען רק אם עוד לא נטען, כדי שמעבר בין מסכים לא יטען הכול מחדש. */
  ensureLoaded(): void {
    if (this.state() === 'idle' || this.state() === 'error') {
      this.load();
    }
  }

  /** משרה שהשתנתה בשרת דרך פעולה אחרת (למשל "שלחתי קו״ח" שעדכן את הסטטוס). */
  replace(updated: JobApplication): void {
    this.items.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
  }

  /** איש קשר נמחק: השרת כבר ניתק אותו מהמשרות, וכאן מעדכנים את העותק שבזיכרון. */
  detachPerson(personId: string): void {
    this.items.update((list) =>
      list.map((item) => ({
        ...item,
        people: item.people.filter((person) => person.personId !== personId),
      })),
    );
  }

  /** חברה, חברת השמה או פלטפורמה נמחקה: השרת כבר ניתק אותה מהמשרות. */
  detach(field: 'employerId' | 'agencyId' | 'platformId', id: string): void {
    this.items.update((list) =>
      list.map((item) =>
        item[field] === id
          ? { ...item, [field]: null, ...(field === 'employerId' ? { employerName: null } : {}) }
          : item,
      ),
    );
  }

  /** חברה שונתה: מעדכנים את השם שמוצג במשרות שלה. */
  renameEmployer(employerId: string, name: string): void {
    this.items.update((list) =>
      list.map((item) => (item.employerId === employerId ? { ...item, employerName: name } : item)),
    );
  }

  /** מחזיר Observable כי מי שקרא צריך לדעת אם השמירה הצליחה (למשל כדי לסגור חלון). */
  create(request: CreateApplicationRequest): Observable<JobApplication> {
    return this.api.create(request).pipe(
      tap((created) => {
        this.items.update((list) => [...list, created]);
        this.refreshCatalogs(request.details);
      }),
    );
  }

  update(id: string, request: ApplicationDetailsRequest): Observable<JobApplication> {
    return this.api.update(id, request).pipe(
      tap((updated) => {
        this.replace(updated);
        this.refreshCatalogs(request);
      }),
    );
  }

  /** "בוצע" ו"דחייה" מהמסך הראשי: משנה רק את הפעולה הבאה. */
  setNextAction(id: string, update: NextActionUpdate): Observable<JobApplication> {
    return this.api.setNextAction(id, update).pipe(tap((updated) => this.replace(updated)));
  }

  /** שם חדש של חברה או חברת השמה נוסף לרשימה בשרת. טוענים אותה מחדש כדי שיופיע. */
  private refreshCatalogs(details: ApplicationDetailsRequest): void {
    this.organizations.refreshIfUnknown(details.employerName);
    this.organizations.refreshIfUnknown(details.agencyName);
  }

  delete(id: string): Observable<void> {
    return this.api
      .delete(id)
      .pipe(tap(() => this.items.update((list) => list.filter((item) => item.id !== id))));
  }

  changeStatus(id: string, status: ApplicationStatus): void {
    this.api.changeStatus(id, status).subscribe({
      next: (updated) => this.replace(updated),
      error: () => {
        this.snackBar.open('שינוי הסטטוס נכשל. הרשימה נטענה מחדש.', 'סגור', { duration: 5000 });
        this.load();
      },
    });
  }

  /**
   * מעביר כמה משרות לארכיון בסטטוס "אין מענה". השרת שומר את השינוי בהיסטוריה של כל משרה.
   * כל משרה נשמרת לבד, ומה שנשמר מתעדכן במסך מיד.
   */
  archiveAsNoResponse(ids: readonly string[]): Observable<JobApplication[]> {
    return from(ids).pipe(
      mergeMap((id) => this.api.changeStatus(id, 'noResponse'), ARCHIVE_CONCURRENCY),
      tap((updated) => this.replace(updated)),
      toArray(),
    );
  }
}
