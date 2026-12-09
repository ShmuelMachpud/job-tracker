import { jobTitle } from '../../applications/logic/job-labels';
import { JobApplication } from '../../applications/models/job-application';
import { Organization } from '../../catalogs/models/catalog';
import { Person } from '../../people/models/person';

/** תוצאה בחיפוש הכללי: מה מוצג, ולאן היא מובילה. */
export interface SearchResult {
  label: string;
  detail: string | null;
  link: string[];
}

export interface SearchGroup {
  title: string;
  results: SearchResult[];
}

/** כמה תוצאות מוצגות לכל סוג, כדי שהרשימה תישאר קצרה. */
export const MAX_RESULTS_PER_GROUP = 5;

/**
 * מחפש אדם, ארגון או משרה לפי שם (ובמשרה גם לפי התפקיד), בלי הבדל בין אותיות גדולות וקטנות.
 * מחזיר רק קבוצות שיש בהן תוצאות.
 */
export function searchAll(
  query: string,
  data: {
    people: readonly Person[];
    organizations: readonly Organization[];
    jobs: readonly JobApplication[];
  },
): SearchGroup[] {
  const term = query.trim().toLowerCase();
  if (term === '') {
    return [];
  }
  const matches = (...values: (string | null)[]) =>
    values.some((value) => value?.toLowerCase().includes(term));

  const groups: SearchGroup[] = [
    {
      title: 'אנשים',
      results: data.people
        .filter((person) => matches(person.name))
        .map((person) => ({
          label: person.name,
          detail: person.title,
          link: ['/people', person.id],
        })),
    },
    {
      title: 'ארגונים',
      results: data.organizations
        .filter((organization) => matches(organization.name))
        .map((organization) => ({
          label: organization.name,
          detail: organization.type === 'agency' ? 'חברת השמה' : 'חברה',
          link: [organization.type === 'agency' ? '/agencies' : '/companies', organization.id],
        })),
    },
    {
      title: 'משרות',
      results: data.jobs
        .filter((job) => matches(job.employerName, job.role))
        .map((job) => ({ label: jobTitle(job), detail: job.role, link: ['/jobs', job.id] })),
    },
  ];

  return groups
    .map((group) => ({ ...group, results: group.results.slice(0, MAX_RESULTS_PER_GROUP) }))
    .filter((group) => group.results.length > 0);
}
