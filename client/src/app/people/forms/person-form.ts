import { NonNullableFormBuilder, ValidatorFn, Validators } from '@angular/forms';

import { emptyToNull } from '../../catalogs/logic/catalog-names';
import { Person, PersonKind, PersonRequest } from '../models/person';

/** שדה חובה: ריק או רווחים בלבד אינם נחשבים ערך. */
const notBlank: ValidatorFn = (control) =>
  String(control.value ?? '').trim() === '' ? { required: true } : null;

/** ריק, או כתובת מלאה של http או https. */
const webUrl: ValidatorFn = (control) => {
  const value = String(control.value ?? '').trim();
  return value === '' || /^https?:\/\/\S+$/i.test(value) ? null : { url: true };
};

/** חברת השמה חובה רק למגייסת בחברת השמה. */
const agencyRequiredForAgencyKind: ValidatorFn = (group) => {
  const kind = group.get('kind')?.value as PersonKind;
  const agency = String(group.get('agencyName')?.value ?? '').trim();
  if (kind === 'agency' && agency === '') {
    group.get('agencyName')?.setErrors({ required: true });
  } else if (group.get('agencyName')?.hasError('required')) {
    group.get('agencyName')?.setErrors(null);
  }
  return null;
};

export function createPersonForm(fb: NonNullableFormBuilder) {
  return fb.group(
    {
      name: ['', notBlank],
      kind: ['internal' as PersonKind],
      agencyName: [''],
      companyName: [''],
      title: [''],
      phone: [''],
      email: ['', Validators.email],
      linkedIn: ['', webUrl],
      notes: [''],
      nextAction: [''],
      nextActionAt: [''],
    },
    { validators: agencyRequiredForAgencyKind },
  );
}

export type PersonForm = ReturnType<typeof createPersonForm>;
export type PersonFormValue = ReturnType<PersonForm['getRawValue']>;

/** ממלא את הטופס מאיש קשר קיים, לעריכה. שמות החברה וחברת ההשמה מגיעים מהרשימות. */
export function toFormValue(
  person: Person,
  companyName: string | null,
  agencyName: string | null,
): PersonFormValue {
  return {
    name: person.name,
    kind: person.kind,
    agencyName: agencyName ?? '',
    companyName: companyName ?? '',
    title: person.title ?? '',
    phone: person.phone ?? '',
    email: person.email ?? '',
    linkedIn: person.linkedIn ?? '',
    notes: person.notes ?? '',
    nextAction: person.nextAction ?? '',
    nextActionAt: person.nextActionAt ?? '',
  };
}

/** מגייסת בחברת השמה נשלחת עם חברת השמה בלבד, וכל השאר עם חברה בלבד. */
export function toPersonRequest(value: PersonFormValue): PersonRequest {
  const isAgency = value.kind === 'agency';
  return {
    name: value.name.trim(),
    kind: value.kind,
    agencyId: null,
    agencyName: isAgency ? emptyToNull(value.agencyName) : null,
    companyId: null,
    companyName: isAgency ? null : emptyToNull(value.companyName),
    title: emptyToNull(value.title),
    phone: emptyToNull(value.phone),
    email: emptyToNull(value.email),
    linkedIn: emptyToNull(value.linkedIn),
    notes: emptyToNull(value.notes),
    nextAction: emptyToNull(value.nextAction),
    nextActionAt: emptyToNull(value.nextActionAt),
  };
}
