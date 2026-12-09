import { Params } from '@angular/router';

import { JobApplication } from '../../applications/models/job-application';
import { Person } from '../../people/models/person';

/**
 * מה שטופס הפעולה ממלא מראש כשהוא נפתח מתוך עמוד של אדם, משרה או ארגון.
 * null בשדה = אין מה למלא בו.
 */
export interface ActivityPrefill {
  personId: string | null;
  applicationId: string | null;
  organizationId: string | null;
}

export const EMPTY_ACTIVITY_PREFILL: ActivityPrefill = {
  personId: null,
  applicationId: null,
  organizationId: null,
};

/** איזה פרמטר בכתובת של מסך הפעולות מתאים לכל עמוד. */
const PREFILL_BY_PAGE: Record<string, keyof ActivityPrefill> = {
  people: 'personId',
  jobs: 'applicationId',
  companies: 'organizationId',
  agencies: 'organizationId',
};

/**
 * הפרמטרים לכתובת של מסך הפעולות, לפי העמוד שממנו נפתחה "הוספת פעולה".
 * למשל "/people/123" → { personId: '123' }. בכל עמוד אחר, בלי פרמטרים.
 */
export function prefillParamsFromUrl(url: string): Params {
  const [page, id] = url.split(/[?#]/)[0].split('/').filter(Boolean);
  const key = PREFILL_BY_PAGE[page];
  return key && id ? { [key]: id } : {};
}

/** הארגון שבחירת משרה ממלאת: החברה המעסיקה, אם ידועה. */
export function organizationForJob(job: JobApplication): string | null {
  return job.employerId;
}

/** הארגון שבחירת אדם (בלי משרה) ממלאת: הארגון שבו הוא עובד, אם ידוע. */
export function organizationForPerson(person: Person): string | null {
  return person.organizationId;
}

export interface PeopleByJob {
  /** האנשים שמעורבים במשרה, בסדר שבו הם רשומים בה. */
  inJob: Person[];
  /** כל השאר, בסדר המקורי. */
  others: Person[];
}

/** האנשים לבחירה בטופס פעולה, כשהאנשים של המשרה שנבחרה מוצגים קודם. */
export function splitPeopleByJob(people: readonly Person[], job: JobApplication): PeopleByJob {
  const byId = new Map(people.map((person) => [person.id, person]));
  const inJob = job.people
    .map((jobPerson) => byId.get(jobPerson.personId))
    .filter((person): person is Person => person !== undefined);
  const inJobIds = new Set(inJob.map((person) => person.id));
  return { inJob, others: people.filter((person) => !inJobIds.has(person.id)) };
}
