import { job, person } from '../../people/testing/builders';
import { Organization } from '../../catalogs/models/catalog';
import { MAX_RESULTS_PER_GROUP, searchAll } from './search-results';

function organization(overrides: Partial<Organization>): Organization {
  return {
    id: 'o1',
    name: 'Wix',
    type: 'employer',
    website: null,
    careersUrl: null,
    linkedIn: null,
    industry: null,
    phone: null,
    email: null,
    notes: null,
    createdAt: '2026-11-01T10:00:00+00:00',
    updatedAt: '2026-11-01T10:00:00+00:00',
    ...overrides,
  };
}

describe('searchAll', () => {
  const data = {
    people: [person({ id: 'p1', name: 'Dana Levi' }), person({ id: 'p2', name: 'Or Cohen' })],
    organizations: [
      organization({ id: 'o1', name: 'Wix' }),
      organization({ id: 'o2', name: 'Nisha', type: 'agency' }),
    ],
    jobs: [job({ id: 'j1', employerName: 'Wix', role: 'Backend' })],
  };

  it('returns nothing for an empty query', () => {
    expect(searchAll('  ', data)).toEqual([]);
  });

  it('finds people, organizations and jobs by name, ignoring case', () => {
    const groups = searchAll('wix', data);

    expect(groups.map((group) => group.title)).toEqual(['ארגונים', 'משרות']);
    expect(groups[0].results[0].link).toEqual(['/companies', 'o1']);
    expect(groups[1].results[0].link).toEqual(['/jobs', 'j1']);
  });

  it('links an agency to the agencies page, and finds a job by its role', () => {
    expect(searchAll('nisha', data)[0].results[0].link).toEqual(['/agencies', 'o2']);
    expect(searchAll('backend', data)[0].title).toBe('משרות');
  });

  it('keeps each group short', () => {
    const many = Array.from({ length: 8 }, (_, i) => person({ id: `p${i}`, name: `Dana ${i}` }));
    const groups = searchAll('dana', { ...data, people: many });

    expect(groups[0].results.length).toBe(MAX_RESULTS_PER_GROUP);
  });
});
