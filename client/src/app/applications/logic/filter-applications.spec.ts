import { job } from '../../people/testing/builders';
import { EMPTY_FILTER } from '../models/application-filter';
import { filterApplications, isFilterActive } from './filter-applications';

describe('filterApplications', () => {
  it('keeps only jobs from the chosen platform', () => {
    const jobs = [
      job({ id: 'linkedin', platformId: 'p1' }),
      job({ id: 'other', platformId: 'p2' }),
    ];

    const visible = filterApplications(jobs, { ...EMPTY_FILTER, platformId: 'p1' });

    expect(visible.map((a) => a.id)).toEqual(['linkedin']);
  });

  it('matches an organization as the employer or as the agency', () => {
    const jobs = [
      job({ id: 'employer', employerId: 'o1', agencyId: null }),
      job({ id: 'agency', employerId: 'o2', agencyId: 'o1' }),
      job({ id: 'neither', employerId: 'o2', agencyId: null }),
    ];

    const visible = filterApplications(jobs, { ...EMPTY_FILTER, organizationId: 'o1' });

    expect(visible.map((a) => a.id)).toEqual(['employer', 'agency']);
  });

  it('counts the new fields as an active filter', () => {
    expect(isFilterActive(EMPTY_FILTER)).toBe(false);
    expect(isFilterActive({ ...EMPTY_FILTER, platformId: 'p1' })).toBe(true);
    expect(isFilterActive({ ...EMPTY_FILTER, organizationId: 'o1' })).toBe(true);
  });
});
