import { ApplicationStatus } from './application-status';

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
  url: string | null;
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
