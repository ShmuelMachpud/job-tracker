import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';

import { ApplicationsFilters } from '../components/applications-filters/applications-filters';
import {
  ApplicationsTable,
  StatusChangeEvent,
} from '../components/applications-table/applications-table';
import { countByView, inView, isArchived, ListView } from '../logic/archive';
import { filterApplications, isFilterActive } from '../logic/filter-applications';
import { todayIsoDate } from '../logic/iso-date';
import { mainPersonId } from '../logic/job-people';
import { lastActivityByJob, waitingDaysByJob } from '../logic/last-activity';
import { DEFAULT_JOB_SORT, sortJobs } from '../logic/sort-applications';
import { EMPTY_FILTER } from '../models/application-filter';
import { JobApplication } from '../models/job-application';
import { ApplicationsStore } from '../state/applications-store';
import { ActivitiesStore } from '../../activities/state/activities-store';
import { OrganizationsStore, PlatformsStore } from '../../catalogs/state/catalog-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { PeopleStore } from '../../people/state/people-store';

@Component({
  imports: [
    AppShell,
    ApplicationsFilters,
    ApplicationsTable,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressBarModule,
  ],
  selector: 'app-applications-page',
  styleUrl: './applications-page.scss',
  templateUrl: './applications-page.html',
})
export class ApplicationsPage implements OnInit {
  protected readonly store = inject(ApplicationsStore);
  protected readonly people = inject(PeopleStore);
  protected readonly platforms = inject(PlatformsStore);
  protected readonly organizations = inject(OrganizationsStore);
  private readonly activities = inject(ActivitiesStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly filter = signal(EMPTY_FILTER);
  protected readonly filterActive = computed(() => isFilterActive(this.filter()));

  /** פעילות או ארכיון. החיפוש והסינון חלים על הרשימה שנבחרה. */
  protected readonly view = signal<ListView>('active');
  protected readonly viewCounts = computed(() => countByView(this.store.applications()));
  protected readonly viewApplications = computed(() =>
    inView(this.store.applications(), this.view()),
  );
  /** ימים מאז הפעילות האחרונה בכל משרה: הגשה, שינוי סטטוס או פעולה ביומן. */
  protected readonly waitingDays = computed(() =>
    waitingDaysByJob(
      lastActivityByJob(this.store.applications(), this.activities.activities()),
      todayIsoDate(),
    ),
  );

  /** המיון שנבחר בלחיצה על כותרת. ברירת המחדל: הפעילות האחרונה למעלה. */
  protected readonly sort = signal(DEFAULT_JOB_SORT);

  protected readonly visibleApplications = computed(() =>
    sortJobs(filterApplications(this.viewApplications(), this.filter()), this.sort(), {
      waitingDays: (application) => this.waitingDays().get(application.id) ?? null,
      sourceName: (application) => this.sourceName(application),
    }),
  );

  ngOnInit(): void {
    // ?view=archive, כדי שחזרה מדף של משרה בארכיון תחזיר לארכיון
    if (this.route.snapshot.queryParamMap.get('view') === 'archive') {
      this.view.set('archive');
    }
    this.store.ensureLoaded();
    this.people.ensureLoaded();
    this.platforms.ensureLoaded();
    this.organizations.ensureLoaded();
    this.activities.ensureLoaded();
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

  /** מה שמוצג בעמודת "דרך מי / פלטפורמה": האדם הראשי, ובלעדיו הפלטפורמה. */
  private sourceName(application: JobApplication): string | null {
    const personId = mainPersonId(application);
    const person = personId ? this.people.byId().get(personId) : undefined;
    return person?.name ?? this.platforms.nameOf(application.platformId);
  }

  protected clearFilter(): void {
    this.filter.set(EMPTY_FILTER);
  }
}
