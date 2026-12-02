import { IsoDate, IsoDateTime } from '../../applications/models/job-application';

export const RECRUITER_KINDS = ['internal', 'agency', 'hiringManager', 'referrer'] as const;

export type RecruiterKind = (typeof RECRUITER_KINDS)[number];

export const RECRUITER_KIND_LABELS: Record<RecruiterKind, string> = {
  internal: 'מגייסת בחברה',
  agency: 'מגייסת בחברת השמה',
  hiringManager: 'מנהל מגייס',
  referrer: 'עובד',
};

/**
 * איש קשר: מגייסת בחברה, מגייסת בחברת השמה, מנהל מגייס או עובד.
 * מקביל ל־Recruiter בשרת (בקוד השם נשאר Recruiter).
 */
export interface Recruiter {
  id: string;
  name: string;
  kind: RecruiterKind;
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
 * מה שהאתר שולח ביצירה ובעדכון. מקביל ל־RecruiterRequest בשרת.
 * חברה וחברת השמה נשלחות בשם: השרת מקשר לפריט קיים באותו שם, או יוצר חדש.
 */
export interface RecruiterRequest {
  name: string;
  kind: RecruiterKind;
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
