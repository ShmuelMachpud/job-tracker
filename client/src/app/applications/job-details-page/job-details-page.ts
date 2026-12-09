import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';

import { ActivityForm } from '../../activities/components/activity-form/activity-form';
import { ActivityTimeline } from '../../activities/components/activity-timeline/activity-timeline';
import { activitiesFor } from '../../activities/logic/activities';
import { ActivitiesStore } from '../../activities/state/activities-store';
import {
  ApplicationFormDialog,
  ApplicationFormDialogData,
  ApplicationFormDialogResult,
} from '../components/application-form-dialog/application-form-dialog';
import { CompanyAvatar } from '../components/company-avatar/company-avatar';
import { StatusBadge } from '../components/status-badge/status-badge';
import { StatusHistory } from '../components/status-history/status-history';
import { isArchived } from '../logic/archive';
import { jobLink, jobSubtitle, jobTitle } from '../logic/job-labels';
import { APPLICATION_STATUSES, ApplicationStatus } from '../models/application-status';
import { JOB_PUBLISHER_LABELS, JOB_ROLE_LABELS, JobApplication } from '../models/job-application';
import { ApplicationsStore } from '../state/applications-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { PeopleStore } from '../../people/state/people-store';
import { OrganizationsStore, PlatformsStore } from '../../catalogs/state/catalog-store';
import { mainPersonId } from '../logic/job-people';
import { isBeforeApplying } from '../logic/status-groups';
import { APPLY_METHOD_LABELS, POSTING_KIND_LABELS, WORK_MODE_LABELS } from '../models/posting';

/** כל מה שידוע על משרה אחת: הפרטים, היסטוריית הסטטוסים והפעולות. */
@Component({
  imports: [
    ActivityForm,
    ActivityTimeline,
    AppShell,
    CompanyAvatar,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    RouterLink,
    StatusBadge,
    StatusHistory,
  ],
  selector: 'app-job-details-page',
  styleUrl: './job-details-page.scss',
  templateUrl: './job-details-page.html',
})
export class JobDetailsPage implements OnInit {
  /** מגיע מהכתובת /jobs/:id. */
  readonly id = input.required<string>();

  protected readonly store = inject(ApplicationsStore);
  protected readonly people = inject(PeopleStore);
  protected readonly activities = inject(ActivitiesStore);
  protected readonly organizations = inject(OrganizationsStore);
  protected readonly platforms = inject(PlatformsStore);
  protected readonly roleLabels = JOB_ROLE_LABELS;
  protected readonly publisherLabels = JOB_PUBLISHER_LABELS;
  protected readonly postingKindLabels = POSTING_KIND_LABELS;
  protected readonly applyMethodLabels = APPLY_METHOD_LABELS;
  protected readonly workModeLabels = WORK_MODE_LABELS;

  /** הכותרת של התאריך: מתי הוגשה, או מתי נשמרה או התקבלה הפנייה כשעוד לא הוגשה. */
  protected dateLabel(job: JobApplication): string {
    if (job.status === 'recruiterOutreach') {
      return 'פנייה';
    }
    return isBeforeApplying(job.status) ? 'נשמרה' : 'הוגשה';
  }

  /** "מודעה בלינקדאין", או רק שם הפלטפורמה. */
  protected platformLabel(job: JobApplication): string {
    const platform = this.platforms.nameOf(job.platformId);
    if (!platform) {
      return '-';
    }
    return job.postingKind ? `${this.postingKindLabels[job.postingKind]} ב־${platform}` : platform;
  }

  /** מי פרסם: שם החברה, חברת ההשמה או האדם. null כשלא ידוע. */
  protected publisherLabel(job: JobApplication): string | null {
    switch (job.publisher) {
      case 'employer':
        return job.employerName ?? this.publisherLabels.employer;
      case 'agency':
        return this.organizations.nameOf(job.agencyId) ?? this.publisherLabels.agency;
      case 'person':
        return (
          this.jobPeople().find(({ role }) => role === 'publisher')?.person.name ??
          this.publisherLabels.person
        );
      default:
        return null;
    }
  }

  /** "מהמשרד · תל אביב" */
  protected placeLabel(job: JobApplication): string | null {
    const parts = [job.workMode ? this.workModeLabels[job.workMode] : null, job.location];
    const known = parts.filter((part): part is string => !!part);
    return known.length > 0 ? known.join(' · ') : null;
  }
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly subtitle = jobSubtitle;
  protected readonly link = jobLink;

  protected readonly job = computed(
    () => this.store.applications().find((application) => application.id === this.id()) ?? null,
  );

  /** האדם הראשי במשרה (המפרסם או המגייס). */
  protected readonly person = computed(() => {
    const job = this.job();
    const personId = job ? mainPersonId(job) : null;
    return personId ? (this.people.byId().get(personId) ?? null) : null;
  });

  /** כל האנשים של המשרה, עם התפקיד של כל אחד, לפי הסדר שבו נשמרו. */
  protected readonly jobPeople = computed(() => {
    const job = this.job();
    if (!job) {
      return [];
    }
    return job.people.flatMap(({ personId, role }) => {
      const person = this.people.byId().get(personId);
      return person ? [{ person, role }] : [];
    });
  });

  /** האנשים לבחירה בטופס הפעולות. הראשי ראשון, כי רוב הפעולות במשרה הן מולו. */
  protected readonly peopleForActivities = computed(() => {
    const main = this.person();
    const others = this.jobPeople()
      .map(({ person }) => person)
      .filter((person) => person !== main);
    return main ? [main, ...others] : others;
  });

  protected readonly title = computed(() => {
    const job = this.job();
    return job ? jobTitle(job, this.person()?.name ?? null) : '';
  });

  protected readonly log = computed(() =>
    activitiesFor(this.activities.activities(), { applicationId: this.id() }),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.people.ensureLoaded();
    this.activities.ensureLoaded();
    this.organizations.ensureLoaded();
    this.platforms.ensureLoaded();
  }

  /** החזרה למקום שממנו הגיעו: משרה בארכיון חוזרת לרשימת הארכיון. */
  protected backLabel(job: JobApplication): string {
    return isArchived(job.status) ? 'חזרה לארכיון' : 'כל המשרות';
  }

  protected backQuery(job: JobApplication): Record<string, string> {
    return isArchived(job.status) ? { view: 'archive' } : {};
  }

  protected changeStatus(job: JobApplication, status: ApplicationStatus): void {
    if (status === job.status) {
      return;
    }
    this.store.changeStatus(job.id, status);
    if (isArchived(status) !== isArchived(job.status)) {
      const message = isArchived(status) ? 'המשרה עברה לארכיון' : 'המשרה חזרה לרשימה הפעילה';
      this.snackBar.open(message, 'סגור', { duration: 4000 });
    }
  }

  protected edit(application: JobApplication): void {
    this.dialog
      .open<ApplicationFormDialog, ApplicationFormDialogData, ApplicationFormDialogResult>(
        ApplicationFormDialog,
        { data: { application }, width: '640px', maxWidth: '95vw' },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'updated') {
          this.snackBar.open('השינויים נשמרו', 'סגור', { duration: 4000 });
        } else if (result?.kind === 'deleted') {
          this.snackBar.open(`המשרה ב־${jobTitle(result.application)} נמחקה`, 'סגור', {
            duration: 4000,
          });
          this.router.navigate(['/jobs']);
        }
      });
  }
}
