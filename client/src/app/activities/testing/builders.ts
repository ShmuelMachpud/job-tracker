import { Activity } from '../models/activity';

/** נתוני בדיקה: ערכי ברירת מחדל סבירים, וכל בדיקה משנה רק את מה שחשוב לה. */

export function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'a1',
    type: 'phoneCall',
    date: '2026-11-10',
    time: null,
    channel: 'phone',
    summary: 'שיחה',
    personId: 'r1',
    applicationId: null,
    organizationId: null,
    createdAt: '2026-11-10T10:00:00+00:00',
    updatedAt: '2026-11-10T10:00:00+00:00',
    ...overrides,
  };
}
