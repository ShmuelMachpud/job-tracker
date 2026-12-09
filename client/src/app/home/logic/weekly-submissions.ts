import { Activity } from '../../activities/models/activity';
import { IsoDate } from '../../applications/models/job-application';
import { periodRange } from '../../goals/logic/goal-progress';

/**
 * כמה קורות חיים שלחתי השבוע (מיום ראשון), לפי יומן הפעולות.
 * נספר כמו היעד "שלחתי קו״ח", כדי שהמדד והיעד יראו את אותו מספר.
 */
export function countSubmissionsThisWeek(activities: readonly Activity[], today: IsoDate): number {
  const { from, to } = periodRange('weekly', today);
  return activities.filter(
    (activity) => activity.type === 'sentCv' && activity.date >= from && activity.date <= to,
  ).length;
}
