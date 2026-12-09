import { IsoDate, JobApplication } from '../models/job-application';
import { daysBetween } from './iso-date';
import { isClosed } from './status-groups';

/** אחרי כמה ימים בסטטוס "הוגש" בלי פעולה הבאה המשרה נכנסת לרשימת המעקב. */
export const WAITING_DAYS_THRESHOLD = 7;

/**
 * אחרי יותר מכמה ימים בלי תגובה המשרה "ישנה": היא יוצאת מרשימת המעקב,
 * ונספרת בכרטיס "ישנות בלי תגובה" במסך הראשי. היא עוברת לארכיון רק כשבוחרים בזה.
 */
export const STALE_DAYS_THRESHOLD = 30;

export type FollowUpReason =
  | { kind: 'nextActionDue'; action: string | null; daysLate: number }
  | { kind: 'waiting'; days: number };

export interface FollowUp {
  application: JobApplication;
  reason: FollowUpReason;
}

/** משרות שדורשות פעולה עכשיו, הדחופה ביותר ראשונה. משרות ישנות לא נכללות. */
export function getFollowUps(applications: readonly JobApplication[], today: IsoDate): FollowUp[] {
  return applications
    .flatMap((application) => {
      const reason = followUpReason(application, today);
      return reason ? [{ application, reason }] : [];
    })
    .sort((a, b) => urgency(b.reason) - urgency(a.reason));
}

function followUpReason(application: JobApplication, today: IsoDate): FollowUpReason | null {
  if (isClosed(application.status)) {
    return null;
  }

  if (application.nextActionAt !== null) {
    const daysLate = daysBetween(application.nextActionAt, today);
    return daysLate >= 0
      ? { kind: 'nextActionDue', action: application.nextAction, daysLate }
      : null;
  }

  if (isWaitingForResponse(application)) {
    const days = daysBetween(application.appliedAt, today);
    return days >= WAITING_DAYS_THRESHOLD && days <= STALE_DAYS_THRESHOLD
      ? { kind: 'waiting', days }
      : null;
  }

  return null;
}

/** משרות שהוגשו לפני יותר מ־30 יום, בלי תגובה ובלי פעולה הבאה. הישנה ביותר ראשונה. */
export function getStaleApplications(
  applications: readonly JobApplication[],
  today: IsoDate,
): JobApplication[] {
  return applications
    .filter((application) => isStale(application, today))
    .sort((a, b) => a.appliedAt.localeCompare(b.appliedAt));
}

function isStale(application: JobApplication, today: IsoDate): boolean {
  return (
    isWaitingForResponse(application) &&
    daysBetween(application.appliedAt, today) > STALE_DAYS_THRESHOLD
  );
}

/** הוגשה, עוד אין תגובה, ולא תכננתי שום פעולה הבאה. */
function isWaitingForResponse(application: JobApplication): boolean {
  return (
    (application.status === 'applied' || application.status === 'cvReceived') &&
    application.nextAction === null &&
    application.nextActionAt === null
  );
}

function urgency(reason: FollowUpReason): number {
  return reason.kind === 'nextActionDue' ? reason.daysLate : reason.days;
}
