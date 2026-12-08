import { daysBetween } from '../../applications/logic/iso-date';
import { IsoDate } from '../../applications/models/job-application';
import { Person } from '../models/person';
import { jobCountFor, PersonJobCount } from './person-summary';

/** אחרי כמה ימים בלי קשר, מגייס עם משרות פעילות נכנס לרשימת המעקב. */
export const SILENCE_DAYS_THRESHOLD = 14;

export type PersonFollowUpReason =
  | { kind: 'nextActionDue'; action: string | null; daysLate: number }
  | { kind: 'silent'; days: number };

export interface PersonFollowUp {
  person: Person;
  reason: PersonFollowUpReason;
}

/** מגייסים שדורשים פעולה עכשיו, הדחוף ביותר ראשון. */
export function getPersonFollowUps(
  people: readonly Person[],
  jobCounts: ReadonlyMap<string, PersonJobCount>,
  today: IsoDate,
): PersonFollowUp[] {
  return people
    .flatMap((person) => {
      const reason = followUpReason(person, jobCountFor(jobCounts, person.id), today);
      return reason ? [{ person, reason }] : [];
    })
    .sort((a, b) => urgency(b.reason) - urgency(a.reason));
}

function followUpReason(
  person: Person,
  jobs: PersonJobCount,
  today: IsoDate,
): PersonFollowUpReason | null {
  // פעולה הבאה עם תאריך קובעת: אם היא עוד לא הגיעה, יש תוכנית ולא צריך להזכיר
  if (person.nextActionAt !== null) {
    const daysLate = daysBetween(person.nextActionAt, today);
    return daysLate >= 0 ? { kind: 'nextActionDue', action: person.nextAction, daysLate } : null;
  }

  if (jobs.active === 0) {
    return null;
  }

  // בלי קשר רשום סופרים מיום ההוספה, כדי שמגייס חדש לא ייכנס לרשימה מיד
  const since = person.lastContactAt ?? person.createdAt.slice(0, 10);
  const days = daysBetween(since, today);
  return days >= SILENCE_DAYS_THRESHOLD ? { kind: 'silent', days } : null;
}

function urgency(reason: PersonFollowUpReason): number {
  return reason.kind === 'nextActionDue' ? reason.daysLate : reason.days;
}
