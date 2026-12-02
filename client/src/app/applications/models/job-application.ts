import { ApplicationStatus } from './application-status';
import { ApplyMethod, PostingKind, WorkMode } from './posting';

/** תאריך בלי שעה, למשל "2026-11-19". מקביל ל־DateOnly בשרת. */
export type IsoDate = string;

/** שעה בלי תאריך, למשל "09:30:00". מקביל ל־TimeOnly בשרת. */
export type IsoTime = string;

/** תאריך ושעה, למשל "2026-11-19T14:32:10+02:00". מקביל ל־DateTimeOffset בשרת. */
export type IsoDateTime = string;

export interface StatusChange {
  status: ApplicationStatus;
  at: IsoDateTime;
}

/** איש קשר במשרה. לכל היותר אחד מסומן כערוץ: מי שדרכו הגעתי למשרה. */
export interface ApplicationContact {
  recruiterId: string;
  isChannel: boolean;
}

export interface JobApplication {
  id: string;
  /** null = חברה לא ידועה. */
  companyId: string | null;
  /** שם החברה לתצוגה, כפי שהשרת החזיר אותו. */
  companyName: string | null;
  role: string;
  appliedAt: IsoDate;
  /** שעת ההגשה לפי שעון ישראל, אם ידועה. */
  appliedTime: IsoTime | null;
  /** איפה מצאתי את המשרה. */
  platformId: string | null;
  /** חברת ההשמה שדרכה המשרה מתנהלת, אם יש. */
  agencyId: string | null;
  /** הקישור שבו מצאתי את המשרה: המודעה, הפוסט, או קישור שהמגייסת שלחה. */
  url: string | null;
  postingKind: PostingKind | null;
  applyMethod: ApplyMethod | null;
  /** דף ההגשה, כשהגשתי באתר חיצוני. */
  applyUrl: string | null;
  /** לאן שלחתי, כשהגשתי בהודעה, בוואטסאפ או במייל. */
  appliedTo: string | null;
  location: string | null;
  workMode: WorkMode | null;
  /** הטקסט המלא של המודעה, הפוסט או הפנייה. */
  description: string | null;
  contacts: ApplicationContact[];
  salary: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  notes: string | null;
  status: ApplicationStatus;
  history: StatusChange[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}
