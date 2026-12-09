import { IsoDate, IsoDateTime } from '../../applications/models/job-application';

/** איפה האדם נמצא. קבוע, ולא תלוי במשרה. מקביל ל־PersonAffiliation בשרת. */
export const PERSON_AFFILIATIONS = ['employee', 'freelance', 'personal'] as const;

export type PersonAffiliation = (typeof PERSON_AFFILIATIONS)[number];

export const PERSON_AFFILIATION_LABELS: Record<PersonAffiliation, string> = {
  employee: 'עובד בארגון',
  freelance: 'עצמאי',
  personal: 'היכרות אישית',
};

/**
 * מצב החיבור בלינקדאין. מחושב מהפעולות מול האדם:
 * "שלחתי בקשת התחברות" = נשלחה בקשה, "הבקשה התקבלה" = מחוברים.
 */
export const LINKEDIN_CONNECTIONS = ['none', 'requested', 'connected'] as const;

export type LinkedInConnection = (typeof LINKEDIN_CONNECTIONS)[number];

export const LINKEDIN_CONNECTION_LABELS: Record<LinkedInConnection, string> = {
  none: 'לא מחוברים',
  requested: 'נשלחה בקשה',
  connected: 'מחוברים',
};

/**
 * אדם שדיברתי איתו, סביב משרה או בלי קשר למשרה. מקביל ל־Person בשרת.
 * מה הוא עשה במשרה מסוימת נשמר בתפקיד שלו במשרה (JobPerson), לא כאן.
 */
export interface Person {
  id: string;
  name: string;
  /** null = לא ידוע. */
  affiliation: PersonAffiliation | null;
  /** הארגון שבו האדם עובד (חברה או חברת השמה). רק לעובד בארגון. */
  organizationId: string | null;
  /** התפקיד או הכותרת בארגון, למשל "Software Team Lead". */
  title: string | null;
  phone: string | null;
  email: string | null;
  linkedIn: string | null;
  notes: string | null;
  /** מחושב בשרת מהפעולות מול האדם. */
  lastContactAt: IsoDate | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/**
 * מה שהאתר שולח ביצירה ובעדכון. מקביל ל־PersonRequest בשרת.
 * הארגון נשלח בשם: השרת מקשר לארגון קיים באותו שם, או יוצר חדש.
 */
export interface PersonRequest {
  name: string;
  affiliation: PersonAffiliation | null;
  organizationId: string | null;
  organizationName: string | null;
  title: string | null;
  phone: string | null;
  email: string | null;
  linkedIn: string | null;
  notes: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
}
