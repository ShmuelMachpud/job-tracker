import { job, recruiter } from '../testing/builders';
import { Recruiter } from '../models/recruiter';
import {
  countJobsByRecruiter,
  EMPTY_RECRUITER_FILTER,
  filterRecruiters,
  jobCountFor,
  matchRecruiters,
  recruiterLabel,
  recruiterSubtitle,
} from './recruiter-summary';

/** שם הארגון של כל איש קשר בבדיקה, לפי המזהה שלו. */
function orgs(names: Record<string, string>) {
  return (r: Recruiter) => names[r.id] ?? null;
}

describe('countJobsByRecruiter', () => {
  it('counts every linked job, channel or not, and only the open ones as active', () => {
    const counts = countJobsByRecruiter([
      job({ id: 'a', status: 'interview', contacts: [{ recruiterId: 'r1', isChannel: true }] }),
      job({
        id: 'b',
        status: 'rejected',
        contacts: [
          { recruiterId: 'r2', isChannel: true },
          { recruiterId: 'r1', isChannel: false },
        ],
      }),
      job({ id: 'c', status: 'noResponse', contacts: [{ recruiterId: 'r2', isChannel: true }] }),
      job({ id: 'd', contacts: [] }),
    ]);

    expect(jobCountFor(counts, 'r1')).toEqual({ total: 2, active: 1 });
    expect(jobCountFor(counts, 'r2')).toEqual({ total: 2, active: 0 });
    expect(jobCountFor(counts, 'nobody')).toEqual({ total: 0, active: 0 });
  });
});

describe('filterRecruiters', () => {
  const recruiters = [
    recruiter({ id: 'a', name: 'Dana', kind: 'agency', title: 'Talent Acquisition' }),
    recruiter({ id: 'b', name: 'Yossi', kind: 'internal', email: 'yossi@wix.com' }),
  ];
  const orgOf = orgs({ a: 'Nisha' });

  it('searches name, organization, title and email, ignoring case', () => {
    const ids = (query: string) =>
      filterRecruiters(recruiters, { ...EMPTY_RECRUITER_FILTER, query }, orgOf).map((r) => r.id);

    expect(ids('nisha')).toEqual(['a']);
    expect(ids('talent')).toEqual(['a']);
    expect(ids('WIX')).toEqual(['b']);
    expect(ids('  ')).toEqual(['a', 'b']);
  });

  it('filters by kind', () => {
    const result = filterRecruiters(recruiters, { query: '', kind: 'internal' }, orgOf);

    expect(result.map((r) => r.id)).toEqual(['b']);
  });
});

describe('matchRecruiters', () => {
  it('matches by name or organization and returns everyone for empty text', () => {
    const recruiters = [recruiter({ id: 'a', name: 'Dana' }), recruiter({ id: 'b', name: 'Nir' })];
    const orgOf = orgs({ a: 'Nisha' });

    expect(matchRecruiters(recruiters, 'nis', orgOf).map((r) => r.id)).toEqual(['a']);
    expect(matchRecruiters(recruiters, 'ni', orgOf).map((r) => r.id)).toEqual(['a', 'b']);
    expect(matchRecruiters(recruiters, '', orgOf)).toHaveLength(2);
  });
});

describe('recruiterLabel', () => {
  it('adds the organization in brackets when there is one', () => {
    expect(recruiterLabel(recruiter({ name: 'Dana' }), 'Nisha')).toBe('Dana (Nisha)');
    expect(recruiterLabel(recruiter({ name: 'Dana' }), null)).toBe('Dana');
  });

  it('does not repeat the organization when it is the name itself', () => {
    expect(recruiterLabel(recruiter({ name: 'connections' }), 'Connections ')).toBe('connections');
  });
});

describe('recruiterSubtitle', () => {
  it('shows the kind, the title, and the organization only when it differs from the name', () => {
    expect(recruiterSubtitle(recruiter({ kind: 'agency' }), 'Nisha')).toBe(
      'מגייסת בחברת השמה · Nisha',
    );
    expect(recruiterSubtitle(recruiter({ name: 'Dialog', kind: 'agency' }), 'Dialog')).toBe(
      'מגייסת בחברת השמה',
    );
    expect(
      recruiterSubtitle(recruiter({ kind: 'hiringManager', title: 'Team Lead' }), 'Group Net'),
    ).toBe('מנהל מגייס · Team Lead · Group Net');
    expect(recruiterSubtitle(recruiter({ kind: 'referrer' }), null)).toBe('עובד');
  });
});
