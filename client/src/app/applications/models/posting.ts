/** סוג משרה בפלטפורמה בתבנית לינקדאין. מקביל ל־PostingKind בשרת. */
export const POSTING_KINDS = ['listing', 'post', 'outreach'] as const;
export type PostingKind = (typeof POSTING_KINDS)[number];

export const POSTING_KIND_LABELS: Record<PostingKind, string> = {
  listing: 'מודעה',
  post: 'פוסט',
  outreach: 'פנייה',
};

export const POSTING_KIND_HINTS: Record<PostingKind, string> = {
  listing: 'מודעת משרה מעמוד המשרות',
  post: 'פוסט בפיד: של מגייסת, מנהל, עובד או חברת השמה',
  outreach: 'מגייסת פנתה אליך בהודעה',
};

/** איך הגשתי. מקביל ל־ApplyMethod בשרת. */
export const APPLY_METHODS = [
  'easyApply',
  'externalSite',
  'linkedInMessage',
  'whatsApp',
  'email',
  'other',
] as const;
export type ApplyMethod = (typeof APPLY_METHODS)[number];

export const APPLY_METHOD_LABELS: Record<ApplyMethod, string> = {
  easyApply: 'Easy Apply',
  externalSite: 'אתר חיצוני',
  linkedInMessage: 'הודעה בלינקדאין',
  whatsApp: 'וואטסאפ',
  email: 'מייל',
  other: 'אחר',
};

/** דרכי ההגשה האפשריות לכל סוג. בלי סוג (פלטפורמה אחרת): כולן. */
export function applyMethodsFor(kind: PostingKind | null): readonly ApplyMethod[] {
  if (kind === 'listing') {
    return ['easyApply', 'externalSite'];
  }
  if (kind === 'post' || kind === 'outreach') {
    return APPLY_METHODS.filter((method) => method !== 'easyApply');
  }
  return APPLY_METHODS;
}

/** הגשה בהודעה, בוואטסאפ או במייל: שומרים גם לאן נשלחו קורות החיים. */
export function isMessageMethod(method: ApplyMethod | null): boolean {
  return method === 'linkedInMessage' || method === 'whatsApp' || method === 'email';
}

/** מה כותבים בשדה "לאן שלחתי", לפי דרך ההגשה. */
export const APPLIED_TO_LABELS: Partial<Record<ApplyMethod, string>> = {
  linkedInMessage: 'למי שלחתי',
  whatsApp: 'מספר הטלפון',
  email: 'כתובת המייל',
};

export const WORK_MODES = ['office', 'hybrid', 'remote'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  office: 'מהמשרד',
  hybrid: 'היברידי',
  remote: 'מהבית',
};
