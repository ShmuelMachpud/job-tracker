import { ApplicationContact, IsoDate, IsoTime } from './job-application';
import { ApplyMethod, PostingKind, WorkMode } from './posting';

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
  postingKind: PostingKind | null;
  applyMethod: ApplyMethod | null;
  applyUrl: string | null;
  appliedTo: string | null;
  location: string | null;
  workMode: WorkMode | null;
  description: string | null;
  salary: string | null;
  nextAction: string | null;
  nextActionAt: IsoDate | null;
  notes: string | null;
  contacts: ApplicationContact[];
}
