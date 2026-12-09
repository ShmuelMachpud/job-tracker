import { SortState, sortBy } from '../../common/logic/sorting';
import { APPLICATION_STATUSES } from '../models/application-status';
import { JobApplication } from '../models/job-application';

/**
 * החדשה ביותר למעלה: לפי תאריך ההגשה, ובאותו יום לפי השעה.
 * באותו יום, משרות בלי שעה מופיעות אחרי משרות עם שעה, ובינן לבין עצמן לפי מתי נוספו.
 */
export function sortApplications(applications: readonly JobApplication[]): JobApplication[] {
  return [...applications].sort(
    (a, b) =>
      b.appliedAt.localeCompare(a.appliedAt) ||
      (b.appliedTime ?? '').localeCompare(a.appliedTime ?? '') ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

/** העמודות שאפשר למיין לפיהן בטבלת המשרות. */
export type JobSortColumn = 'job' | 'status' | 'source' | 'waiting' | 'nextAction';

/** ברירת המחדל: הפעילות האחרונה למעלה, כלומר מי שממתינה הכי מעט ימים. */
export const DEFAULT_JOB_SORT: SortState<JobSortColumn> = { column: 'waiting', direction: 'asc' };

/** מה שהמיון צריך ושלא נמצא על המשרה עצמה. */
export interface JobSortContext {
  /** ימים מאז הפעילות האחרונה במשרה. */
  waitingDays: (application: JobApplication) => number | null;
  /** מה שמוצג בעמודת "דרך מי / פלטפורמה". */
  sourceName: (application: JobApplication) => string | null;
}

/** מיון הטבלה לפי העמודה שנבחרה. בערכים שווים נשאר הסדר של sortApplications. */
export function sortJobs(
  applications: readonly JobApplication[],
  sort: SortState<JobSortColumn>,
  context: JobSortContext,
): JobApplication[] {
  return sortBy(sortApplications(applications), sort, (application, column) => {
    switch (column) {
      case 'job':
        return `${application.appliedAt}T${application.appliedTime ?? ''}`;
      case 'status':
        return APPLICATION_STATUSES.indexOf(application.status);
      case 'source':
        return context.sourceName(application);
      case 'waiting':
        return context.waitingDays(application);
      case 'nextAction':
        return application.nextActionAt;
    }
  });
}
