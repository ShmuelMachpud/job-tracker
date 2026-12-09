import { FormArray, FormControl, FormGroup, NonNullableFormBuilder } from '@angular/forms';

import { emptyToNull } from '../../catalogs/logic/catalog-names';
import { nowTimeOfDay, todayIsoDate } from '../logic/iso-date';
import { ApplicationDetailsRequest } from '../models/application-details-request';
import { ApplicationStatus } from '../models/application-status';
import { JobApplication, JobPerson, JobPublisher, JobRole } from '../models/job-application';
import { ApplyMethod, isMessageMethod, PostingKind, WorkMode } from '../models/posting';
import { isBeforeApplying } from '../logic/status-groups';
import { NOT_SPECIFIED } from '../logic/job-labels';
import { JobDetailsSuggestion } from '../models/job-details-suggestion';

export function createApplicationForm(fb: NonNullableFormBuilder) {
  return fb.group({
    /** מודעה, פוסט או פנייה. ריק בפלטפורמה שאין לה סוגים. */
    postingKind: ['' as PostingKind | ''],
    // ריק = חברה לא ידועה. שם שלא קיים ברשימה נוסף אליה בשמירה
    employerName: [''],
    // חובה בכל סוג חוץ מפנייה. הבדיקה לפי הסוג נעשית ב־missingFields
    role: [''],
    appliedAt: [todayIsoDate()],
    // בדרך כלל מוסיפים משרה מיד אחרי השליחה, ולכן ברירת המחדל היא עכשיו. בעריכה הטופס מתמלא מהמשרה
    appliedTime: [nowTimeOfDay()],
    url: [''],
    platformId: [''],
    applyMethod: ['' as ApplyMethod | ''],
    applyUrl: [''],
    appliedTo: [''],
    location: [''],
    workMode: ['' as WorkMode | ''],
    description: [''],
    /** בפנייה חדשה: סיכום ההודעה של המגייסת, שנרשם כפעולה "קיבלתי הודעה" מולה. */
    outreachSummary: [''],
    agencyName: [''],
    /** מי פרסם. "אדם" הולך יחד עם אדם בתפקיד "מפרסם" (ראו publisherError). ריק = לא ידוע. */
    publisher: ['' as JobPublisher | ''],
    /** האדם הראשי במשרה: מפרסם הפוסט, או המגייסת מהמודעה או מהפנייה. */
    mainPersonId: [''],
    /** התפקיד של האדם הראשי. נקבע לפי הסוג, ואפשר לשנות. */
    mainPersonRole: ['recruiter' as JobRole],
    /** אנשים נוספים במשרה, כל אחד עם התפקיד שלו. */
    otherPeople: fb.array<OtherPersonGroup>([]),
    salary: [''],
    nextAction: [''],
    nextActionAt: [''],
    notes: [''],
  });
}

/** שורה של אדם נוסף במשרה: מי, ובאיזה תפקיד. */
export type OtherPersonGroup = FormGroup<{
  personId: FormControl<string>;
  role: FormControl<JobRole>;
}>;

export type ApplicationForm = ReturnType<typeof createApplicationForm>;
export type ApplicationFormValue = ReturnType<ApplicationForm['getRawValue']>;

/** התפקיד של האדם הראשי לפי סוג המשרה: בפוסט הוא המפרסם, ובכל השאר המגייס. */
export function mainRoleFor(kind: PostingKind | ''): JobRole {
  return kind === 'post' ? 'publisher' : 'recruiter';
}

/** מוסיף שורה לאדם נוסף במשרה. */
export function addOtherPerson(
  form: ApplicationForm,
  person: JobPerson = { personId: '', role: 'recruiter' },
): void {
  (form.controls.otherPeople as FormArray<OtherPersonGroup>).push(
    new FormGroup({
      personId: new FormControl(person.personId, { nonNullable: true }),
      role: new FormControl(person.role, { nonNullable: true }),
    }),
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
  const mainRole = mainRoleFor(application.postingKind ?? '');
  const main =
    application.people.find((person) => person.role === mainRole) ?? application.people[0];
  const others = application.people.filter((person) => person !== main);

  form.controls.otherPeople.clear();
  for (const person of others) {
    addOtherPerson(form, person);
  }

  form.patchValue({
    postingKind: application.postingKind ?? '',
    employerName: application.employerName ?? '',
    // "לא צוין" נשמר כשהתפקיד לא ידוע. בטופס הוא שדה ריק
    role: application.role.trim() === NOT_SPECIFIED ? '' : application.role,
    appliedAt: application.appliedAt,
    // שדה שעה בדפדפן עובד עם "09:30", בלי שניות
    appliedTime: application.appliedTime?.slice(0, 5) ?? '',
    url: application.url ?? '',
    platformId: application.platformId ?? '',
    applyMethod: application.applyMethod ?? '',
    applyUrl: application.applyUrl ?? '',
    appliedTo: application.appliedTo ?? '',
    location: application.location ?? '',
    workMode: application.workMode ?? '',
    description: application.description ?? '',
    agencyName: agencyName ?? '',
    publisher: application.publisher ?? '',
    mainPersonId: main?.personId ?? '',
    mainPersonRole: main?.role ?? mainRole,
    salary: application.salary ?? '',
    nextAction: application.nextAction ?? '',
    nextActionAt: application.nextActionAt ?? '',
    notes: application.notes ?? '',
  });
}

/** השדות שהצעה מקישור יכולה למלא, עם השם שלהם להודעה למשתמש. */
const SUGGESTION_FIELDS = [
  ['company', 'employerName', 'חברה'],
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
  const kind = value.postingKind === '' ? null : value.postingKind;
  const applyMethod = value.applyMethod === '' ? null : value.applyMethod;
  return {
    employerId: null,
    employerName: emptyToNull(value.employerName),
    role: value.role.trim(),
    appliedAt: emptyToNull(value.appliedAt),
    appliedTime: toIsoTime(value.appliedTime),
    platformId: emptyToNull(value.platformId),
    agencyId: null,
    agencyName: emptyToNull(value.agencyName),
    publisher: value.publisher === '' ? null : value.publisher,
    url: emptyToNull(value.url),
    postingKind: kind,
    applyMethod,
    applyUrl: applyMethod === 'externalSite' ? emptyToNull(value.applyUrl) : null,
    appliedTo: isMessageMethod(applyMethod) ? emptyToNull(value.appliedTo) : null,
    location: emptyToNull(value.location),
    workMode: value.workMode === '' ? null : value.workMode,
    description: emptyToNull(value.description),
    salary: emptyToNull(value.salary),
    nextAction: emptyToNull(value.nextAction),
    nextActionAt: emptyToNull(value.nextActionAt),
    notes: emptyToNull(value.notes),
    people: toPeople(
      { personId: value.mainPersonId, role: value.mainPersonRole },
      value.otherPeople,
    ),
  };
}

/** האדם הראשי ראשון, ואחריו השאר. שורות ריקות ואנשים כפולים לא נשלחים. */
function toPeople(main: JobPerson, others: readonly JobPerson[]): JobPerson[] {
  const people: JobPerson[] = [];
  const seen = new Set<string>();

  for (const person of [main, ...others]) {
    if (person.personId !== '' && !seen.has(person.personId)) {
      people.push({ personId: person.personId, role: person.role });
      seen.add(person.personId);
    }
  }
  return people;
}

/** "09:30" מהדפדפן הופך ל־"09:30:00", הפורמט שהשרת מצפה לו. */
export function toIsoTime(value: string): string | null {
  const time = value.trim();
  if (time === '') {
    return null;
  }
  return time.length === 5 ? `${time}:00` : time;
}

/** שדה חובה שחסר, לפי הסוג והסטטוס, עם ההודעה שמוצגת בו. */
export type MissingField = keyof ApplicationFormValue;

/**
 * השדות שחובה למלא לפי סוג המשרה (ראו docs/spec-sources-recruiters.md). אותם חוקים כמו בשרת:
 * מודעה: קישור, חברה, תפקיד. פוסט: קישור, תפקיד ומפרסם. פנייה: המגייסת, וסיכום בפנייה חדשה.
 * דרך הגשה חובה כשהמשרה כבר הוגשה (לא בפנייה, שבה ממלאים אותה כשבאמת שולחים קורות חיים).
 * מחזיר את כל שדות החובה, גם אלה שכבר מולאו (כדי לדעת איזה חלק בטופס לפתוח).
 */
export function requiredFields(
  value: ApplicationFormValue,
  status: ApplicationStatus,
  isNew: boolean,
): MissingField[] {
  const kind = value.postingKind;
  const required: MissingField[] = [];

  if (kind !== 'outreach') required.push('role');

  if (kind === 'listing') {
    required.push('url', 'employerName');
  } else if (kind === 'post') {
    required.push('url', 'mainPersonId');
  } else if (kind === 'outreach') {
    required.push('mainPersonId');
    if (isNew) required.push('outreachSummary');
  }

  if (kind !== '' && kind !== 'outreach' && !isBeforeApplying(status)) {
    required.push('applyMethod');
  }

  return required;
}

/** שדות החובה שעוד ריקים, ו"מי פרסם" כשהוא לא מתאים לשאר הטופס. */
export function missingFields(
  value: ApplicationFormValue,
  status: ApplicationStatus,
  isNew: boolean,
): MissingField[] {
  const blank = (field: MissingField) => String(value[field] ?? '').trim() === '';
  const missing = requiredFields(value, status, isNew).filter(blank);

  if (publisherError(value) !== null) {
    missing.push('publisher');
  }

  return missing;
}

/**
 * המפרסם צריך להתאים לשאר הטופס, כמו בשרת: "אדם" אם ורק אם יש אדם בתפקיד "מפרסם",
 * והחברה או חברת ההשמה רק כשהן מולאו. מחזיר את ההודעה, או null כשהכול תקין.
 */
export function publisherError(value: ApplicationFormValue): string | null {
  const hasPublisherPerson = [
    { personId: value.mainPersonId, role: value.mainPersonRole },
    ...value.otherPeople,
  ].some((person) => person.personId !== '' && person.role === 'publisher');

  if (hasPublisherPerson && value.publisher !== 'person') {
    return 'יש במשרה אדם בתפקיד מפרסם, ולכן המפרסם הוא אדם';
  }
  if (value.publisher === 'person' && !hasPublisherPerson) {
    return 'בחר מי מהאנשים במשרה פרסם אותה, בתפקיד מפרסם';
  }
  if (value.publisher === 'employer' && value.employerName.trim() === '') {
    return 'המפרסם הוא החברה, אבל לא נבחרה חברה';
  }
  if (value.publisher === 'agency' && value.agencyName.trim() === '') {
    return 'המפרסם הוא חברת ההשמה, אבל לא נבחרה חברת השמה';
  }
  return null;
}

/** הסטטוס שבו משרה חדשה מתחילה, לפי הסוג. */
export function initialStatus(kind: PostingKind | ''): ApplicationStatus {
  return kind === 'outreach' ? 'recruiterOutreach' : 'applied';
}
