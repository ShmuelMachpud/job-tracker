import { addDays } from '../../applications/logic/iso-date';
import { IsoDate } from '../../applications/models/job-application';
import { Activity } from '../../activities/models/activity';
import { Goal, GoalPeriod } from '../models/goal';

/** כמה פעולות נעשו ביעד בתקופה הנוכחית. */
export interface GoalProgress {
  goal: Goal;
  done: number;
  /** done הגיע ליעד או עבר אותו. */
  reached: boolean;
}

/** ההתקדמות בכל יעד, נספרת מיומן הפעולות. */
export function goalProgress(
  goals: readonly Goal[],
  activities: readonly Activity[],
  today: IsoDate,
): GoalProgress[] {
  return goals.map((goal) => {
    const { from, to } = periodRange(goal.period, today);
    const done = activities.filter(
      (activity) =>
        activity.type === goal.activityType && activity.date >= from && activity.date <= to,
    ).length;
    return { goal, done, reached: done >= goal.target };
  });
}

/** התקופה שבה נמצא היום: היום עצמו, או השבוע מיום ראשון עד שבת. */
export function periodRange(period: GoalPeriod, today: IsoDate): { from: IsoDate; to: IsoDate } {
  if (period === 'daily') {
    return { from: today, to: today };
  }
  const from = startOfWeek(today);
  return { from, to: addDays(from, 6) };
}

/** יום ראשון של השבוע שבו נמצא התאריך. */
export function startOfWeek(date: IsoDate): IsoDate {
  const [year, month, day] = date.split('-').map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = ראשון
  return addDays(date, -dayOfWeek);
}
