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

/** טווח התאריכים במסך הפעולות. "custom" = מתאריך ועד תאריך שבחרתי. */
export const ACTIVITY_RANGES = ['all', 'today', 'week', 'month', 'custom'] as const;

export type ActivityRange = (typeof ACTIVITY_RANGES)[number];

export const ACTIVITY_RANGE_LABELS: Record<ActivityRange, string> = {
  all: 'כל הזמנים',
  today: 'היום',
  week: 'השבוע',
  month: 'החודש',
  custom: 'מותאם',
};

/** הסינון במסך הפעולות. ריק (או null) = בלי סינון בשדה הזה. */
export interface ActivityFilter {
  type: ActivityType | '';
  range: ActivityRange;
  /** רק בטווח מותאם. */
  from: IsoDate | '';
  /** רק בטווח מותאם. */
  to: IsoDate | '';
  personId: string | null;
  /** ארגון: פעולה מולו, מול מי שעובד בו, או על משרה שלו. */
  organizationId: string | null;
  applicationId: string | null;
}

export const EMPTY_ACTIVITY_FILTER: ActivityFilter = {
  type: '',
  range: 'all',
  from: '',
  to: '',
  personId: null,
  organizationId: null,
  applicationId: null,
};

export function isActivityFilterActive(filter: ActivityFilter): boolean {
  return (
    filter.type !== '' ||
    filter.range !== 'all' ||
    filter.personId !== null ||
    filter.organizationId !== null ||
    filter.applicationId !== null
  );
}

/** התאריכים של הטווח שנבחר, כולל שניהם. השבוע מתחיל ביום ראשון. */
export function rangeDates(
  filter: Pick<ActivityFilter, 'range' | 'from' | 'to'>,
  today: IsoDate,
): { from: IsoDate | ''; to: IsoDate | '' } {
  switch (filter.range) {
    case 'all':
      return { from: '', to: '' };
    case 'today':
      return { from: today, to: today };
    case 'week':
      return { from: addDays(today, -dayOfWeek(today)), to: today };
    case 'month':
      return { from: `${today.slice(0, 8)}01`, to: today };
    case 'custom':
      return { from: filter.from, to: filter.to };
  }
}

/** הארגונים שפעולה קשורה אליהם, כמו בציר הזמן של ארגון. */
export type OrganizationsOf = (activity: Activity) => readonly (string | null)[];

export function filterActivities(
  activities: readonly Activity[],
  filter: ActivityFilter,
  today: IsoDate,
  organizationsOf: OrganizationsOf,
): Activity[] {
  const { from, to } = rangeDates(filter, today);

  return activities.filter(
    (item) =>
      (filter.type === '' || item.type === filter.type) &&
      (from === '' || item.date >= from) &&
      (to === '' || item.date <= to) &&
      (filter.personId === null || item.personId === filter.personId) &&
      (filter.applicationId === null || item.applicationId === filter.applicationId) &&
      (filter.organizationId === null || organizationsOf(item).includes(filter.organizationId)),
  );
}

/** הפעולות של יום אחד. */
export interface ActivityDay {
  date: IsoDate;
  activities: Activity[];
}

/** קיבוץ לפי יום, בסדר שבו הפעולות הגיעו (החדשה למעלה). */
export function groupByDay(activities: readonly Activity[]): ActivityDay[] {
  const days: ActivityDay[] = [];
  for (const activity of activities) {
    const last = days.at(-1);
    if (last?.date === activity.date) {
      last.activities.push(activity);
    } else {
      days.push({ date: activity.date, activities: [activity] });
    }
  }
  return days;
}

const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

/** הכותרת של יום: "היום", "אתמול", או "יום שלישי, 08/12/2026". */
export function dayLabel(date: IsoDate, today: IsoDate): string {
  if (date === today) {
    return 'היום';
  }
  if (date === addDays(today, -1)) {
    return 'אתמול';
  }
  const [year, month, day] = date.split('-');
  return `יום ${DAY_NAMES[dayOfWeek(date)]}, ${day}/${month}/${year}`;
}

/** 0 = ראשון, 6 = שבת. */
function dayOfWeek(date: IsoDate): number {
  return toUtcDate(date).getUTCDay();
}

function addDays(date: IsoDate, days: number): IsoDate {
  const result = toUtcDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function toUtcDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}
