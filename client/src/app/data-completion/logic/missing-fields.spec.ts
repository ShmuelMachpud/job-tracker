import { job, person } from '../../people/testing/builders';
import { findJobsWithGaps, findPeopleWithoutAffiliation, jobGaps } from './missing-fields';

describe('jobGaps', () => {
  it('lists every missing field', () => {
    expect(jobGaps(job({ employerId: null, platformId: null, url: '  ' }))).toEqual([
      'employer',
      'platform',
      'url',
    ]);
  });

  it('is empty when nothing is missing', () => {
    expect(jobGaps(job({ platformId: 'p1', url: 'https://x' }))).toEqual([]);
  });
});

describe('findJobsWithGaps', () => {
  it('keeps only jobs with something missing', () => {
    const result = findJobsWithGaps([
      job({ id: 'full', platformId: 'p1', url: 'https://x' }),
      job({ id: 'no-url', platformId: 'p1' }),
    ]);

    expect(result.map(({ job }) => job.id)).toEqual(['no-url']);
  });
});

describe('findPeopleWithoutAffiliation', () => {
  it('finds unknown affiliation and employees without an organization', () => {
    const result = findPeopleWithoutAffiliation([
      person({ id: 'unknown', affiliation: null }),
      person({ id: 'no-org', affiliation: 'employee', organizationId: null }),
      person({ id: 'ok', affiliation: 'employee', organizationId: 'o1' }),
      person({ id: 'freelance', affiliation: 'freelance' }),
    ]);

    expect(result.map(({ person, gap }) => [person.id, gap])).toEqual([
      ['unknown', 'unknown'],
      ['no-org', 'noOrganization'],
    ]);
  });
});
