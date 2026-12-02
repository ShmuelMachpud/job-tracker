import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';

import {
  ApplicationFormDialog,
  ApplicationFormDialogData,
  ApplicationFormDialogResult,
} from '../components/application-form-dialog/application-form-dialog';
import { ApplicationMetricsPanel } from '../components/application-metrics/application-metrics';
import { ApplicationsFilters } from '../components/applications-filters/applications-filters';
import {
  ApplicationsTable,
  StatusChangeEvent,
} from '../components/applications-table/applications-table';
import { FollowUpList } from '../components/follow-up-list/follow-up-list';
import { countByView, inView, isArchived, ListView } from '../logic/archive';
import { formatLongDate, greetingFor, summarize } from '../logic/dashboard-summary';
import { mergeFollowUps } from '../logic/follow-up-entries';
import { todayIsoDate } from '../logic/iso-date';
import { filterApplications, isFilterActive } from '../logic/filter-applications';
import { EMPTY_FILTER } from '../models/application-filter';
import { JobApplication } from '../models/job-application';
import { ApplicationsStore } from '../state/applications-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { getRecruiterFollowUps } from '../../recruiters/logic/recruiter-follow-ups';
import { countJobsByRecruiter } from '../../recruiters/logic/recruiter-summary';
import { Recruiter } from '../../recruiters/models/recruiter';
import { RecruitersStore } from '../../recruiters/state/recruiters-store';
import { PlatformsStore } from '../../catalogs/state/catalog-store';
import { jobTitle } from '../logic/job-labels';

@Component({
  imports: [
    AppShell,
    ApplicationMetricsPanel,
    ApplicationsFilters,
    ApplicationsTable,
    FollowUpList,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  selector: 'app-applications-page',
  styleUrl: './applications-page.scss',
  templateUrl: './applications-page.html',
})
export class ApplicationsPage implements OnInit {
  protected readonly store = inject(ApplicationsStore);
  protected readonly recruiters = inject(RecruitersStore);
  private readonly platforms = inject(PlatformsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly filter = signal(EMPTY_FILTER);
  protected readonly filterActive = computed(() => isFilterActive(this.filter()));

  // נקבעים פעם אחת, כשהמסך נפתח.
  private readonly openedAt = new Date();
  protected readonly greeting = greetingFor(this.openedAt);
  protected readonly dateLabel = formatLongDate(this.openedAt);
  protected readonly summary = computed(() =>
    summarize(this.store.metrics(), this.followUps().length),
  );
  /** משרות ומגייסים שמחכים לפעולה, ברשימה אחת. */
  protected readonly followUps = computed(() =>
    mergeFollowUps(
      this.store.followUps(),
      getRecruiterFollowUps(
        this.recruiters.recruiters(),
        countJobsByRecruiter(this.store.applications()),
        todayIsoDate(),
      ),
    ),
  );

  /** פעילות או ארכיון. החיפוש והסינון חלים על הרשימה שנבחרה, והמדדים על כל המשרות. */
  protected readonly view = signal<ListView>('active');
  protected readonly viewCounts = computed(() => countByView(this.store.applications()));
  protected readonly viewApplications = computed(() =>
    inView(this.store.applications(), this.view()),
  );
  protected readonly visibleApplications = computed(() =>
    filterApplications(this.viewApplications(), this.filter()),
  );

  ngOnInit(): void {
    // ?view=archive, כדי שחזרה מדף של משרה בארכיון תחזיר לארכיון
    if (this.route.snapshot.queryParamMap.get('view') === 'archive') {
      this.view.set('archive');
    }
    this.store.ensureLoaded();
    this.recruiters.ensureLoaded();
    this.platforms.ensureLoaded();
  }

  /** הרשימה שנבחרה נשמרת בכתובת, כדי שכפתור "חזור" בדפדפן יחזיר אליה. */
  protected selectView(view: ListView): void {
    this.view.set(view);
    this.router.navigate([], {
      queryParams: { view: view === 'archive' ? 'archive' : null },
      replaceUrl: true,
    });
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected onStatusChange({ id, status }: StatusChangeEvent): void {
    this.store.changeStatus(id, status);

    // המשרה נעלמת מהרשימה שבה היא הייתה. ההודעה אומרת לאן היא עברה, כדי שלא ייראה שהיא נמחקה
    if (isArchived(status) !== (this.view() === 'archive')) {
      const message = isArchived(status) ? 'המשרה עברה לארכיון' : 'המשרה חזרה לרשימה הפעילה';
      this.snackBar.open(message, 'סגור', { duration: 4000 });
    }
  }

  protected openRecruiter(recruiter: Recruiter): void {
    this.router.navigate(['/contacts', recruiter.id]);
  }

  protected clearFilter(): void {
    this.filter.set(EMPTY_FILTER);
  }

  /** null פותח חלון למשרה חדשה, משרה קיימת פותחת אותה לעריכה. */
  protected openDialog(application: JobApplication | null): void {
    this.dialog
      .open<ApplicationFormDialog, ApplicationFormDialogData, ApplicationFormDialogResult>(
        ApplicationFormDialog,
        { data: { application }, width: '640px', maxWidth: '95vw' },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          this.snackBar.open(resultMessage(result), 'סגור', { duration: 4000 });
        }
      });
  }
}

function resultMessage({ kind, application }: ApplicationFormDialogResult): string {
  switch (kind) {
    case 'created':
      return `המשרה ב־${jobTitle(application)} נוספה`;
    case 'updated':
      return 'השינויים נשמרו';
    case 'deleted':
      return `המשרה ב־${jobTitle(application)} נמחקה`;
  }
}
