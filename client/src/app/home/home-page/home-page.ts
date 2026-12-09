import { Component, computed, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ActivityTimeline } from '../../activities/components/activity-timeline/activity-timeline';
import { NextActionUpdate } from '../../activities/models/activity';
import { ActivitiesStore } from '../../activities/state/activities-store';
import { ApplicationMetricsPanel } from '../../applications/components/application-metrics/application-metrics';
import {
  FollowUpList,
  FollowUpSnooze,
} from '../../applications/components/follow-up-list/follow-up-list';
import { formatLongDate, greetingFor, summarize } from '../../applications/logic/dashboard-summary';
import { FollowUpEntry, mergeFollowUps } from '../../applications/logic/follow-up-entries';
import { addDays, todayIsoDate } from '../../applications/logic/iso-date';
import { JobApplication } from '../../applications/models/job-application';
import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { GoalsCard } from '../../goals/components/goals-card/goals-card';
import { GoalsStore } from '../../goals/state/goals-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { getPersonFollowUps } from '../../people/logic/person-follow-ups';
import { countJobsByPerson } from '../../people/logic/person-summary';
import { Person } from '../../people/models/person';
import { PeopleStore } from '../../people/state/people-store';

/** כמה פעולות אחרונות מוצגות במסך הראשי. */
const RECENT_ACTIVITIES = 10;

/**
 * המסך הראשי: מה לעשות היום ותמונת מצב. הטבלה המלאה של המשרות נמצאת במסך "משרות".
 * לפי האפיון: לעשות היום (עם "בוצע" ו"דחייה"), יעדים, מדדים ופעולות אחרונות.
 */
@Component({
  imports: [
    ActivityTimeline,
    AppShell,
    ApplicationMetricsPanel,
    FollowUpList,
    GoalsCard,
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
  private readonly goals = inject(GoalsStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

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
    this.goals.ensureLoaded();
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected openPerson(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }

  /** "בוצע": מנקה את הפעולה הבאה. אפשר לבטל מההודעה שקופצת, והפעולה חוזרת כמו שהייתה. */
  protected complete(entry: FollowUpEntry): void {
    const previous = nextActionOf(entry);
    this.setNextAction(entry, { action: null, at: null }).subscribe({
      next: () =>
        this.snackBar
          .open('סומן כבוצע', 'ביטול', { duration: 5000 })
          .onAction()
          .subscribe(() => this.setNextAction(entry, previous).subscribe()),
      error: () => this.failed(),
    });
  }

  /** "דחייה": אותה פעולה הבאה, בעוד כמה ימים מהיום. */
  protected snooze({ entry, days }: FollowUpSnooze): void {
    const { action } = nextActionOf(entry);
    this.setNextAction(entry, { action, at: addDays(todayIsoDate(), days) }).subscribe({
      error: () => this.failed(),
    });
  }

  private setNextAction(entry: FollowUpEntry, update: NextActionUpdate): Observable<unknown> {
    return entry.kind === 'application'
      ? this.store.setNextAction(entry.followUp.application.id, update)
      : this.people.setNextAction(entry.followUp.person.id, update);
  }

  private failed(): void {
    this.snackBar.open('העדכון נכשל. אפשר לנסות שוב.', 'סגור', { duration: 5000 });
  }
}

/** הפעולה הבאה של המשרה או של האדם, כמו שהיא עכשיו. */
function nextActionOf(entry: FollowUpEntry): NextActionUpdate {
  const item = entry.kind === 'application' ? entry.followUp.application : entry.followUp.person;
  return { action: item.nextAction, at: item.nextActionAt };
}
