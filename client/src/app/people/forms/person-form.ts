import { NonNullableFormBuilder, ValidatorFn, Validators } from '@angular/forms';

import { ActivityChannel, ActivityRequest, ActivityType } from '../../activities/models/activity';
import { toIsoTime } from '../../applications/forms/application-form';
import { nowTimeOfDay, todayIsoDate } from '../../applications/logic/iso-date';
import { emptyToNull } from '../../catalogs/logic/catalog-names';
import { Person, PersonAffiliation, PersonRequest } from '../models/person';

/** שדה חובה: ריק או רווחים בלבד אינם נחשבים ערך. */
const notBlank: ValidatorFn = (control) =>
  String(control.value ?? '').trim() === '' ? { required: true } : null;

/** ריק, או כתובת מלאה של http או https. */
const webUrl: ValidatorFn = (control) => {
  const value = String(control.value ?? '').trim();
  return value === '' || /^https?:\/\/\S+$/i.test(value) ? null : { url: true };
};

export function createPersonForm(fb: NonNullableFormBuilder) {
  return fb.group({
    name: ['', notBlank],
    /** '' = לא ידוע. */
    affiliation: ['employee' as PersonAffiliation | ''],
    organizationName: [''],
    title: [''],
    phone: [''],
    email: ['', Validators.email],
    linkedIn: ['', webUrl],
    notes: [''],
    nextAction: [''],
    nextActionAt: [''],
  });
}

export type PersonForm = ReturnType<typeof createPersonForm>;
export type PersonFormValue = ReturnType<PersonForm['getRawValue']>;

/** ממלא את הטופס מאדם קיים, לעריכה. שם הארגון מגיע מרשימת הארגונים. */
export function toFormValue(person: Person, organizationName: string | null): PersonFormValue {
  return {
    name: person.name,
    affiliation: person.affiliation ?? '',
    organizationName: organizationName ?? '',
    title: person.title ?? '',
    phone: person.phone ?? '',
    email: person.email ?? '',
    linkedIn: person.linkedIn ?? '',
    notes: person.notes ?? '',
    nextAction: person.nextAction ?? '',
    nextActionAt: person.nextActionAt ?? '',
  };
}

/** ארגון נשלח רק לעובד בארגון. לעצמאי ולהיכרות אישית אין ארגון. */
export function toPersonRequest(value: PersonFormValue): PersonRequest {
  const isEmployee = value.affiliation === 'employee';
  return {
    name: value.name.trim(),
    affiliation: value.affiliation === '' ? null : value.affiliation,
    organizationId: null,
    organizationName: isEmployee ? emptyToNull(value.organizationName) : null,
    title: emptyToNull(value.title),
    phone: emptyToNull(value.phone),
    email: emptyToNull(value.email),
    linkedIn: emptyToNull(value.linkedIn),
    notes: emptyToNull(value.notes),
    nextAction: emptyToNull(value.nextAction),
    nextActionAt: emptyToNull(value.nextActionAt),
  };
}

/**
 * סוגי הפעולה הראשונה שאפשר לרשום כשמוסיפים אדם. אדם חדש כמעט תמיד מתווסף בגלל אחת מהן.
 * "שלחתי קו״ח" ו"ראיון" נרשמים על משרה, ו"אחר" צריך תקציר, ולכן הם לא כאן.
 */
export const FIRST_ACTIVITY_TYPES = [
  'connectionRequestSent',
  'receivedMessage',
  'sentMessage',
  'connectionAccepted',
  'phoneCall',
] as const satisfies readonly ActivityType[];

export type FirstActivityType = (typeof FIRST_ACTIVITY_TYPES)[number];

/** פעולה ראשונה מול אדם חדש, שנרשמת מיד אחרי שהוא נשמר. רק ביצירה. */
export function createFirstActivityForm(fb: NonNullableFormBuilder) {
  return fb.group({
    enabled: [false],
    type: ['connectionRequestSent' as FirstActivityType],
    // רוב האנשים מתווספים מלינקדאין
    channel: ['linkedIn' as ActivityChannel | ''],
    summary: [''],
  });
}

export type FirstActivityForm = ReturnType<typeof createFirstActivityForm>;
export type FirstActivityValue = ReturnType<FirstActivityForm['getRawValue']>;

/**
 * הפעולה הראשונה מול האדם שנשמר, עכשיו, ומול הארגון שבו הוא עובד (כמו בטופס הפעולה).
 * null אם לא ביקשו לרשום פעולה.
 */
export function toFirstActivityRequest(
  value: FirstActivityValue,
  person: Person,
  now = new Date(),
): ActivityRequest | null {
  if (!value.enabled) {
    return null;
  }
  return {
    type: value.type,
    date: todayIsoDate(now),
    time: toIsoTime(nowTimeOfDay(now)),
    channel: value.channel === '' ? null : value.channel,
    summary: emptyToNull(value.summary),
    personId: person.id,
    applicationId: null,
    organizationId: person.organizationId,
    nextAction: null,
  };
}
