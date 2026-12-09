import { NonNullableFormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { addOtherPerson, createApplicationForm } from './application-form';
import { filledCount, sectionsWithErrors, sectionsWithRequired } from './application-form-sections';

function newForm() {
  return createApplicationForm(TestBed.inject(NonNullableFormBuilder));
}

describe('sectionsWithRequired', () => {
  it('opens nothing without a kind (only the role is required, and it is always open)', () => {
    expect(sectionsWithRequired(newForm().getRawValue(), 'applied', true)).toEqual([]);
  });

  it('opens the submission for an applied listing', () => {
    const form = newForm();
    form.patchValue({ postingKind: 'listing' });

    expect(sectionsWithRequired(form.getRawValue(), 'applied', true)).toEqual(['submission']);
    expect(sectionsWithRequired(form.getRawValue(), 'notApplied', true)).toEqual([]);
  });

  it('opens the people for a post and for an outreach', () => {
    const form = newForm();
    form.patchValue({ postingKind: 'post' });
    expect(sectionsWithRequired(form.getRawValue(), 'applied', true)).toEqual([
      'people',
      'submission',
    ]);

    form.patchValue({ postingKind: 'outreach' });
    expect(sectionsWithRequired(form.getRawValue(), 'recruiterOutreach', true)).toEqual(['people']);
  });
});

describe('sectionsWithErrors', () => {
  it('finds the sections that have an invalid field', () => {
    const form = newForm();
    form.controls.applyMethod.setErrors({ required: true });
    form.controls.notes.setErrors({ required: true });

    expect(sectionsWithErrors(form)).toEqual(['submission', 'followUp']);
  });
});

describe('filledCount', () => {
  it('counts filled fields, and other people only when a person was chosen', () => {
    const form = newForm();
    form.patchValue({ agencyName: 'Nisha', publisher: 'agency' });
    addOtherPerson(form);

    expect(filledCount(form.getRawValue(), 'people')).toBe(2);

    form.controls.otherPeople.at(0).patchValue({ personId: 'p1' });
    expect(filledCount(form.getRawValue(), 'people')).toBe(3);
  });

  it('counts nothing in an empty section', () => {
    expect(filledCount(newForm().getRawValue(), 'details')).toBe(0);
  });
});
