import { Component, computed, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';

import { ActivityTimeline } from '../../activities/components/activity-timeline/activity-timeline';
import { ActivitiesStore } from '../../activities/state/activities-store';
import { ApplicationMetricsPanel } from '../../applications/components/application-metrics/application-metrics';
import { FollowUpList } from '../../applications/components/follow-up-list/follow-up-list';
import { formatLongDate, greetingFor, summarize } from '../../applications/logic/dashboard-summary';
import { mergeFollowUps } from '../../applications/logic/follow-up-entries';
import { todayIsoDate } from '../../applications/logic/iso-date';
import { JobApplication } from '../../applications/models/job-application';
import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { getPersonFollowUps } from '../../people/logic/person-follow-ups';
import { countJobsByPerson } from '../../people/logic/person-summary';
import { Person } from '../../people/models/person';
import { PeopleStore } from '../../people/state/people-store';

/** כמה פעולות אחרונות מוצגות במסך הראשי. */
const RECENT_ACTIVITIES = 10;

/**
 * המסך הראשי: מה לעשות היום ותמונת מצב. הטבלה המלאה של המשרות נמצאת במסך "משרות".
 * (האפיון המלא של המסך הזה עוד פתוח. בינתיים: מה שהיה בצד של רשימת המשרות, ופעולות אחרונות.)
 */
@Component({
  imports: [
    ActivityTimeline,
    AppShell,
    ApplicationMetricsPanel,
    FollowUpList,
    MatButtonModule,
    MatProgressBarModule,
    RouterLink,
  ],
  selector: 'app-home-page',
  styleUrl: './home-page.scss',
  templateUrl: './home-page.html',
})
export class HomePage implements OnInit {
  protected readonly store = inject(ApplicationsStore);
  protected readonly people = inject(PeopleStore);
  protected readonly activities = inject(ActivitiesStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly router = inject(Router);

  // נקבעים פעם אחת, כשהמסך נפתח.
  private readonly openedAt = new Date();
  protected readonly greeting = greetingFor(this.openedAt);
  protected readonly dateLabel = formatLongDate(this.openedAt);
  protected readonly summary = computed(() =>
    summarize(this.store.metrics(), this.followUps().length),
  );

  /** משרות ואנשים שמחכים לפעולה, ברשימה אחת. */
  protected readonly followUps = computed(() =>
    mergeFollowUps(
      this.store.followUps(),
      getPersonFollowUps(
        this.people.people(),
        countJobsByPerson(this.store.applications()),
        todayIsoDate(),
      ),
    ),
  );

  protected readonly recentActivities = computed(() =>
    this.activities.activities().slice(0, RECENT_ACTIVITIES),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.people.ensureLoaded();
    this.activities.ensureLoaded();
    this.organizations.ensureLoaded();
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected openPerson(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }
}
