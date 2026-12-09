import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ActivityTimeline } from '../../activities/components/activity-timeline/activity-timeline';
import { NextActionUpdate } from '../../activities/models/activity';
import { ActivitiesStore } from '../../activities/state/activities-store';
import {
  FollowUpList,
  FollowUpSnooze,
} from '../../applications/components/follow-up-list/follow-up-list';
import { FollowUpEntry, mergeFollowUps } from '../../applications/logic/follow-up-entries';
import { getStaleApplications } from '../../applications/logic/follow-ups';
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
import { MetricsStrip } from '../components/metrics-strip/metrics-strip';
import { StaleJobsCard } from '../components/stale-jobs-card/stale-jobs-card';
import { formatLongDate, greetingFor, summarize } from '../logic/dashboard-summary';
import { countSubmissionsThisWeek } from '../logic/weekly-submissions';

/** כמה פעולות אחרונות מוצגות במסך הראשי. */
const RECENT_ACTIVITIES = 5;

/** הפעולה הבאה שנרשמת לפריט שאין בו פעולה הבאה (משרה בלי תגובה, אדם בלי קשר). */
const FOLLOW_UP_ACTION = 'מעקב';

/** "בוצע" בפריט בלי פעולה הבאה: תזכורת חוזרת בעוד שבוע. */
const FOLLOW_UP_AGAIN_DAYS = 7;

/**
 * המסך הראשי: מה לעשות היום ותמונת מצב. הטבלה המלאה של המשרות נמצאת במסך "משרות".
 * מלמעלה: ברכה ושורת סיכום, פס מדדים, ואז "לעשות היום" ו"ישנות בלי תגובה",
 * ולצידם יעדים ופעולות אחרונות. בטלפון הכול בטור אחד.
 */
@Component({
  imports: [
    ActivityTimeline,
    AppShell,
    FollowUpList,
    GoalsCard,
    MatButtonModule,
    MatProgressBarModule,
    MetricsStrip,
    RouterLink,
    StaleJobsCard,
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

  protected readonly submissionsThisWeek = computed(() =>
    countSubmissionsThisWeek(this.activities.activities(), todayIsoDate()),
  );

  protected readonly summary = computed(() =>
    summarize(this.store.metrics(), this.followUps().length, this.submissionsThisWeek()),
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

  /** משרות שהוגשו מזמן ולא חזרו. הן לא ב"לעשות היום", אלא בכרטיס משלהן. */
  protected readonly staleJobs = computed(() =>
    getStaleApplications(this.store.applications(), todayIsoDate()),
  );

  /** בזמן העברה לארכיון. */
  protected readonly archiving = signal(false);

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

  /**
   * "בוצע": בפריט עם פעולה הבאה, מנקה אותה. בפריט בלי פעולה הבאה (משרה בלי תגובה, אדם בלי קשר),
   * רושם "מעקב" בעוד שבוע, כדי שהפריט ייעלם עד אז.
   * אפשר לבטל מההודעה שקופצת, והפעולה הבאה חוזרת כמו שהייתה.
   */
  protected complete(entry: FollowUpEntry): void {
    const previous = nextActionOf(entry);
    const done: NextActionUpdate =
      entry.followUp.reason.kind === 'nextActionDue'
        ? { action: null, at: null }
        : { action: FOLLOW_UP_ACTION, at: addDays(todayIsoDate(), FOLLOW_UP_AGAIN_DAYS) };
    this.setNextAction(entry, done).subscribe({
      next: () =>
        this.snackBar
          .open('סומן כבוצע', 'ביטול', { duration: 5000 })
          .onAction()
          .subscribe(() => this.setNextAction(entry, previous).subscribe()),
      error: () => this.failed(),
    });
  }

  /** "דחייה": אותה פעולה הבאה (או "מעקב" כשאין), בעוד כמה ימים מהיום. */
  protected snooze({ entry, days }: FollowUpSnooze): void {
    const action = nextActionOf(entry).action ?? FOLLOW_UP_ACTION;
    this.setNextAction(entry, { action, at: addDays(todayIsoDate(), days) }).subscribe({
      error: () => this.failed(),
    });
  }

  /** "ישנות בלי תגובה": רק מה שהמשתמש בחר עובר לארכיון, בסטטוס "אין מענה". */
  protected archiveStale(ids: string[]): void {
    this.archiving.set(true);
    this.store.archiveAsNoResponse(ids).subscribe({
      next: (archived) => {
        this.archiving.set(false);
        const message =
          archived.length === 1
            ? 'משרה אחת הועברה לארכיון'
            : `${archived.length} משרות הועברו לארכיון`;
        this.snackBar.open(message, 'סגור', { duration: 5000 });
      },
      error: () => {
        this.archiving.set(false);
        this.snackBar.open('חלק מהמשרות לא הועברו. הרשימה נטענה מחדש.', 'סגור', {
          duration: 5000,
        });
        this.store.load();
      },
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
