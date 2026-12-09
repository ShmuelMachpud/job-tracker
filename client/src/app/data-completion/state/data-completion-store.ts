import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { ActivitiesStore } from '../../activities/state/activities-store';
import { ApplicationsStore, LoadState } from '../../applications/state/applications-store';
import { JobApplication } from '../../applications/models/job-application';
import { Organization } from '../../catalogs/models/catalog';
import { OrganizationsStore, PlatformsStore } from '../../catalogs/state/catalog-store';
import { Person } from '../../people/models/person';
import { PeopleStore } from '../../people/state/people-store';
import { DataCompletionApi } from '../data/data-completion-api';
import { findDuplicateOrganizations, findDuplicatePeople } from '../logic/duplicates';
import { findJobsWithGaps, findPeopleWithoutAffiliation } from '../logic/missing-fields';
import { findNoteLeftovers } from '../logic/note-leftovers';
import { JobFixRequest, MergeRequest, PersonFixRequest } from '../models/data-completion';

/** איפה נשמרים הזוגות שסומנו "לא כפילות". בדפדפן הזה בלבד. */
const NOT_DUPLICATES_KEY = 'jobTracker.notDuplicates';

/**
 * מסך השלמת הנתונים. אין לו נתונים משלו: הרשימות מחושבות מהמשרות, האנשים והארגונים שבזיכרון,
 * ולכן מתעדכנות מיד אחרי כל תיקון, גם כשהתיקון נעשה במסך אחר.
 */
@Injectable({ providedIn: 'root' })
export class DataCompletionStore {
  private readonly api = inject(DataCompletionApi);
  private readonly applications = inject(ApplicationsStore);
  private readonly people = inject(PeopleStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly platforms = inject(PlatformsStore);
  private readonly activities = inject(ActivitiesStore);

  private readonly notDuplicates = signal(readNotDuplicates());

  /** שגיאה באחת הרשימות היא שגיאה, וטעינה של אחת מהן היא טעינה. */
  readonly loadState = computed<LoadState>(() => {
    const states = [
      this.applications.loadState(),
      this.people.loadState(),
      this.organizations.loadState(),
      this.platforms.loadState(),
    ];
    if (states.includes('error')) {
      return 'error';
    }
    return states.every((state) => state === 'loaded') ? 'loaded' : 'loading';
  });

  readonly jobsWithGaps = computed(() => findJobsWithGaps(this.applications.applications()));

  readonly noteLeftovers = computed(() => findNoteLeftovers(this.applications.applications()));

  readonly peopleWithoutAffiliation = computed(() =>
    findPeopleWithoutAffiliation(this.people.people()),
  );

  readonly duplicatePeople = computed(() =>
    findDuplicatePeople(this.people.people()).filter((pair) => !this.notDuplicates().has(pair.key)),
  );

  readonly duplicateOrganizations = computed(() =>
    findDuplicateOrganizations(this.organizations.all()).filter(
      (pair) => !this.notDuplicates().has(pair.key),
    ),
  );

  /** כמה פריטים יש להשלים בכל הרשימות יחד. */
  readonly total = computed(
    () =>
      this.jobsWithGaps().length +
      this.noteLeftovers().length +
      this.peopleWithoutAffiliation().length +
      this.duplicatePeople().length +
      this.duplicateOrganizations().length,
  );

  ensureLoaded(): void {
    this.applications.ensureLoaded();
    this.people.ensureLoaded();
    this.organizations.ensureLoaded();
    this.platforms.ensureLoaded();
  }

  fixJob(id: string, request: JobFixRequest): Observable<JobApplication> {
    return this.api.fixJob(id, request).pipe(
      tap((updated) => {
        this.applications.replace(updated);
        this.organizations.refreshIfUnknown(request.employerName ?? null);
      }),
    );
  }

  fixPerson(id: string, request: PersonFixRequest): Observable<Person> {
    return this.api.fixPerson(id, request).pipe(
      tap((updated) => {
        this.people.replace(updated);
        this.organizations.refreshIfUnknown(request.organizationName);
      }),
    );
  }

  /** המשרות והפעולות של האדם שנמחק עברו בשרת. טוענים מחדש את כל מה שהמיזוג שינה. */
  mergePeople(request: MergeRequest): Observable<Person> {
    return this.api.mergePeople(request).pipe(
      tap(() => {
        this.people.load();
        this.applications.load();
        this.reloadActivitiesIfLoaded();
      }),
    );
  }

  /** המשרות, האנשים והפעולות של הארגון שנמחק עברו בשרת. טוענים מחדש את כל מה שהמיזוג שינה. */
  mergeOrganizations(request: MergeRequest): Observable<Organization> {
    return this.api.mergeOrganizations(request).pipe(
      tap(() => {
        this.organizations.load();
        this.applications.load();
        this.people.load();
        this.reloadActivitiesIfLoaded();
      }),
    );
  }

  /** הזוג לא יוצג שוב ברשימת הכפילויות. */
  markNotDuplicate(key: string): void {
    this.notDuplicates.update((keys) => new Set([...keys, key]));
    localStorage.setItem(NOT_DUPLICATES_KEY, JSON.stringify([...this.notDuplicates()]));
  }

  /** היומן נטען רק כשנכנסים למסך שמציג אותו. אם עוד לא נטען, אין מה לרענן. */
  private reloadActivitiesIfLoaded(): void {
    if (this.activities.loadState() !== 'idle') {
      this.activities.load();
    }
  }
}

function readNotDuplicates(): Set<string> {
  try {
    const stored = JSON.parse(localStorage.getItem(NOT_DUPLICATES_KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(stored) ? stored.filter((key) => typeof key === 'string') : []);
  } catch {
    return new Set();
  }
}
