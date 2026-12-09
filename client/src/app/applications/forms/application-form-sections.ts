import { ApplicationStatus } from '../models/application-status';
import {
  ApplicationForm,
  ApplicationFormValue,
  MissingField,
  requiredFields,
} from './application-form';

/**
 * החלקים המקופלים בטופס המשרה. החלק הבסיסי (פלטפורמה, סוג, קישור, תפקיד, חברה,
 * סטטוס, תאריך ושעה) תמיד פתוח, ולכן הוא לא כאן.
 */
export const FORM_SECTIONS = ['people', 'submission', 'details', 'followUp'] as const;

export type FormSection = (typeof FORM_SECTIONS)[number];

export const FORM_SECTION_LABELS: Record<FormSection, string> = {
  people: 'אנשים וארגונים',
  submission: 'הגשה',
  details: 'פרטי המשרה',
  followUp: 'המשך',
};

/**
 * השדות שבכל חלק. התפקיד של האדם הראשי לא כאן: תמיד יש בו ערך,
 * והוא לא נספר כ"מולא" ולא יכול להיות שגוי.
 */
export const FORM_SECTION_FIELDS: Record<FormSection, readonly MissingField[]> = {
  people: ['mainPersonId', 'otherPeople', 'agencyName', 'publisher', 'outreachSummary'],
  submission: ['applyMethod', 'applyUrl', 'appliedTo'],
  details: ['location', 'workMode', 'salary', 'description'],
  followUp: ['nextAction', 'nextActionAt', 'notes'],
};

/** החלקים שיש בהם שדה חובה, לפי הסוג והסטטוס. הם נפתחים לבד. */
export function sectionsWithRequired(
  value: ApplicationFormValue,
  status: ApplicationStatus,
  isNew: boolean,
): FormSection[] {
  const required = requiredFields(value, status, isNew);
  return FORM_SECTIONS.filter((section) =>
    FORM_SECTION_FIELDS[section].some((field) => required.includes(field)),
  );
}

/** החלקים שיש בהם שדה עם שגיאה. אחרי ניסיון שמירה הם נפתחים, כדי שהשגיאה תיראה. */
export function sectionsWithErrors(form: ApplicationForm): FormSection[] {
  return FORM_SECTIONS.filter((section) =>
    FORM_SECTION_FIELDS[section].some((field) => form.controls[field].invalid),
  );
}

/** כמה שדות מולאו בחלק. מוצג בכותרת של חלק מקופל, כדי שלא ייראה ריק. */
export function filledCount(value: ApplicationFormValue, section: FormSection): number {
  return FORM_SECTION_FIELDS[section].filter((field) => {
    const fieldValue = value[field];
    return Array.isArray(fieldValue)
      ? fieldValue.some((person) => person.personId !== '')
      : String(fieldValue).trim() !== '';
  }).length;
}
