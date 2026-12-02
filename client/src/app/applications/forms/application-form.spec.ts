import { FormControl, NonNullableFormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { nowTimeOfDay } from '../logic/iso-date';
import { JobDetailsSuggestion } from '../models/job-details-suggestion';
import { job } from '../../recruiters/testing/builders';
import {
  applySuggestion,
  createApplicationForm,
  fillForm,
  toDetailsRequest,
  toIsoTime,
} from './application-form';

describe('applied time', () => {
  it('sends the browser time with seconds, and nothing when empty', () => {
    expect(toIsoTime('09:30')).toBe('09:30:00');
    expect(toIsoTime('09:30:15')).toBe('09:30:15');
    expect(toIsoTime(' ')).toBeNull();
  });

  it('fills the form time without seconds', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    fillForm(form, job({ appliedTime: '09:30:00' }), null);
    expect(form.controls.appliedTime.value).toBe('09:30');
    fillForm(form, job({ appliedTime: null }), null);
    expect(form.controls.appliedTime.value).toBe('');
  });

  it('formats the current time for the time field', () => {
    expect(nowTimeOfDay(new Date(2026, 10, 23, 9, 5))).toBe('09:05');
    expect(nowTimeOfDay(new Date(2026, 10, 23, 17, 42))).toBe('17:42');
  });
});

describe('applySuggestion', () => {
  const suggestion: JobDetailsSuggestion = {
    company: 'קבוצת Aman',
    role: 'מפתח /ת תוכנה',
    source: 'AllJobs',
    salary: null,
    notes: 'מיקום: ירושלים\nסוג משרה: משרה מלאה',
    url: 'https://www.alljobs.co.il/Search/UploadSingle.aspx?JobID=8908812',
  };

  function newForm() {
    return createApplicationForm(TestBed.inject(NonNullableFormBuilder));
  }

  it('fills the notes from the posting details', () => {
    const form = newForm();

    const filled = applySuggestion(form, suggestion);

    expect(form.controls.notes.value).toBe('מיקום: ירושלים\nסוג משרה: משרה מלאה');
    expect(filled).toContain('הערות');
  });

  it('keeps notes the user already wrote', () => {
    const form = newForm();
    form.controls.notes.setValue('ההערה שלי');

    applySuggestion(form, suggestion);

    expect(form.controls.notes.value).toBe('ההערה שלי');
  });
});

describe('platform from a suggestion', () => {
  const suggestion: JobDetailsSuggestion = {
    company: 'Wix',
    role: 'Backend',
    source: 'LinkedIn',
    salary: null,
    notes: null,
    url: 'https://www.linkedin.com/jobs/view/1',
  };

  it('picks the platform with the same name as the source', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));

    const filled = applySuggestion(form, suggestion, (name) => (name === 'LinkedIn' ? 'p1' : null));

    expect(form.controls.platformId.value).toBe('p1');
    expect(filled).toContain('פלטפורמה');
  });

  it('leaves the platform empty when no platform has that name', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));

    applySuggestion(form, suggestion, () => null);

    expect(form.controls.platformId.value).toBe('');
  });
});

describe('contacts in the request', () => {
  it('sends the channel first, then the others, without blanks or duplicates', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    fillForm(
      form,
      job({
        contacts: [
          { recruiterId: 'r2', isChannel: false },
          { recruiterId: 'r1', isChannel: true },
        ],
      }),
      null,
    );
    form.controls.otherContactIds.push(new FormControl('', { nonNullable: true }));
    form.controls.otherContactIds.push(new FormControl('r1', { nonNullable: true }));

    expect(toDetailsRequest(form.getRawValue()).contacts).toEqual([
      { recruiterId: 'r1', isChannel: true },
      { recruiterId: 'r2', isChannel: false },
    ]);
  });

  it('sends an empty company as unknown', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.controls.role.setValue('Backend');

    expect(toDetailsRequest(form.getRawValue()).companyName).toBeNull();
  });
});
