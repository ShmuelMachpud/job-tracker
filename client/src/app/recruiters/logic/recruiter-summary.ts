import { isClosed } from '../../applications/logic/status-groups';
import { JobApplication } from '../../applications/models/job-application';
import { RECRUITER_KIND_LABELS, Recruiter, RecruiterKind } from '../models/recruiter';

export interface RecruiterJobCount {
  total: number;
  /** משרות שהתהליך בהן עוד לא נגמר (לא "נדחה" ולא "אין מענה"). */
  active: number;
}

const NO_JOBS: RecruiterJobCount = { total: 0, active: 0 };

/** כמה משרות מקושרות לכל איש קשר (כערוץ או סתם). איש קשר בלי משרות לא מופיע במפה. */
export function countJobsByRecruiter(
  applications: readonly JobApplication[],
): Map<string, RecruiterJobCount> {
  const counts = new Map<string, RecruiterJobCount>();

  for (const application of applications) {
    for (const { recruiterId } of application.contacts) {
      const current = counts.get(recruiterId) ?? NO_JOBS;
      counts.set(recruiterId, {
        total: current.total + 1,
        active: current.active + (isClosed(application.status) ? 0 : 1),
      });
    }
  }

  return counts;
}

/** שם הארגון של איש קשר: חברת ההשמה למגייסת השמה, אחרת החברה. null כשאין. */
export type OrgOf = (recruiter: Recruiter) => string | null;

export function jobCountFor(
  counts: ReadonlyMap<string, RecruiterJobCount>,
  recruiterId: string,
): RecruiterJobCount {
  return counts.get(recruiterId) ?? NO_JOBS;
}

export interface RecruiterFilter {
  query: string;
  kind: RecruiterKind | null;
}

export const EMPTY_RECRUITER_FILTER: RecruiterFilter = { query: '', kind: null };

export function filterRecruiters(
  recruiters: readonly Recruiter[],
  filter: RecruiterFilter,
  orgOf: OrgOf,
): Recruiter[] {
  const query = normalize(filter.query);

  return recruiters.filter(
    (recruiter) =>
      (filter.kind === null || recruiter.kind === filter.kind) &&
      (query === '' ||
        [recruiter.name, orgOf(recruiter), recruiter.email, recruiter.title].some(
          (value) => value !== null && normalize(value).includes(query),
        )),
  );
}

export function isRecruiterFilterActive(filter: RecruiterFilter): boolean {
  return normalize(filter.query) !== '' || filter.kind !== null;
}

/** אנשי קשר ששמם או הארגון שלהם מתאימים לטקסט שהוקלד, להשלמה אוטומטית. */
export function matchRecruiters(
  recruiters: readonly Recruiter[],
  text: string,
  orgOf: OrgOf,
): Recruiter[] {
  const query = normalize(text);
  if (query === '') {
    return [...recruiters];
  }
  return recruiters.filter((recruiter) => {
    const org = orgOf(recruiter);
    return (
      normalize(recruiter.name).includes(query) || (org !== null && normalize(org).includes(query))
    );
  });
}

/** הארגון, רק כשהוא מוסיף מידע: רשומה שנקראת בשם חברת ההשמה עצמה לא צריכה אותו פעמיים. */
function distinctOrg(recruiter: Recruiter, org: string | null): string | null {
  const name = org?.trim();
  return name && normalize(name) !== normalize(recruiter.name) ? name : null;
}

/** הטקסט שמופיע בשדה ובהשלמה: שם, ובסוגריים הארגון אם יש. */
export function recruiterLabel(recruiter: Recruiter, org: string | null): string {
  const distinct = distinctOrg(recruiter, org);
  return distinct ? `${recruiter.name} (${distinct})` : recruiter.name;
}

/** השורה שמתחת לשם: הסוג, התפקיד והארגון. */
export function recruiterSubtitle(recruiter: Recruiter, org: string | null): string {
  return [RECRUITER_KIND_LABELS[recruiter.kind], recruiter.title, distinctOrg(recruiter, org)]
    .filter((part): part is string => !!part && part.trim() !== '')
    .join(' · ');
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}
