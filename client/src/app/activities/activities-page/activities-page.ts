import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { PeopleStore } from '../../people/state/people-store';
import { ActivityForm } from '../components/activity-form/activity-form';
import { ActivityTimeline } from '../components/activity-timeline/activity-timeline';
import { ActivityFilter, EMPTY_ACTIVITY_FILTER, filterActivities } from '../logic/activities';
import { ACTIVITY_TYPE_LABELS, ACTIVITY_TYPES } from '../models/activity';
import { ActivitiesStore } from '../state/activities-store';

/**
 * יומן הפעולות המרכזי: כל הפעולות, עם סינון לפי סוג ותאריך.
 * כאן אפשר לרשום גם פעולה מול ארגון, או בלי אדם ובלי משרה.
 */
@Component({
  imports: [
    ActivityForm,
    ActivityTimeline,
    AppShell,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  selector: 'app-activities-page',
  styleUrl: './activities-page.scss',
  templateUrl: './activities-page.html',
})
export class ActivitiesPage implements OnInit {
  protected readonly store = inject(ActivitiesStore);
  protected readonly people = inject(PeopleStore);
  protected readonly applications = inject(ApplicationsStore);
  protected readonly organizations = inject(OrganizationsStore);

  protected readonly types = ACTIVITY_TYPES;
  protected readonly typeLabels = ACTIVITY_TYPE_LABELS;

  protected readonly filter = signal<ActivityFilter>(EMPTY_ACTIVITY_FILTER);
  protected readonly filterActive = computed(() => {
    const { type, from, to } = this.filter();
    return type !== '' || from !== '' || to !== '';
  });
  protected readonly visible = computed(() =>
    filterActivities(this.store.activities(), this.filter()),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.people.ensureLoaded();
    this.applications.ensureLoaded();
    this.organizations.ensureLoaded();
  }

  protected setFilter(change: Partial<ActivityFilter>): void {
    this.filter.update((current) => ({ ...current, ...change }));
  }

  protected clearFilter(): void {
    this.filter.set(EMPTY_ACTIVITY_FILTER);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
