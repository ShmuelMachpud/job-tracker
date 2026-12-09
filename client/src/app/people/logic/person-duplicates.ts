import { normalizeName } from '../../catalogs/logic/catalog-names';
import { Person } from '../models/person';

/** אדם קיים שנראה כמו האדם שמוסיפים או עורכים, ובמה הוא דומה. */
export interface PersonDuplicate {
  person: Person;
  by: 'name' | 'linkedIn';
}

export const DUPLICATE_BY_LABELS: Record<PersonDuplicate['by'], string> = {
  name: 'אותו שם',
  linkedIn: 'אותו LinkedIn',
};

/**
 * כתובת לינקדאין להשוואה: בלי http/https, בלי www, בלי פרמטרים ובלי / בסוף,
 * ובלי הבדל בין אותיות גדולות וקטנות. ריק אם אין כתובת.
 */
export function normalizeLinkedIn(url: string): string {
  return url
    .trim()
    .toLocaleLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');
}

/**
 * אנשים קיימים עם אותו שם או אותו לינקדאין. האדם שנערך עצמו לא נחשב.
 * אדם שדומה בשניהם מופיע פעם אחת, לפי הלינקדאין (סימן חזק יותר מהשם).
 */
export function findPersonDuplicates(
  people: readonly Person[],
  candidate: { name: string; linkedIn: string },
  excludeId: string | null,
): PersonDuplicate[] {
  const name = normalizeName(candidate.name);
  const linkedIn = normalizeLinkedIn(candidate.linkedIn);
  const duplicates: PersonDuplicate[] = [];

  for (const person of people) {
    if (person.id === excludeId) {
      continue;
    }
    if (linkedIn !== '' && normalizeLinkedIn(person.linkedIn ?? '') === linkedIn) {
      duplicates.push({ person, by: 'linkedIn' });
    } else if (name !== '' && normalizeName(person.name) === name) {
      duplicates.push({ person, by: 'name' });
    }
  }
  return duplicates;
}
