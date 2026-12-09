import {
  gotResponse,
  reachedInterview,
  wasSubmitted,
} from '../../applications/logic/status-groups';
import { IsoDate, JobApplication } from '../../applications/models/job-application';
import { SortState, sortBy } from '../../common/logic/sorting';
import { Person } from '../../people/models/person';
import { CatalogRow, NAME_COLUMN } from '../models/catalog-row';

/** כמה משרות מקושרות לכל ארגון, כחברה מעסיקה או כחברת השמה. */
export function countJobsBy(
  applications: readonly JobApplication[],
  field: 'employerId' | 'agencyId',
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const application of applications) {
    const id = application[field];
    if (id !== null) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** המספרים של פלטפורמה בטבלת ההשוואה. */
export interface PlatformStats {
  /** כמה משרות נמצאו בפלטפורמה. */
  found: number;
  submitted: number;
  /** משרות שהגיעה בהן תגובה מהחברה, כמו במדד "אחוז תגובה". */
  responses: number;
  interviews: number;
}

export const NO_PLATFORM_STATS: PlatformStats = {
  found: 0,
  submitted: 0,
  responses: 0,
  interviews: 0,
};

/** המספרים של כל פלטפורמה, לפי המשרות שנמצאו בה. */
export function statsByPlatform(
  applications: readonly JobApplication[],
): Map<string, PlatformStats> {
  const stats = new Map<string, PlatformStats>();
  for (const application of applications) {
    if (application.platformId === null) {
      continue;
    }
    const current = stats.get(application.platformId) ?? NO_PLATFORM_STATS;
    stats.set(application.platformId, {
      found: current.found + 1,
      submitted: current.submitted + (wasSubmitted(application) ? 1 : 0),
      responses: current.responses + (gotResponse(application) ? 1 : 0),
      interviews: current.interviews + (reachedInterview(application) ? 1 : 0),
    });
  }
  return stats;
}

/** אחוז התגובה מתוך המשרות שהוגשו. null כשלא הוגשה אף משרה. */
export function responseRate(stats: PlatformStats): number | null {
  return stats.submitted === 0 ? null : Math.round((stats.responses / stats.submitted) * 100);
}

/** כמה אנשים עובדים בכל ארגון. */
export function countPeopleByOrganization(people: readonly Person[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const person of people) {
    const id = person.organizationId;
    if (id !== null) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** כמה חברות מעסיקות שונות עבדה כל חברת השמה איתן מולי, לפי המשרות. */
export function countEmployersByAgency(
  applications: readonly JobApplication[],
): Map<string, number> {
  const employers = new Map<string, Set<string>>();
  for (const { agencyId, employerId } of applications) {
    if (agencyId !== null && employerId !== null) {
      employers.set(agencyId, (employers.get(agencyId) ?? new Set()).add(employerId));
    }
  }
  return new Map([...employers].map(([id, set]) => [id, set.size]));
}

/** מספר לתצוגה בטבלה: null (מוצג "-") כשאין. */
export function countLabel(count: number | undefined): string | null {
  return count ? String(count) : null;
}

/** תאריך לתצוגה בטבלה: "19/11/2026". */
export function dateLabel(date: IsoDate | undefined): string | null {
  if (!date) {
    return null;
  }
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

/** מיון שורות הטבלה לפי העמודה שנבחרה. */
export function sortRows(rows: readonly CatalogRow[], sort: SortState): CatalogRow[] {
  return sortBy(rows, sort, (row, column) =>
    column === NAME_COLUMN ? row.name : (row.sortValues[column] ?? null),
  );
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
