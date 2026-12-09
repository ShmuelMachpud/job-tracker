import { job, person } from '../testing/builders';
import { Person } from '../models/person';
import {
  countJobsByPerson,
  DEFAULT_PERSON_SORT,
  EMPTY_PERSON_FILTER,
  filterPeople,
  PersonFilterContext,
  PersonPlacement,
  sortPeople,
  jobCountFor,
  matchPeople,
  personLabel,
  personSubtitle,
} from './person-summary';

/** שם הארגון של כל איש קשר בבדיקה, לפי המזהה שלו. */
function orgs(names: Record<string, string>) {
  return (r: Person) => names[r.id] ?? null;
}

describe('countJobsByPerson', () => {
  it('counts every linked job, channel or not, and only the open ones as active', () => {
    const counts = countJobsByPerson([
      job({ id: 'a', status: 'interview', people: [{ personId: 'r1', role: 'recruiter' }] }),
      job({
        id: 'b',
        status: 'rejected',
        people: [
          { personId: 'r2', role: 'recruiter' },
          { personId: 'r1', role: 'referrer' },
        ],
      }),
      job({ id: 'c', status: 'noResponse', people: [{ personId: 'r2', role: 'recruiter' }] }),
      job({ id: 'd', people: [] }),
    ]);

    expect(jobCountFor(counts, 'r1')).toEqual({ total: 2, active: 1 });
    expect(jobCountFor(counts, 'r2')).toEqual({ total: 2, active: 0 });
    expect(jobCountFor(counts, 'nobody')).toEqual({ total: 0, active: 0 });
  });
});

describe('filterPeople', () => {
  const people = [
    person({ id: 'a', name: 'Dana', title: 'Talent Acquisition' }),
    person({ id: 'b', name: 'Yossi', affiliation: 'freelance', email: 'yossi@wix.com' }),
  ];
  const context: PersonFilterContext = {
    orgOf: orgs({ a: 'Nisha' }),
    organizationTypeOf: (r) => (r.id === 'a' ? 'agency' : null),
    connectionOf: (r) => (r.id === 'b' ? 'none' : null),
  };

  it('searches name, organization, title and email, ignoring case', () => {
    const ids = (query: string) =>
      filterPeople(people, { ...EMPTY_PERSON_FILTER, query }, context).map((r) => r.id);

    expect(ids('nisha')).toEqual(['a']);
    expect(ids('talent')).toEqual(['a']);
    expect(ids('WIX')).toEqual(['b']);
    expect(ids('  ')).toEqual(['a', 'b']);
  });

  it('filters by where the person is, using the type of their organization', () => {
    const ids = (placement: PersonPlacement) =>
      filterPeople(people, { ...EMPTY_PERSON_FILTER, placement }, context).map((r) => r.id);

    expect(ids('freelance')).toEqual(['b']);
    expect(ids('agency')).toEqual(['a']);
    expect(ids('employer')).toEqual([]);
  });

  it('filters people who are not connected on LinkedIn, leaving out those without LinkedIn', () => {
    const result = filterPeople(people, { ...EMPTY_PERSON_FILTER, connection: 'none' }, context);

    expect(result.map((r) => r.id)).toEqual(['b']);
  });
});

describe('sortPeople', () => {
  const people = [
    person({ id: 'old', name: 'אבי', lastContactAt: '2026-11-01' }),
    person({ id: 'never', name: 'בתיה', lastContactAt: null }),
    person({ id: 'recent', name: 'גלית', lastContactAt: '2026-11-20' }),
  ];
  const context = { jobCounts: new Map(), connectionOf: () => null };

  it('puts the most recent contact first by default, and people never contacted last', () => {
    const sorted = sortPeople(people, DEFAULT_PERSON_SORT, context);

    expect(sorted.map((r) => r.id)).toEqual(['recent', 'old', 'never']);
  });

  it('sorts by name', () => {
    const sorted = sortPeople(people, { column: 'person', direction: 'desc' }, context);

    expect(sorted.map((r) => r.id)).toEqual(['recent', 'never', 'old']);
  });
});

describe('matchPeople', () => {
  it('matches by name or organization and returns everyone for empty text', () => {
    const people = [person({ id: 'a', name: 'Dana' }), person({ id: 'b', name: 'Nir' })];
    const orgOf = orgs({ a: 'Nisha' });

    expect(matchPeople(people, 'nis', orgOf).map((r) => r.id)).toEqual(['a']);
    expect(matchPeople(people, 'ni', orgOf).map((r) => r.id)).toEqual(['a', 'b']);
    expect(matchPeople(people, '', orgOf)).toHaveLength(2);
  });
});

describe('personLabel', () => {
  it('adds the organization in brackets when there is one', () => {
    expect(personLabel(person({ name: 'Dana' }), 'Nisha')).toBe('Dana (Nisha)');
    expect(personLabel(person({ name: 'Dana' }), null)).toBe('Dana');
  });

  it('does not repeat the organization when it is the name itself', () => {
    expect(personLabel(person({ name: 'connections' }), 'Connections ')).toBe('connections');
  });
});

describe('personSubtitle', () => {
  it('shows the title, and the organization only when it differs from the name', () => {
    expect(personSubtitle(person({ title: 'מגייסת' }), 'Nisha')).toBe('מגייסת · Nisha');
    expect(personSubtitle(person({ name: 'Dialog', title: 'מגייסת' }), 'Dialog')).toBe('מגייסת');
    expect(personSubtitle(person({ title: 'Team Lead' }), 'Group Net')).toBe(
      'Team Lead · Group Net',
    );
    expect(personSubtitle(person(), null)).toBe('');
  });

  it('says freelance or personal acquaintance for someone outside an organization', () => {
    expect(personSubtitle(person({ affiliation: 'freelance', title: 'Headhunter' }), null)).toBe(
      'Headhunter · עצמאי',
    );
    expect(personSubtitle(person({ affiliation: 'personal' }), null)).toBe('היכרות אישית');
  });
});
