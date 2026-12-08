import { IsoDateTime } from '../../applications/models/job-application';

/** פריט ברשימה מנוהלת: לכל אחד מזהה ושם ייחודי. */
export interface CatalogItem {
  id: string;
  name: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export const ORGANIZATION_TYPES = ['employer', 'agency'] as const;

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export const ORGANIZATION_TYPE_LABELS: Record<OrganizationType, string> = {
  employer: 'חברה מעסיקה',
  agency: 'חברת השמה',
};

/**
 * ארגון: חברה מעסיקה או חברת השמה. מקביל ל־Organization בשרת.
 * רשימה אחת לשני הסוגים; שדות שרלוונטיים לסוג אחד בלבד (למשל עמוד קריירה) אופציונליים.
 */
export interface Organization extends CatalogItem {
  type: OrganizationType;
  website: string | null;
  careersUrl: string | null;
  linkedIn: string | null;
  industry: string | null;
  /** טלפון כללי של הארגון. */
  phone: string | null;
  /** מייל כללי של הארגון. */
  email: string | null;
  notes: string | null;
}

export type OrganizationRequest = Omit<Organization, 'id' | 'createdAt' | 'updatedAt'>;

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
