import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { NextActionUpdate } from '../../activities/models/activity';
import { ApplicationsStore, LoadState } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { PeopleApi } from '../data/people-api';
import { Person, PersonRequest } from '../models/person';

@Injectable({ providedIn: 'root' })
export class PeopleStore {
  private readonly api = inject(PeopleApi);
  private readonly applications = inject(ApplicationsStore);
  private readonly organizations = inject(OrganizationsStore);

  private readonly items = signal<Person[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /** כל המגייסים, לפי שם. */
  readonly people = computed(() =>
    [...this.items()].sort((a, b) => a.name.localeCompare(b.name, 'he')),
  );

  /** חיפוש מהיר לפי מזהה, למשל כדי להציג את שם המגייס בשורה של משרה. */
  readonly byId = computed(() => new Map(this.items().map((item) => [item.id, item])));

  /**
   * שם הארגון שבו האדם עובד.
   * פונקציית חץ, כדי שאפשר יהיה להעביר אותה כמו שהיא ללוגיקה.
   */
  readonly orgOf = (person: Person): string | null =>
    this.organizations.nameOf(person.organizationId);

  load(): void {
    // שמות החברות וחברות ההשמה מוצגים ליד כל איש קשר
    this.organizations.ensureLoaded();
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (people) => {
        this.items.set(people);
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

  /** אדם שהשתנה בשרת דרך פעולה אחרת (למשל פעולה ביומן שעדכנה את "קשר אחרון"). */
  replace(updated: Person): void {
    this.items.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
  }

  create(request: PersonRequest): Observable<Person> {
    return this.api.create(request).pipe(
      tap((created) => {
        this.items.update((list) => [...list, created]);
        this.refreshCatalogs(request);
      }),
    );
  }

  update(id: string, request: PersonRequest): Observable<Person> {
    return this.api.update(id, request).pipe(
      tap((updated) => {
        this.replace(updated);
        this.refreshCatalogs(request);
      }),
    );
  }

  /** "בוצע" ו"דחייה" מהמסך הראשי: משנה רק את הפעולה הבאה. */
  setNextAction(id: string, update: NextActionUpdate): Observable<Person> {
    return this.api.setNextAction(id, update).pipe(tap((updated) => this.replace(updated)));
  }

  /** שם חדש של ארגון נוסף לרשימה בשרת. טוענים אותה מחדש כדי שיופיע. */
  private refreshCatalogs(request: PersonRequest): void {
    this.organizations.refreshIfUnknown(request.organizationName);
  }

  /** ארגון נמחק: השרת כבר ניתק אותו מהאנשים שעובדים בו. */
  detachOrganization(id: string): void {
    this.items.update((list) =>
      list.map((item) => (item.organizationId === id ? { ...item, organizationId: null } : item)),
    );
  }

  /** השרת מנתק את המשרות של המגייס. כאן מנתקים גם את העותק שבזיכרון, בלי לטעון מחדש. */
  delete(id: string): Observable<void> {
    return this.api.delete(id).pipe(
      tap(() => {
        this.items.update((list) => list.filter((item) => item.id !== id));
        this.applications.detachPerson(id);
      }),
    );
  }
}
