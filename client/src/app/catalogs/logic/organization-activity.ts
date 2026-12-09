import { Activity } from '../../activities/models/activity';
import { IsoDate, JobApplication } from '../../applications/models/job-application';
import { Person } from '../../people/models/person';

/**
 * היום של הפעילות האחרונה בכל ארגון, כמו בציר הזמן שלו:
 * הפעילות האחרונה במשרות שלו (כחברה מעסיקה או כחברת השמה), פעולות מול הארגון עצמו,
 * ופעולות מול האנשים שעובדים בו.
 */
export function lastActivityByOrganization(
  applications: readonly JobApplication[],
  jobLastActivity: ReadonlyMap<string, IsoDate>,
  activities: readonly Activity[],
  people: readonly Person[],
): Map<string, IsoDate> {
  const latest = new Map<string, IsoDate>();
  const touch = (organizationId: string | null, date: IsoDate | undefined) => {
    if (organizationId !== null && date !== undefined) {
      const current = latest.get(organizationId);
      if (current === undefined || date > current) {
        latest.set(organizationId, date);
      }
    }
  };

  for (const application of applications) {
    const date = jobLastActivity.get(application.id);
    touch(application.employerId, date);
    touch(application.agencyId, date);
  }

  const organizationOfPerson = new Map(people.map((person) => [person.id, person.organizationId]));
  for (const activity of activities) {
    touch(activity.organizationId, activity.date);
    if (activity.personId !== null) {
      touch(organizationOfPerson.get(activity.personId) ?? null, activity.date);
    }
  }

  return latest;
}
