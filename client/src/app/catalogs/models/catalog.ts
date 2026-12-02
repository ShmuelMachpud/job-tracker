import { IsoDateTime } from '../../applications/models/job-application';

/** פריט ברשימה מנוהלת: לכל אחד מזהה ושם ייחודי. */
export interface CatalogItem {
  id: string;
  name: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/** חברה מגייסת. מקביל ל־Company בשרת. */
export interface Company extends CatalogItem {
  website: string | null;
  careersUrl: string | null;
  linkedIn: string | null;
  industry: string | null;
  notes: string | null;
}

export type CompanyRequest = Omit<Company, 'id' | 'createdAt' | 'updatedAt'>;

/** חברת השמה. מקביל ל־Agency בשרת. */
export interface Agency extends CatalogItem {
  website: string | null;
  linkedIn: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export type AgencyRequest = Omit<Agency, 'id' | 'createdAt' | 'updatedAt'>;

export const PLATFORM_TEMPLATES = [
  'linkedIn',
  'jobBoard',
  'messageGroup',
  'aiAgent',
  'companySite',
] as const;

export type PlatformTemplate = (typeof PLATFORM_TEMPLATES)[number];

export const PLATFORM_TEMPLATE_LABELS: Record<PlatformTemplate, string> = {
  linkedIn: 'לינקדאין',
  jobBoard: 'לוח משרות',
  messageGroup: 'קבוצת הודעות',
  aiAgent: 'סוכן AI',
  companySite: 'אתר חברה',
};

/** איפה מצאתי את המשרה. מקביל ל־Platform בשרת. */
export interface Platform extends CatalogItem {
  template: PlatformTemplate;
  website: string | null;
  notes: string | null;
  /** פלטפורמה לא פעילה לא מוצגת בבחירה, אבל המשרות שלה נשמרות. */
  isActive: boolean;
}

export type PlatformRequest = Omit<Platform, 'id' | 'createdAt' | 'updatedAt'>;
