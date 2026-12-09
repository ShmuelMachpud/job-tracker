import { Organization, ORGANIZATION_TYPE_LABELS } from '../../catalogs/models/catalog';
import { Person } from '../../people/models/person';
import { personSubtitle } from '../../people/logic/person-summary';
import { DuplicatePair, DuplicateSide, DuplicateView } from '../models/data-completion';

/** "3 משרות", כדי לדעת במיזוג מי מהשניים הוא העיקרי. */
export function jobCountLabel(count: number): string {
  return count === 0 ? 'בלי משרות' : count === 1 ? 'משרה אחת' : `${count} משרות`;
}

/** אדם בזוג כפילויות: התפקיד והארגון, וכמה משרות יש לו. */
export function personSide(
  person: Person,
  organization: string | null,
  jobs: number,
): DuplicateSide {
  return {
    id: person.id,
    name: person.name,
    detail: [personSubtitle(person, organization), jobCountLabel(jobs)]
      .filter((part) => part !== '')
      .join(' · '),
    link: ['/people', person.id],
  };
}

/** ארגון בזוג כפילויות: הסוג, וכמה משרות יש לו (כחברה או כחברת השמה). */
export function organizationSide(organization: Organization, jobs: number): DuplicateSide {
  return {
    id: organization.id,
    name: organization.name,
    detail: `${ORGANIZATION_TYPE_LABELS[organization.type]} · ${jobCountLabel(jobs)}`,
    link: [organization.type === 'agency' ? '/agencies' : '/companies', organization.id],
  };
}

export function toDuplicateView<T>(
  pair: DuplicatePair<T>,
  sideOf: (item: T) => DuplicateSide,
): DuplicateView {
  return {
    key: pair.key,
    reason: pair.reason,
    first: sideOf(pair.first),
    second: sideOf(pair.second),
  };
}
