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

/** מה אדם עשה במשרה מסוימת. מקביל ל־JobRole בשרת. */
export const JOB_ROLES = ['publisher', 'recruiter', 'referrer', 'hiringManager'] as const;

export type JobRole = (typeof JOB_ROLES)[number];

export const JOB_ROLE_LABELS: Record<JobRole, string> = {
  publisher: 'מפרסם',
  recruiter: 'מגייס',
  referrer: 'מפנה',
  hiringManager: 'מנהל מגייס',
};

/** אדם שמעורב במשרה, והתפקיד שלו בה. מקביל ל־JobPerson בשרת. */
export interface JobPerson {
  personId: string;
  role: JobRole;
}

/** מי פרסם את המשרה. מקביל ל־JobPublisher בשרת. */
export const JOB_PUBLISHERS = ['employer', 'agency', 'person'] as const;

export type JobPublisher = (typeof JOB_PUBLISHERS)[number];

export const JOB_PUBLISHER_LABELS: Record<JobPublisher, string> = {
  employer: 'החברה',
  agency: 'חברת ההשמה',
  person: 'אדם',
};

export interface JobApplication {
  id: string;
  /** החברה המעסיקה. null = חברה לא ידועה. */
  employerId: string | null;
  /** שם החברה לתצוגה, כפי שהשרת החזיר אותו. */
  employerName: string | null;
  role: string;
  appliedAt: IsoDate;
  /** שעת ההגשה לפי שעון ישראל, אם ידועה. */
  appliedTime: IsoTime | null;
  /** איפה מצאתי את המשרה. */
  platformId: string | null;
  /** חברת ההשמה שדרכה המשרה מתנהלת, אם יש. */
  agencyId: string | null;
  /** מי פרסם את המשרה. null = לא ידוע. */
  publisher: JobPublisher | null;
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
  /** האנשים שמעורבים במשרה, כל אחד עם התפקיד שלו בה. */
  people: JobPerson[];
  salary: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  notes: string | null;
  status: ApplicationStatus;
  history: StatusChange[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}
