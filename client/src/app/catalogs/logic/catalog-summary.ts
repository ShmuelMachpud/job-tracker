import { isClosed, reachedInterview } from '../../applications/logic/status-groups';
import { JobApplication } from '../../applications/models/job-application';
import { Recruiter } from '../../recruiters/models/recruiter';

export interface JobCount {
  total: number;
  /** משרות שהתהליך בהן עוד לא נגמר. */
  active: number;
  /** משרות שהגיעו לראיון או הלאה. */
  interviewed: number;
}

export const NO_JOBS: JobCount = { total: 0, active: 0, interviewed: 0 };

/** כמה משרות מקושרות לכל חברה, חברת השמה או פלטפורמה. */
export function countJobsBy(
  applications: readonly JobApplication[],
  field: 'companyId' | 'agencyId' | 'platformId',
): Map<string, JobCount> {
  const counts = new Map<string, JobCount>();
  for (const application of applications) {
    const id = application[field];
    if (id === null) {
      continue;
    }
    const current = counts.get(id) ?? NO_JOBS;
    counts.set(id, {
      total: current.total + 1,
      active: current.active + (isClosed(application.status) ? 0 : 1),
      interviewed: current.interviewed + (reachedInterview(application) ? 1 : 0),
    });
  }
  return counts;
}

/** כמה אנשי קשר מקושרים לכל חברה או חברת השמה. */
export function countContactsBy(
  recruiters: readonly Recruiter[],
  field: 'companyId' | 'agencyId',
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const recruiter of recruiters) {
    const id = recruiter[field];
    if (id !== null) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** "3 משרות · 2 פעילות", או null כשאין. */
export function jobsLabel(count: JobCount): string | null {
  if (count.total === 0) {
    return null;
  }
  const total = count.total === 1 ? 'משרה אחת' : `${count.total} משרות`;
  const active =
    count.active === 0 ? 'אין פעילות' : count.active === 1 ? 'פעילה אחת' : `${count.active} פעילות`;
  return `${total} · ${active}`;
}

/** אזהרה לפני מחיקה: מה יתנתק. null כשאין קישורים. */
export function detachWarning(jobs: number, contacts: number, itemSuffix: string): string | null {
  const parts = [
    jobs === 0 ? null : jobs === 1 ? 'משרה אחת' : `${jobs} משרות`,
    contacts === 0 ? null : contacts === 1 ? 'איש קשר אחד' : `${contacts} אנשי קשר`,
  ].filter((part): part is string => part !== null);
  if (parts.length === 0) {
    return null;
  }
  return `${parts.join(' ו־')} יתנתקו ${itemSuffix}`;
}

/** סינון לפי טקסט בשם או בשדות נוספים. */
export function matchesQuery(query: string, ...values: (string | null)[]): boolean {
  const normalized = query.trim().toLocaleLowerCase();
  return (
    normalized === '' ||
    values.some((value) => value !== null && value.toLocaleLowerCase().includes(normalized))
  );
}
