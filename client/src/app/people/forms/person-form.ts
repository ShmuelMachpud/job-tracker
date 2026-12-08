import { NonNullableFormBuilder, ValidatorFn, Validators } from '@angular/forms';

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
