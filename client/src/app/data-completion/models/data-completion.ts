import { JobApplication, JobRole } from '../../applications/models/job-application';
import { PersonAffiliation } from '../../people/models/person';

/** פרט שחסר במשרה. */
export type JobGap = 'employer' | 'platform' | 'url';

export const JOB_GAP_LABELS: Record<JobGap, string> = {
  employer: 'בלי חברה',
  platform: 'בלי פלטפורמה',
  url: 'בלי קישור',
};

/** משרה, ומה חסר בה. */
export interface JobWithGaps {
  job: JobApplication;
  gaps: JobGap[];
}

/** מה חסר בשיוך של אדם: לא ידוע איפה הוא נמצא, או שהוא עובד בארגון לא ידוע. */
export type AffiliationGap = 'unknown' | 'noOrganization';

export const AFFILIATION_GAP_LABELS: Record<AffiliationGap, string> = {
  unknown: 'לא ידוע איפה הוא נמצא',
  noOrganization: 'עובד בארגון, אבל לא ידוע איזה',
};

/** סוג השורה שנשארה בהערות של משרה מההסבות. */
export type LeftoverKind = 'source' | 'contact';

/** שורה בהערות של משרה שנשארה מההסבות, למשל "מקור: חבר מהצבא". */
export interface NoteLeftover {
  job: JobApplication;
  kind: LeftoverKind;
  /** השורה כמו שהיא בהערות, בלי רווחים בקצוות. נשלחת לשרת כדי להסיר אותה. */
  line: string;
  /** מה שאחרי הנקודתיים. */
  value: string;
}

/** למה שני פריטים נראים כפולים. לפי הסדר: מהסיבה החזקה לחלשה. */
export const DUPLICATE_REASONS = [
  'sameLinkedIn',
  'sameEmail',
  'samePhone',
  'sameName',
  'similarName',
] as const;

export type DuplicateReason = (typeof DUPLICATE_REASONS)[number];

export const DUPLICATE_REASON_LABELS: Record<DuplicateReason, string> = {
  sameLinkedIn: 'אותו פרופיל לינקדאין',
  sameEmail: 'אותו מייל',
  samePhone: 'אותו טלפון',
  sameName: 'אותו שם',
  similarName: 'שם דומה',
};

/** שני פריטים שאולי הם אותו אדם או אותו ארגון. */
export interface DuplicatePair<T> {
  /** מזהה קבוע לזוג, בלי תלות בסדר. משמש לסימון "לא כפילות". */
  key: string;
  first: T;
  second: T;
  reason: DuplicateReason;
}

/** צד אחד בזוג כפילויות, כמו שהוא מוצג: שם, פרט מזהה וקישור לעמוד שלו. */
export interface DuplicateSide {
  id: string;
  name: string;
  /** למשל הארגון והתפקיד של אדם, או הסוג של ארגון. */
  detail: string;
  link: string[];
}

/** זוג כפילויות כמו שהוא מוצג במסך. */
export interface DuplicateView {
  key: string;
  reason: DuplicateReason;
  first: DuplicateSide;
  second: DuplicateSide;
}

/** תיקון מהיר של משרה. מקביל ל־JobFixRequest בשרת: רק מה שנשלח משתנה. */
export interface JobFixRequest {
  employerId?: string | null;
  employerName?: string | null;
  platformId?: string | null;
  url?: string | null;
  person?: { personId: string; role: JobRole } | null;
  /** שורה שנשארה בהערות מההסבות, ומוסרת מהן. */
  resolvedNoteLine?: string | null;
}

/** השלמת השיוך של אדם. מקביל ל־PersonFixRequest בשרת. */
export interface PersonFixRequest {
  affiliation: PersonAffiliation;
  organizationId: string | null;
  organizationName: string | null;
}

/** מיזוג: keepId נשאר, ו־removeId נמחק אחרי שהכול עובר אליו. מקביל ל־MergeRequest בשרת. */
export interface MergeRequest {
  keepId: string;
  removeId: string;
}
