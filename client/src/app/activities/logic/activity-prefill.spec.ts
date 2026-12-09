import { job, person } from '../../people/testing/builders';
import { prefillParamsFromUrl, splitPeopleByJob } from './activity-prefill';

describe('prefillParamsFromUrl', () => {
  it('fills the person from a person page', () => {
    expect(prefillParamsFromUrl('/people/p1')).toEqual({ personId: 'p1' });
  });

  it('fills the job from a job page', () => {
    expect(prefillParamsFromUrl('/jobs/j1?tab=log')).toEqual({ applicationId: 'j1' });
  });

  it('fills the organization from a company or an agency page', () => {
    expect(prefillParamsFromUrl('/companies/c1')).toEqual({ organizationId: 'c1' });
    expect(prefillParamsFromUrl('/agencies/a1#people')).toEqual({ organizationId: 'a1' });
  });

  it('fills nothing from a list or any other page', () => {
    expect(prefillParamsFromUrl('/people')).toEqual({});
    expect(prefillParamsFromUrl('/')).toEqual({});
    expect(prefillParamsFromUrl('/platforms/x')).toEqual({});
  });
});

describe('splitPeopleByJob', () => {
  const dana = person({ id: 'dana' });
  const yossi = person({ id: 'yossi' });
  const rina = person({ id: 'rina' });

  it('puts the people of the job first, in the order of the job', () => {
    const result = splitPeopleByJob(
      [dana, yossi, rina],
      job({
        people: [
          { personId: 'rina', role: 'recruiter' },
          { personId: 'dana', role: 'publisher' },
        ],
      }),
    );

    expect(result.inJob.map((p) => p.id)).toEqual(['rina', 'dana']);
    expect(result.others.map((p) => p.id)).toEqual(['yossi']);
  });

  it('skips people of the job that are not in the list', () => {
    const result = splitPeopleByJob(
      [dana],
      job({ people: [{ personId: 'gone', role: 'recruiter' }] }),
    );

    expect(result.inJob).toEqual([]);
    expect(result.others).toEqual([dana]);
  });
});
