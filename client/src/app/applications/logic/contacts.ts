import { JobApplication } from '../models/job-application';

/** איש הקשר שדרכו הגעתי למשרה (הערוץ), אם יש. */
export function channelContactId(application: JobApplication): string | null {
  return application.contacts.find((contact) => contact.isChannel)?.personId ?? null;
}

/** האם איש הקשר מקושר למשרה, כערוץ או סתם. */
export function hasContact(application: JobApplication, personId: string): boolean {
  return application.contacts.some((contact) => contact.personId === personId);
}
