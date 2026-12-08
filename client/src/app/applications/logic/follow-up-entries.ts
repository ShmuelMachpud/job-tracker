import { PersonFollowUp } from '../../people/logic/person-follow-ups';
import { FollowUp } from './follow-ups';

/** פריט אחד ברשימת "צריך לעקוב": משרה או מגייס. */
export type FollowUpEntry =
  { kind: 'application'; followUp: FollowUp } | { kind: 'person'; followUp: PersonFollowUp };

/** משרות ומגייסים ברשימה אחת, הדחוף ביותר ראשון (לפי ימי איחור או המתנה). */
export function mergeFollowUps(
  applications: readonly FollowUp[],
  people: readonly PersonFollowUp[],
): FollowUpEntry[] {
  const entries: FollowUpEntry[] = [
    ...applications.map((followUp) => ({ kind: 'application' as const, followUp })),
    ...people.map((followUp) => ({ kind: 'person' as const, followUp })),
  ];
  // sort יציב: באותה דחיפות, משרות לפני מגייסים
  return entries.sort((a, b) => urgency(b) - urgency(a));
}

function urgency(entry: FollowUpEntry): number {
  const reason = entry.followUp.reason;
  return reason.kind === 'nextActionDue' ? reason.daysLate : reason.days;
}

export function followUpKey(entry: FollowUpEntry): string {
  return entry.kind === 'application'
    ? `application-${entry.followUp.application.id}`
    : `person-${entry.followUp.person.id}`;
}
