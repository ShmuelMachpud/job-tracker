import { JobApplication } from '../../applications/models/job-application';
import { Person } from '../../people/models/person';
import { AffiliationGap, JobGap, JobWithGaps } from '../models/data-completion';

/** מה חסר במשרה: חברה מעסיקה, פלטפורמה, קישור. ריק = לא חסר כלום. */
export function jobGaps(job: JobApplication): JobGap[] {
  const gaps: JobGap[] = [];
  if (job.employerId === null) {
    gaps.push('employer');
  }
  if (job.platformId === null) {
    gaps.push('platform');
  }
  if ((job.url ?? '').trim() === '') {
    gaps.push('url');
  }
  return gaps;
}

/** המשרות שחסר בהן משהו, באותו סדר שבו הן התקבלו. */
export function findJobsWithGaps(jobs: readonly JobApplication[]): JobWithGaps[] {
  return jobs.map((job) => ({ job, gaps: jobGaps(job) })).filter(({ gaps }) => gaps.length > 0);
}

/** מה חסר בשיוך של אדם, או null כשהשיוך מלא (כולל עצמאי והיכרות אישית, שאין להם ארגון). */
export function affiliationGap(person: Person): AffiliationGap | null {
  if (person.affiliation === null) {
    return 'unknown';
  }
  return person.affiliation === 'employee' && person.organizationId === null
    ? 'noOrganization'
    : null;
}

/** האנשים שהשיוך שלהם לא מלא, באותו סדר שבו הם התקבלו. */
export function findPeopleWithoutAffiliation(
  people: readonly Person[],
): { person: Person; gap: AffiliationGap }[] {
  return people.flatMap((person) => {
    const gap = affiliationGap(person);
    return gap ? [{ person, gap }] : [];
  });
}
