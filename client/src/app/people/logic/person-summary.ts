import { isClosed } from '../../applications/logic/status-groups';
import { JobApplication } from '../../applications/models/job-application';
import { PERSON_AFFILIATION_LABELS, Person, PersonAffiliation } from '../models/person';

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

export interface PersonFilter {
  query: string;
  affiliation: PersonAffiliation | null;
}

export const EMPTY_PERSON_FILTER: PersonFilter = { query: '', affiliation: null };

export function filterPeople(
  people: readonly Person[],
  filter: PersonFilter,
  orgOf: OrgOf,
): Person[] {
  const query = normalize(filter.query);

  return people.filter(
    (person) =>
      (filter.affiliation === null || person.affiliation === filter.affiliation) &&
      (query === '' ||
        [person.name, orgOf(person), person.email, person.title].some(
          (value) => value !== null && normalize(value).includes(query),
        )),
  );
}

export function isPersonFilterActive(filter: PersonFilter): boolean {
  return normalize(filter.query) !== '' || filter.affiliation !== null;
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
