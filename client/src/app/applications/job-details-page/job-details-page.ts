import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';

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
import { JobApplication } from '../models/job-application';
import { ApplicationsStore } from '../state/applications-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { InteractionForm } from '../../recruiters/components/interaction-form/interaction-form';
import { InteractionTimeline } from '../../recruiters/components/interaction-timeline/interaction-timeline';
import { interactionsFor } from '../../recruiters/logic/interactions';
import { InteractionsStore } from '../../recruiters/state/interactions-store';
import { RecruitersStore } from '../../recruiters/state/recruiters-store';
import { RECRUITER_KIND_LABELS } from '../../recruiters/models/recruiter';
import { AgenciesStore, CompaniesStore, PlatformsStore } from '../../catalogs/state/catalog-store';
import { channelContactId } from '../logic/contacts';
import { isBeforeApplying } from '../logic/status-groups';
import { APPLY_METHOD_LABELS, POSTING_KIND_LABELS, WORK_MODE_LABELS } from '../models/posting';

/** כל מה שידוע על משרה אחת: הפרטים, היסטוריית הסטטוסים ויומן הקשר עם המגייס. */
@Component({
  imports: [
    AppShell,
    CompanyAvatar,
    DatePipe,
    InteractionForm,
    InteractionTimeline,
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
  protected readonly recruiters = inject(RecruitersStore);
  protected readonly interactions = inject(InteractionsStore);
  protected readonly companies = inject(CompaniesStore);
  protected readonly agencies = inject(AgenciesStore);
  protected readonly platforms = inject(PlatformsStore);
  protected readonly kindLabels = RECRUITER_KIND_LABELS;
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

  /** איש הקשר שדרכו הגעתי למשרה (הערוץ). היומן במשרה מתנהל מולו. */
  protected readonly recruiter = computed(() => {
    const job = this.job();
    const recruiterId = job ? channelContactId(job) : null;
    return recruiterId ? (this.recruiters.byId().get(recruiterId) ?? null) : null;
  });

  /** כל אנשי הקשר של המשרה, הערוץ ראשון. */
  protected readonly contacts = computed(() => {
    const job = this.job();
    if (!job) {
      return [];
    }
    return [...job.contacts]
      .sort((a, b) => Number(b.isChannel) - Number(a.isChannel))
      .flatMap((contact) => {
        const recruiter = this.recruiters.byId().get(contact.recruiterId);
        return recruiter ? [{ recruiter, isChannel: contact.isChannel }] : [];
      });
  });

  protected readonly title = computed(() => {
    const job = this.job();
    return job ? jobTitle(job, this.recruiter()?.name ?? null) : '';
  });

  /** הטופס ביומן צריך את המשרה כרשימה, כדי לקשר אליה כל רשומה חדשה. */
  protected readonly jobAsList = computed(() => {
    const job = this.job();
    return job ? [job] : [];
  });

  protected readonly log = computed(() =>
    interactionsFor(this.interactions.interactions(), { applicationId: this.id() }),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.recruiters.ensureLoaded();
    this.interactions.ensureLoaded();
    this.companies.ensureLoaded();
    this.agencies.ensureLoaded();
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
          this.router.navigate(['/']);
        }
      });
  }
}
