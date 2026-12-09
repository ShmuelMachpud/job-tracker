import { job, person } from '../testing/builders';
import { Person } from '../models/person';
import {
  countJobsByPerson,
  EMPTY_PERSON_FILTER,
  filterPeople,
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
  const orgOf = orgs({ a: 'Nisha' });

  it('searches name, organization, title and email, ignoring case', () => {
    const ids = (query: string) =>
      filterPeople(people, { ...EMPTY_PERSON_FILTER, query }, orgOf).map((r) => r.id);

    expect(ids('nisha')).toEqual(['a']);
    expect(ids('talent')).toEqual(['a']);
    expect(ids('WIX')).toEqual(['b']);
    expect(ids('  ')).toEqual(['a', 'b']);
  });

  it('filters by affiliation', () => {
    const result = filterPeople(people, { query: '', affiliation: 'freelance' }, orgOf);

    expect(result.map((r) => r.id)).toEqual(['b']);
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
