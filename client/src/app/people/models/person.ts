import { IsoDate, IsoDateTime } from '../../applications/models/job-application';

export const PERSON_KINDS = ['internal', 'agency', 'hiringManager', 'referrer'] as const;

export type PersonKind = (typeof PERSON_KINDS)[number];

export const PERSON_KIND_LABELS: Record<PersonKind, string> = {
  internal: 'מגייסת בחברה',
  agency: 'מגייסת בחברת השמה',
  hiringManager: 'מנהל מגייס',
  referrer: 'עובד',
};

/**
 * איש קשר: מגייסת בחברה, מגייסת בחברת השמה, מנהל מגייס או עובד.
 * מקביל ל־Person בשרת (בקוד השם נשאר Person).
 */
export interface Person {
  id: string;
  name: string;
  kind: PersonKind;
  /** חברת ההשמה, למגייסת בחברת השמה. */
  agencyId: string | null;
  /** החברה, לכל שאר הסוגים. */
  companyId: string | null;
  /** התפקיד או הכותרת, למשל "Software Team Lead". */
  title: string | null;
  phone: string | null;
  email: string | null;
  linkedIn: string | null;
  notes: string | null;
  /** מחושב בשרת מיומן הקשר. */
  lastContactAt: IsoDate | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/**
 * מה שהאתר שולח ביצירה ובעדכון. מקביל ל־PersonRequest בשרת.
 * חברה וחברת השמה נשלחות בשם: השרת מקשר לפריט קיים באותו שם, או יוצר חדש.
 */
export interface PersonRequest {
  name: string;
  kind: PersonKind;
  agencyId: string | null;
  agencyName: string | null;
  companyId: string | null;
  companyName: string | null;
  title: string | null;
  phone: string | null;
  email: string | null;
  linkedIn: string | null;
  notes: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
}
