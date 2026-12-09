import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { ApplicationsStore, LoadState } from '../../applications/state/applications-store';
import { PeopleStore } from '../../people/state/people-store';
import { ActivitiesApi } from '../data/activities-api';
import { sortActivities } from '../logic/activities';
import { Activity, ActivityChanges, ActivityRequest, ActivityResponse } from '../models/activity';

@Injectable({ providedIn: 'root' })
export class ActivitiesStore {
  private readonly api = inject(ActivitiesApi);
  private readonly people = inject(PeopleStore);
  private readonly applications = inject(ApplicationsStore);

  private readonly items = signal<Activity[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /** כל הפעולות, החדשה ביותר למעלה. */
  readonly activities = computed(() => sortActivities(this.items()));

  load(): void {
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (activities) => {
        this.items.set(activities);
        this.state.set('loaded');
      },
      error: () => this.state.set('error'),
    });
  }

  ensureLoaded(): void {
    if (this.state() === 'idle' || this.state() === 'error') {
      this.load();
    }
  }

  /**
   * השרת רשם פעולה בעצמו (למשל "שלחתי קו״ח" למשרה שנוספה כ"הוגש").
   * טוענים מחדש רק אם היומן כבר נטען; אחרת הוא ייטען מעודכן כשיידרש.
   */
  refresh(): void {
    if (this.state() !== 'idle') {
      this.load();
    }
  }

  create(request: ActivityRequest): Observable<ActivityResponse> {
    return this.api.create(request).pipe(
      tap(({ activity, changes }) => {
        this.items.update((list) => [...list, activity]);
        this.apply(changes);
      }),
    );
  }

  update(id: string, request: ActivityRequest): Observable<ActivityResponse> {
    return this.api.update(id, request).pipe(
      tap(({ activity, changes }) => {
        this.items.update((list) =>
          list.map((item) => (item.id === activity.id ? activity : item)),
        );
        this.apply(changes);
      }),
    );
  }

  delete(id: string): Observable<ActivityChanges> {
    return this.api.delete(id).pipe(
      tap((changes) => {
        this.items.update((list) => list.filter((item) => item.id !== id));
        this.apply(changes);
      }),
    );
  }

  /** השרת מעדכן גם אנשים (קשר אחרון, פעולה הבאה) ומשרה (סטטוס), ולכן מעדכנים גם אותם בזיכרון. */
  private apply(changes: ActivityChanges): void {
    changes.people.forEach((person) => this.people.replace(person));
    if (changes.application) {
      this.applications.replace(changes.application);
    }
  }
}
