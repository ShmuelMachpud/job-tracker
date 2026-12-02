import { FormArray, FormControl, NonNullableFormBuilder, ValidatorFn } from '@angular/forms';

import { emptyToNull } from '../../catalogs/logic/catalog-names';
import { nowTimeOfDay, todayIsoDate } from '../logic/iso-date';
import { ApplicationDetailsRequest } from '../models/application-details-request';
import { ApplicationContact, JobApplication } from '../models/job-application';
import { JobDetailsSuggestion } from '../models/job-details-suggestion';

/** שדה חובה: ריק או רווחים בלבד אינם נחשבים ערך. */
const notBlank: ValidatorFn = (control) =>
  String(control.value ?? '').trim() === '' ? { required: true } : null;

export function createApplicationForm(fb: NonNullableFormBuilder) {
  return fb.group({
    // ריק = חברה לא ידועה. שם שלא קיים ברשימה נוסף אליה בשמירה
    companyName: [''],
    role: ['', notBlank],
    appliedAt: [todayIsoDate()],
    // בדרך כלל מוסיפים משרה מיד אחרי השליחה, ולכן ברירת המחדל היא עכשיו. בעריכה הטופס מתמלא מהמשרה
    appliedTime: [nowTimeOfDay()],
    url: [''],
    platformId: [''],
    agencyName: [''],
    /** איש הקשר שדרכו הגעתי למשרה. */
    channelContactId: [''],
    /** אנשי קשר נוספים במשרה. */
    otherContactIds: fb.array<FormControl<string>>([]),
    salary: [''],
    nextAction: [''],
    nextActionAt: [''],
    notes: [''],
  });
}

export type ApplicationForm = ReturnType<typeof createApplicationForm>;
export type ApplicationFormValue = ReturnType<ApplicationForm['getRawValue']>;

/** מוסיף שדה לאיש קשר נוסף. */
export function addOtherContact(form: ApplicationForm, recruiterId = ''): void {
  (form.controls.otherContactIds as FormArray<FormControl<string>>).push(
    new FormControl(recruiterId, { nonNullable: true }),
  );
}

/**
 * ממלא את הטופס ממשרה קיימת, לעריכה. שדה ריק (null) הופך לטקסט ריק.
 * שם חברת ההשמה מגיע מהרשימה, כי המשרה שומרת רק את המזהה.
 */
export function fillForm(
  form: ApplicationForm,
  application: JobApplication,
  agencyName: string | null,
): void {
  const channel = application.contacts.find((contact) => contact.isChannel);
  const others = application.contacts.filter((contact) => !contact.isChannel);

  form.controls.otherContactIds.clear();
  for (const contact of others) {
    addOtherContact(form, contact.recruiterId);
  }

  form.patchValue({
    companyName: application.companyName ?? '',
    role: application.role,
    appliedAt: application.appliedAt,
    // שדה שעה בדפדפן עובד עם "09:30", בלי שניות
    appliedTime: application.appliedTime?.slice(0, 5) ?? '',
    url: application.url ?? '',
    platformId: application.platformId ?? '',
    agencyName: agencyName ?? '',
    channelContactId: channel?.recruiterId ?? '',
    salary: application.salary ?? '',
    nextAction: application.nextAction ?? '',
    nextActionAt: application.nextActionAt ?? '',
    notes: application.notes ?? '',
  });
}

/** השדות שהצעה מקישור יכולה למלא, עם השם שלהם להודעה למשתמש. */
const SUGGESTION_FIELDS = [
  ['company', 'companyName', 'חברה'],
  ['role', 'role', 'תפקיד'],
  ['salary', 'salary', 'שכר'],
  ['notes', 'notes', 'הערות'],
  ['url', 'url', 'קישור'],
] as const;

/**
 * ממלא בטופס רק שדות ריקים, כדי לא לדרוס מה שהמשתמש כבר הקליד.
 * המקור שהשרת מצא (למשל "LinkedIn") ממלא את הפלטפורמה, אם יש פלטפורמה בשם הזה.
 * מחזיר את שמות השדות שמולאו.
 */
export function applySuggestion(
  form: ApplicationForm,
  suggestion: JobDetailsSuggestion,
  platformIdByName: (name: string) => string | null = () => null,
): string[] {
  const filled: string[] = [];

  for (const [source, field, label] of SUGGESTION_FIELDS) {
    const control = form.controls[field];
    const value = suggestion[source];
    if (value && control.value.trim() === '') {
      control.setValue(value);
      filled.push(label);
    }
  }

  const platformId = suggestion.source ? platformIdByName(suggestion.source) : null;
  if (platformId && form.controls.platformId.value === '') {
    form.controls.platformId.setValue(platformId);
    filled.push('פלטפורמה');
  }

  return filled;
}

export function toDetailsRequest(value: ApplicationFormValue): ApplicationDetailsRequest {
  return {
    companyId: null,
    companyName: emptyToNull(value.companyName),
    role: value.role.trim(),
    appliedAt: emptyToNull(value.appliedAt),
    appliedTime: toIsoTime(value.appliedTime),
    platformId: emptyToNull(value.platformId),
    agencyId: null,
    agencyName: emptyToNull(value.agencyName),
    url: emptyToNull(value.url),
    salary: emptyToNull(value.salary),
    nextAction: emptyToNull(value.nextAction),
    nextActionAt: emptyToNull(value.nextActionAt),
    notes: emptyToNull(value.notes),
    contacts: toContacts(value.channelContactId, value.otherContactIds),
  };
}

/** הערוץ ראשון, ואחריו השאר. שדות ריקים וכפולים לא נשלחים. */
function toContacts(channelId: string, otherIds: readonly string[]): ApplicationContact[] {
  const contacts: ApplicationContact[] = [];
  const seen = new Set<string>();

  if (channelId !== '') {
    contacts.push({ recruiterId: channelId, isChannel: true });
    seen.add(channelId);
  }
  for (const id of otherIds) {
    if (id !== '' && !seen.has(id)) {
      contacts.push({ recruiterId: id, isChannel: false });
      seen.add(id);
    }
  }
  return contacts;
}

/** "09:30" מהדפדפן הופך ל־"09:30:00", הפורמט שהשרת מצפה לו. */
export function toIsoTime(value: string): string | null {
  const time = value.trim();
  if (time === '') {
    return null;
  }
  return time.length === 5 ? `${time}:00` : time;
}
