import { Activity } from '../../activities/models/activity';
import { LinkedInConnection, Person } from '../models/person';

/**
 * מצב החיבור בלינקדאין של כל אדם שיש מולו פעולת חיבור.
 * "הבקשה התקבלה" גוברת על "שלחתי בקשת התחברות", בלי קשר לסדר. מי שלא מופיע במפה לא מחובר.
 */
export function connectionsByPerson(
  activities: readonly Activity[],
): Map<string, LinkedInConnection> {
  const connections = new Map<string, LinkedInConnection>();

  for (const activity of activities) {
    if (activity.personId === null) {
      continue;
    }
    if (activity.type === 'connectionAccepted') {
      connections.set(activity.personId, 'connected');
    } else if (
      activity.type === 'connectionRequestSent' &&
      connections.get(activity.personId) !== 'connected'
    ) {
      connections.set(activity.personId, 'requested');
    }
  }

  return connections;
}

/** מצב החיבור של אדם. null למי שאין לו לינקדאין: אצלו אין מה להציג. */
export function connectionOf(
  person: Person,
  connections: ReadonlyMap<string, LinkedInConnection>,
): LinkedInConnection | null {
  if (!person.linkedIn?.trim()) {
    return null;
  }
  return connections.get(person.id) ?? 'none';
}
