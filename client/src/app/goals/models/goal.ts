import { IsoDateTime } from '../../applications/models/job-application';
import { ActivityType } from '../../activities/models/activity';

export const GOAL_PERIODS = ['daily', 'weekly'] as const;

/** על איזו תקופה היעד נספר. שבוע מתחיל ביום ראשון. */
export type GoalPeriod = (typeof GOAL_PERIODS)[number];

export const GOAL_PERIOD_LABELS: Record<GoalPeriod, string> = {
  daily: 'ביום',
  weekly: 'בשבוע',
};

/** איך מתארים את התקופה הנוכחית ליד ההתקדמות: "3 מתוך 5 השבוע". */
export const CURRENT_PERIOD_LABELS: Record<GoalPeriod, string> = {
  daily: 'היום',
  weekly: 'השבוע',
};

/** עד כמה פעולות ביעד אחד. מקביל ל־Goal.MaxTarget בשרת. */
export const MAX_GOAL_TARGET = 100;

/** מקביל ל־Goal בשרת. */
export interface Goal {
  id: string;
  activityType: ActivityType;
  /** כמה פעולות בתקופה. */
  target: number;
  period: GoalPeriod;
  /** הסדר בכרטיס, מ־0. */
  position: number;
  createdAt: IsoDateTime;
}

/** יעד אחד בשמירה של כרטיס היעדים. מקביל ל־GoalRequest בשרת. */
export interface GoalRequest {
  activityType: ActivityType;
  target: number;
  period: GoalPeriod;
}
