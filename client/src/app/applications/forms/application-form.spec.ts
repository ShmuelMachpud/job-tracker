import { NonNullableFormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { nowTimeOfDay } from '../logic/iso-date';
import { JobDetailsSuggestion } from '../models/job-details-suggestion';
import { job } from '../../people/testing/builders';
import {
  addOtherPerson,
  applySuggestion,
  createApplicationForm,
  fillForm,
  initialStatus,
  missingFields,
  publisherError,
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

describe('people in the request', () => {
  it('sends the main person first, then the others, without blanks or duplicates', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    fillForm(
      form,
      job({
        people: [
          { personId: 'r2', role: 'referrer' },
          { personId: 'r1', role: 'recruiter' },
        ],
      }),
      null,
    );
    addOtherPerson(form, { personId: '', role: 'recruiter' });
    addOtherPerson(form, { personId: 'r1', role: 'hiringManager' });

    expect(toDetailsRequest(form.getRawValue()).people).toEqual([
      { personId: 'r1', role: 'recruiter' },
      { personId: 'r2', role: 'referrer' },
    ]);
  });

  it('fills the publisher of a post as the main person', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    fillForm(
      form,
      job({
        postingKind: 'post',
        people: [
          { personId: 'r2', role: 'recruiter' },
          { personId: 'r1', role: 'publisher' },
        ],
      }),
      null,
    );

    expect(form.controls.mainPersonId.value).toBe('r1');
    expect(form.controls.mainPersonRole.value).toBe('publisher');
    expect(form.controls.otherPeople.getRawValue()).toEqual([
      { personId: 'r2', role: 'recruiter' },
    ]);
  });

  it('sends an empty company as unknown', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.controls.role.setValue('Backend');

    expect(toDetailsRequest(form.getRawValue()).employerName).toBeNull();
  });
});

describe('missingFields by posting kind', () => {
  function formWith(values: Partial<ReturnType<typeof newValue>>) {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.patchValue(values);
    return form.getRawValue();
  }
  function newValue() {
    return createApplicationForm(TestBed.inject(NonNullableFormBuilder)).getRawValue();
  }

  it('requires the link, company, role and apply method for an applied listing', () => {
    const value = formWith({ postingKind: 'listing' });

    expect(missingFields(value, 'applied', true)).toEqual([
      'role',
      'url',
      'employerName',
      'applyMethod',
    ]);
  });

  it('does not require the apply method before applying', () => {
    const value = formWith({
      postingKind: 'listing',
      role: 'Backend',
      url: 'https://x',
      employerName: 'Wix',
    });

    expect(missingFields(value, 'notApplied', true)).toEqual([]);
  });

  it('requires the link, role and the poster for a post, but not the company', () => {
    const value = formWith({ postingKind: 'post', applyMethod: 'email' });

    expect(missingFields(value, 'applied', true)).toEqual(['role', 'url', 'mainPersonId']);
  });

  it('requires only the person and the summary for a new outreach', () => {
    const value = formWith({ postingKind: 'outreach' });

    expect(missingFields(value, 'recruiterOutreach', true)).toEqual([
      'mainPersonId',
      'outreachSummary',
    ]);
    expect(missingFields(value, 'recruiterOutreach', false)).toEqual(['mainPersonId']);
  });

  it('keeps the old rules (role only) without a kind', () => {
    expect(missingFields(newValue(), 'applied', true)).toEqual(['role']);
  });
});

describe('posting details in the request', () => {
  it('sends the main person with the role chosen for it', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.patchValue({ postingKind: 'listing', mainPersonId: 'r1', mainPersonRole: 'recruiter' });

    expect(toDetailsRequest(form.getRawValue()).people).toEqual([
      { personId: 'r1', role: 'recruiter' },
    ]);
  });

  it('keeps the apply link only for an external site, and the address only for messages', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.patchValue({ applyMethod: 'email', applyUrl: 'https://x', appliedTo: 'hr@x.com' });

    const request = toDetailsRequest(form.getRawValue());

    expect(request.applyUrl).toBeNull();
    expect(request.appliedTo).toBe('hr@x.com');
  });

  it('shows an unspecified role as an empty field', () => {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));

    fillForm(form, job({ role: 'לא צוין', postingKind: 'outreach' }), null);

    expect(form.controls.role.value).toBe('');
  });

  it('starts an outreach as person outreach and anything else as applied', () => {
    expect(initialStatus('outreach')).toBe('recruiterOutreach');
    expect(initialStatus('listing')).toBe('applied');
    expect(initialStatus('')).toBe('applied');
  });
});

describe('publisherError', () => {
  function formWith(values: Parameters<ReturnType<typeof createApplicationForm>['patchValue']>[0]) {
    const form = createApplicationForm(TestBed.inject(NonNullableFormBuilder));
    form.patchValue(values);
    return form.getRawValue();
  }

  it('accepts an unknown publisher when nobody has the publisher role', () => {
    expect(publisherError(formWith({ publisher: '' }))).toBeNull();
  });

  it('requires "person" when someone in the job is the publisher, and the other way round', () => {
    const withPublisher = { mainPersonId: 'p1', mainPersonRole: 'publisher' as const };

    expect(publisherError(formWith({ ...withPublisher, publisher: 'employer' }))).not.toBeNull();
    expect(publisherError(formWith({ ...withPublisher, publisher: 'person' }))).toBeNull();
    expect(publisherError(formWith({ publisher: 'person' }))).not.toBeNull();
  });

  it('requires the company or the agency that published it', () => {
    expect(publisherError(formWith({ publisher: 'employer' }))).not.toBeNull();
    expect(publisherError(formWith({ publisher: 'employer', employerName: 'Wix' }))).toBeNull();
    expect(publisherError(formWith({ publisher: 'agency' }))).not.toBeNull();
    expect(publisherError(formWith({ publisher: 'agency', agencyName: 'Nisha' }))).toBeNull();
  });

  it('is sent as null when unknown', () => {
    expect(toDetailsRequest(formWith({ publisher: '' })).publisher).toBeNull();
    expect(toDetailsRequest(formWith({ publisher: 'agency' })).publisher).toBe('agency');
  });
});
