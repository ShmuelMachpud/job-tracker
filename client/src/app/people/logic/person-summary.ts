import { isClosed } from '../../applications/logic/status-groups';
import { JobApplication } from '../../applications/models/job-application';
import { OrganizationType } from '../../catalogs/models/catalog';
import { SortState, sortBy } from '../../common/logic/sorting';
import {
  LINKEDIN_CONNECTIONS,
  LinkedInConnection,
  PERSON_AFFILIATION_LABELS,
  Person,
} from '../models/person';

export interface PersonJobCount {
  total: number;
  /** משרות שהתהליך בהן עוד לא נגמר (לא "נדחה" ולא "אין מענה"). */
  active: number;
}

const NO_JOBS: PersonJobCount = { total: 0, active: 0 };

/** כמה משרות מקושרות לכל אדם, בכל תפקיד. אדם בלי משרות לא מופיע במפה. */
export function countJobsByPerson(
  applications: readonly JobApplication[],
): Map<string, PersonJobCount> {
  const counts = new Map<string, PersonJobCount>();

  for (const application of applications) {
    for (const { personId } of application.people) {
      const current = counts.get(personId) ?? NO_JOBS;
      counts.set(personId, {
        total: current.total + 1,
        active: current.active + (isClosed(application.status) ? 0 : 1),
      });
    }
  }

  return counts;
}

/** שם הארגון שבו האדם עובד. null כשאין. */
export type OrgOf = (person: Person) => string | null;

export function jobCountFor(
  counts: ReadonlyMap<string, PersonJobCount>,
  personId: string,
): PersonJobCount {
  return counts.get(personId) ?? NO_JOBS;
}

/**
 * איפה האדם נמצא, לסינון: עובד בחברה, עובד בחברת השמה, עצמאי או היכרות אישית.
 * מחושב מהשיוך של האדם ומהסוג של הארגון שבו הוא עובד.
 */
export const PERSON_PLACEMENTS = ['employer', 'agency', 'freelance', 'personal'] as const;

export type PersonPlacement = (typeof PERSON_PLACEMENTS)[number];

export const PERSON_PLACEMENT_LABELS: Record<PersonPlacement, string> = {
  employer: 'בחברה',
  agency: 'בחברת השמה',
  freelance: 'עצמאי',
  personal: 'היכרות אישית',
};

export function placementOf(
  person: Person,
  organizationType: OrganizationType | null,
): PersonPlacement | null {
  if (person.affiliation === 'employee') {
    return organizationType;
  }
  return person.affiliation;
}

export interface PersonFilter {
  query: string;
  placement: PersonPlacement | null;
  organizationId: string | null;
  connection: LinkedInConnection | null;
}

export const EMPTY_PERSON_FILTER: PersonFilter = {
  query: '',
  placement: null,
  organizationId: null,
  connection: null,
};

/** מה שהסינון צריך ושלא נמצא על האדם עצמו. */
export interface PersonFilterContext {
  orgOf: OrgOf;
  organizationTypeOf: (person: Person) => OrganizationType | null;
  /** null למי שאין לו לינקדאין. */
  connectionOf: (person: Person) => LinkedInConnection | null;
}

export function filterPeople(
  people: readonly Person[],
  filter: PersonFilter,
  context: PersonFilterContext,
): Person[] {
  const query = normalize(filter.query);

  return people.filter(
    (person) =>
      (filter.placement === null ||
        placementOf(person, context.organizationTypeOf(person)) === filter.placement) &&
      (filter.organizationId === null || person.organizationId === filter.organizationId) &&
      (filter.connection === null || context.connectionOf(person) === filter.connection) &&
      (query === '' ||
        [person.name, context.orgOf(person), person.email, person.title].some(
          (value) => value !== null && normalize(value).includes(query),
        )),
  );
}

export function isPersonFilterActive(filter: PersonFilter): boolean {
  return (
    normalize(filter.query) !== '' ||
    filter.placement !== null ||
    filter.organizationId !== null ||
    filter.connection !== null
  );
}

/** העמודות שאפשר למיין לפיהן בטבלת האנשים. */
export type PersonSortColumn = 'person' | 'connection' | 'jobs' | 'lastContact' | 'nextAction';

/** ברירת המחדל: הקשר האחרון למעלה. */
export const DEFAULT_PERSON_SORT: SortState<PersonSortColumn> = {
  column: 'lastContact',
  direction: 'desc',
};

/** מיון הטבלה לפי העמודה שנבחרה. בערכים שווים נשאר הסדר הקודם (לפי שם). */
export function sortPeople(
  people: readonly Person[],
  sort: SortState<PersonSortColumn>,
  context: {
    jobCounts: ReadonlyMap<string, PersonJobCount>;
    connectionOf: (person: Person) => LinkedInConnection | null;
  },
): Person[] {
  return sortBy(people, sort, (person, column) => {
    switch (column) {
      case 'person':
        return person.name;
      case 'connection': {
        const connection = context.connectionOf(person);
        return connection === null ? null : LINKEDIN_CONNECTIONS.indexOf(connection);
      }
      case 'jobs':
        return jobCountFor(context.jobCounts, person.id).total;
      case 'lastContact':
        return person.lastContactAt;
      case 'nextAction':
        return person.nextActionAt;
    }
  });
}

/** אנשי קשר ששמם או הארגון שלהם מתאימים לטקסט שהוקלד, להשלמה אוטומטית. */
export function matchPeople(people: readonly Person[], text: string, orgOf: OrgOf): Person[] {
  const query = normalize(text);
  if (query === '') {
    return [...people];
  }
  return people.filter((person) => {
    const org = orgOf(person);
    return (
      normalize(person.name).includes(query) || (org !== null && normalize(org).includes(query))
    );
  });
}

/** הארגון, רק כשהוא מוסיף מידע: רשומה שנקראת בשם חברת ההשמה עצמה לא צריכה אותו פעמיים. */
function distinctOrg(person: Person, org: string | null): string | null {
  const name = org?.trim();
  return name && normalize(name) !== normalize(person.name) ? name : null;
}

/** הטקסט שמופיע בשדה ובהשלמה: שם, ובסוגריים הארגון אם יש. */
export function personLabel(person: Person, org: string | null): string {
  const distinct = distinctOrg(person, org);
  return distinct ? `${person.name} (${distinct})` : person.name;
}

/** השורה שמתחת לשם: התפקיד והארגון, או "עצמאי" / "היכרות אישית" למי שלא עובד בארגון. */
export function personSubtitle(person: Person, org: string | null): string {
  const affiliation =
    person.affiliation === null || person.affiliation === 'employee'
      ? null
      : PERSON_AFFILIATION_LABELS[person.affiliation];
  return [person.title, distinctOrg(person, org), affiliation]
    .filter((part): part is string => !!part && part.trim() !== '')
    .join(' · ');
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}
