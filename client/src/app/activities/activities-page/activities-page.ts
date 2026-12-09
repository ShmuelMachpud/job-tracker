import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { todayIsoDate } from '../../applications/logic/iso-date';
import { companyLabel } from '../../applications/logic/job-labels';
import { JobApplication } from '../../applications/models/job-application';
import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { PeopleStore } from '../../people/state/people-store';
import { ActivityForm } from '../components/activity-form/activity-form';
import { ActivityTimeline } from '../components/activity-timeline/activity-timeline';
import {
  ACTIVITY_RANGE_LABELS,
  ACTIVITY_RANGES,
  ActivityFilter,
  dayLabel,
  EMPTY_ACTIVITY_FILTER,
  filterActivities,
  groupByDay,
  isActivityFilterActive,
  OrganizationsOf,
} from '../logic/activities';
import { ActivityPrefill } from '../logic/activity-prefill';
import { ACTIVITY_TYPE_LABELS, ACTIVITY_TYPES } from '../models/activity';
import { ActivitiesStore } from '../state/activities-store';

/**
 * יומן הפעולות המרכזי: כל הפעולות, מקובצות לפי יום, החדשה למעלה.
 * סינון לפי סוג, טווח תאריכים, אדם, ארגון ומשרה. ברירת המחדל: כל הזמנים.
 * כאן אפשר לרשום גם פעולה מול ארגון, או בלי אדם ובלי משרה.
 * כשנכנסים מעמוד של אדם, משרה או ארגון (כפתור ההוספה), הכתובת מביאה אותו,
 * למשל /activities?personId=..., והטופס ממלא אותו מראש.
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
  /** מגיעים מהכתובת (?personId=...&applicationId=...&organizationId=...). */
  readonly personId = input<string>();
  readonly applicationId = input<string>();
  readonly organizationId = input<string>();

  protected readonly store = inject(ActivitiesStore);
  protected readonly people = inject(PeopleStore);
  protected readonly applications = inject(ApplicationsStore);
  protected readonly organizations = inject(OrganizationsStore);

  protected readonly types = ACTIVITY_TYPES;
  protected readonly typeLabels = ACTIVITY_TYPE_LABELS;
  protected readonly ranges = ACTIVITY_RANGES;
  protected readonly rangeLabels = ACTIVITY_RANGE_LABELS;

  protected readonly today = todayIsoDate();

  protected readonly prefill = computed<ActivityPrefill>(() => ({
    personId: this.personId() ?? null,
    applicationId: this.applicationId() ?? null,
    organizationId: this.organizationId() ?? null,
  }));

  /** הטופס ממלא מראש מתוך הרשימות, ולכן מוצג רק אחרי שכולן סיימו להיטען. */
  protected readonly formReady = computed(() =>
    [this.people, this.applications, this.organizations].every(
      (store) => store.loadState() !== 'idle' && store.loadState() !== 'loading',
    ),
  );

  protected readonly filter = signal<ActivityFilter>(EMPTY_ACTIVITY_FILTER);
  protected readonly filterActive = computed(() => isActivityFilterActive(this.filter()));

  /** הארגונים של כל פעולה: מולו, דרך מי שעובד בו, או דרך המשרה (חברה מעסיקה או חברת השמה). */
  private readonly organizationsOf: OrganizationsOf = (activity) => {
    const person = activity.personId ? this.people.byId().get(activity.personId) : undefined;
    const job = activity.applicationId ? this.jobsById().get(activity.applicationId) : undefined;
    return [
      activity.organizationId,
      person?.organizationId ?? null,
      job?.employerId ?? null,
      job?.agencyId ?? null,
    ];
  };

  private readonly jobsById = computed(
    () => new Map(this.applications.applications().map((job) => [job.id, job])),
  );

  protected readonly visible = computed(() =>
    filterActivities(this.store.activities(), this.filter(), this.today, this.organizationsOf),
  );

  protected readonly days = computed(() => groupByDay(this.visible()));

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

  protected dayTitle(date: string): string {
    return dayLabel(date, this.today);
  }

  protected jobOption(job: JobApplication): string {
    return `${companyLabel(job)} · ${job.role}`;
  }
}
