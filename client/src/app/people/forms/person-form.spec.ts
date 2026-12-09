import { NonNullableFormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { person } from '../testing/builders';
import { createFirstActivityForm, toFirstActivityRequest } from './person-form';

describe('toFirstActivityRequest', () => {
  const now = new Date(2026, 11, 9, 14, 5);

  function formValue(values: Partial<ReturnType<typeof newValue>>) {
    const form = createFirstActivityForm(TestBed.inject(NonNullableFormBuilder));
    form.patchValue(values);
    return form.getRawValue();
  }
  function newValue() {
    return createFirstActivityForm(TestBed.inject(NonNullableFormBuilder)).getRawValue();
  }

  it('sends nothing when no first activity was asked for', () => {
    expect(toFirstActivityRequest(newValue(), person(), now)).toBeNull();
  });

  it('records the activity now, with the person and the organization they work in', () => {
    const request = toFirstActivityRequest(
      formValue({ enabled: true, summary: ' שלחתי בקשה עם הודעה ' }),
      person({ id: 'p1', organizationId: 'org1' }),
      now,
    );

    expect(request).toEqual({
      type: 'connectionRequestSent',
      date: '2026-12-09',
      time: '14:05:00',
      channel: 'linkedIn',
      summary: 'שלחתי בקשה עם הודעה',
      personId: 'p1',
      applicationId: null,
      organizationId: 'org1',
      nextAction: null,
    });
  });

  it('sends an unspecified channel and an empty summary as null', () => {
    const request = toFirstActivityRequest(
      formValue({ enabled: true, type: 'phoneCall', channel: '' }),
      person(),
      now,
    );

    expect(request?.channel).toBeNull();
    expect(request?.summary).toBeNull();
  });
});
