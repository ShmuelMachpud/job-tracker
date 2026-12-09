import { IsoDate } from '../../applications/models/job-application';
import { Activity, ActivityType } from '../models/activity';

/**
 * החדשה ביותר למעלה. באותו יום, לפי השעה (פעולה בלי שעה אחרי אלה שיש להן),
 * ובאותה שעה, מה שנרשם אחרון למעלה.
 */
export function sortActivities(activities: readonly Activity[]): Activity[] {
  return [...activities].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.time ?? '').localeCompare(a.time ?? '') ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

export function activitiesFor(
  activities: readonly Activity[],
  filter: { personId?: string; applicationId?: string },
): Activity[] {
  return activities.filter(
    (item) =>
      (filter.personId === undefined || item.personId === filter.personId) &&
      (filter.applicationId === undefined || item.applicationId === filter.applicationId),
  );
}

/** הסינון במסך הפעולות. ריק = בלי סינון בשדה הזה. */
export interface ActivityFilter {
  type: ActivityType | '';
  from: IsoDate | '';
  to: IsoDate | '';
}

export const EMPTY_ACTIVITY_FILTER: ActivityFilter = { type: '', from: '', to: '' };

/** לפי סוג, ובין שני תאריכים (כולל שניהם). */
export function filterActivities(
  activities: readonly Activity[],
  filter: ActivityFilter,
): Activity[] {
  return activities.filter(
    (item) =>
      (filter.type === '' || item.type === filter.type) &&
      (filter.from === '' || item.date >= filter.from) &&
      (filter.to === '' || item.date <= filter.to),
  );
}
