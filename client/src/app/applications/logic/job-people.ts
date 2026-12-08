import { JobApplication } from '../models/job-application';

/**
 * האדם הראשי במשרה, שמוצג ליד המשרה ושהיומן במשרה מתנהל מולו:
 * המפרסם אם יש, אחריו המגייס, ואם אין אף אחד מהם הראשון ברשימה.
 */
export function mainPersonId(application: JobApplication): string | null {
  const people = application.people;
  return (
    (
      people.find((person) => person.role === 'publisher') ??
      people.find((person) => person.role === 'recruiter') ??
      people[0]
    )?.personId ?? null
  );
}

/** האם האדם מעורב במשרה, בכל תפקיד. */
export function hasPerson(application: JobApplication, personId: string): boolean {
  return application.people.some((person) => person.personId === personId);
}
