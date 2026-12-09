import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

import { companyLabel } from '../../../applications/logic/job-labels';
import { JobApplication } from '../../../applications/models/job-application';
import { Organization } from '../../../catalogs/models/catalog';
import { OrganizationsStore } from '../../../catalogs/state/catalog-store';
import { Person } from '../../../people/models/person';
import { PeopleStore } from '../../../people/state/people-store';
import {
  Activity,
  ACTIVITY_CHANNEL_LABELS,
  ACTIVITY_TYPE_ICONS,
  ACTIVITY_TYPE_LABELS,
  INCOMING_ACTIVITY_TYPES,
} from '../../models/activity';
import { ActivitiesStore } from '../../state/activities-store';
import { ActivityForm } from '../activity-form/activity-form';

/**
 * הפעולות, החדשה למעלה. אפשר לערוך ולמחוק כל פעולה בתוך הרשימה.
 * person, people, jobs ו־fixedJob עוברים לטופס העריכה, כמו בטופס ההוספה של אותו דף.
 */
@Component({
  imports: [ActivityForm, DatePipe, MatButtonModule, MatIconModule, RouterLink],
  selector: 'app-activity-timeline',
  styleUrl: './activity-timeline.scss',
  templateUrl: './activity-timeline.html',
})
export class ActivityTimeline {
  readonly activities = input.required<Activity[]>();
  readonly person = input<Person | null>(null);
  readonly people = input<Person[]>([]);
  /** המשרות, כדי להציג את שם המשרה של כל פעולה (ולבחור משרה בעריכה). */
  readonly jobs = input<JobApplication[]>([]);
  readonly fixedJob = input<JobApplication | null>(null);
  readonly organizations = input<Organization[]>([]);
  /** בדף של אדם אין טעם להציג שוב את שמו בכל פעולה. */
  readonly showPerson = input(true);
  /** בדף של משרה אחת אין טעם להציג שוב את שם המשרה בכל פעולה. */
  readonly showJob = input(true);
  /** ברשימה שמקובצת לפי יום, התאריך כבר מופיע בכותרת של היום. */
  readonly showDate = input(true);

  private readonly store = inject(ActivitiesStore);
  private readonly peopleStore = inject(PeopleStore);
  private readonly organizationsStore = inject(OrganizationsStore);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly typeLabels = ACTIVITY_TYPE_LABELS;
  protected readonly typeIcons = ACTIVITY_TYPE_ICONS;
  protected readonly channelLabels = ACTIVITY_CHANNEL_LABELS;
  protected readonly incomingTypes = INCOMING_ACTIVITY_TYPES;

  protected readonly editingId = signal<string | null>(null);
  protected readonly confirmingDeleteId = signal<string | null>(null);

  private readonly jobsById = computed(() => new Map(this.jobs().map((job) => [job.id, job])));

  protected personName(activity: Activity): string | null {
    if (!this.showPerson() || activity.personId === null) {
      return null;
    }
    return this.peopleStore.byId().get(activity.personId)?.name ?? null;
  }

  /** הארגון, עם הקישור לעמוד שלו לפי הסוג (חברה או חברת השמה). */
  protected organizationLink(activity: Activity): { name: string; route: string[] } | null {
    const organization = activity.organizationId
      ? this.organizationsStore.byId().get(activity.organizationId)
      : undefined;
    if (!organization) {
      return null;
    }
    const page = organization.type === 'agency' ? '/agencies' : '/companies';
    return { name: organization.name, route: [page, organization.id] };
  }

  protected jobLabel(activity: Activity): string | null {
    if (!this.showJob() || activity.applicationId === null) {
      return null;
    }
    const job = this.jobsById().get(activity.applicationId);
    return job ? `${companyLabel(job)} · ${job.role}` : null;
  }

  protected edit(activity: Activity): void {
    this.confirmingDeleteId.set(null);
    this.editingId.set(activity.id);
  }

  /** לחיצה ראשונה מבקשת אישור, לחיצה שנייה מוחקת. */
  protected delete(activity: Activity): void {
    if (this.confirmingDeleteId() !== activity.id) {
      this.confirmingDeleteId.set(activity.id);
      return;
    }

    this.store.delete(activity.id).subscribe({
      next: () => this.confirmingDeleteId.set(null),
      error: () => {
        this.confirmingDeleteId.set(null);
        this.snackBar.open('המחיקה נכשלה. אפשר לנסות שוב.', 'סגור', { duration: 5000 });
      },
    });
  }
}
