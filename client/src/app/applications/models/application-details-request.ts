import { ApplicationContact, IsoDate, IsoTime } from './job-application';

/**
 * מה שהאתר שולח ביצירה ובעדכון. מקביל ל־ApplicationDetailsRequest בשרת.
 * חברה וחברת השמה נשלחות בשם: השרת מקשר לפריט קיים באותו שם, או יוצר חדש.
 */
export interface ApplicationDetailsRequest {
  companyId: string | null;
  companyName: string | null;
  role: string;
  appliedAt: IsoDate | null;
  appliedTime: IsoTime | null;
  platformId: string | null;
  agencyId: string | null;
  agencyName: string | null;
  url: string | null;
  salary: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  notes: string | null;
  contacts: ApplicationContact[];
}
