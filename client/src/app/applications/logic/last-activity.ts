import { Activity } from '../../activities/models/activity';
import { IsoDate, JobApplication } from '../models/job-application';
import { daysBetween, isoDateOf } from './iso-date';

/**
 * היום של הפעילות האחרונה בכל משרה: ההגשה עצמה, שינוי סטטוס, או פעולה ביומן על המשרה.
 * לכל משרה יש תאריך, כי תאריך ההגשה תמיד קיים.
 */
export function lastActivityByJob(
  applications: readonly JobApplication[],
  activities: readonly Activity[],
): Map<string, IsoDate> {
  const latest = new Map<string, IsoDate>();

  for (const application of applications) {
    const statusDates = application.history.map((change) => isoDateOf(change.at));
    latest.set(application.id, maxDate([application.appliedAt, ...statusDates]));
  }

  for (const activity of activities) {
    const current = activity.applicationId ? latest.get(activity.applicationId) : undefined;
    if (current !== undefined && activity.date > current) {
      latest.set(activity.applicationId!, activity.date);
    }
  }

  return latest;
}

function maxDate(dates: IsoDate[]): IsoDate {
  return dates.reduce((max, date) => (date > max ? date : max));
}

/** ימים מאז הפעילות האחרונה בכל משרה, עד היום. */
export function waitingDaysByJob(
  lastActivity: ReadonlyMap<string, IsoDate>,
  today: IsoDate,
): Map<string, number> {
  return new Map(
    [...lastActivity].map(([id, date]) => [id, Math.max(0, daysBetween(date, today))]),
  );
}

/** "היום", "יום אחד" או "5 ימים". */
export function waitingLabel(days: number): string {
  if (days === 0) {
    return 'היום';
  }
  return days === 1 ? 'יום אחד' : `${days} ימים`;
}
