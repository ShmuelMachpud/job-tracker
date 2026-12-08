import { job, person } from '../testing/builders';
import { getPersonFollowUps, SILENCE_DAYS_THRESHOLD } from './person-follow-ups';
import { countJobsByPerson } from './person-summary';

const TODAY = '2026-11-23';

function followUps(
  people = [person()],
  jobs = [job({ contacts: [{ personId: 'r1', isChannel: true }] })],
) {
  return getPersonFollowUps(people, countJobsByPerson(jobs), TODAY);
}

describe('getPersonFollowUps', () => {
  it('includes a person whose next action is due today', () => {
    const result = followUps([person({ nextAction: 'להתקשר', nextActionAt: TODAY })]);

    expect(result).toEqual([
      expect.objectContaining({
        reason: { kind: 'nextActionDue', action: 'להתקשר', daysLate: 0 },
      }),
    ]);
  });

  it('skips a person whose next action is in the future, even after a long silence', () => {
    const result = followUps([person({ nextActionAt: '2026-11-30', lastContactAt: '2026-09-01' })]);

    expect(result).toEqual([]);
  });

  it(`includes a person with active jobs and no contact for ${SILENCE_DAYS_THRESHOLD} days`, () => {
    const result = followUps([person({ lastContactAt: '2026-11-09' })]);

    expect(result.map((f) => f.reason)).toEqual([{ kind: 'silent', days: 14 }]);
  });

  it('skips a person contacted recently', () => {
    expect(followUps([person({ lastContactAt: '2026-11-10' })])).toEqual([]);
  });

  it('skips a silent person when all their jobs are closed', () => {
    const result = followUps(
      [person({ lastContactAt: '2026-09-01' })],
      [job({ contacts: [{ personId: 'r1', isChannel: true }], status: 'rejected' })],
    );

    expect(result).toEqual([]);
  });

  it('counts silence from when the person was added if there is no contact yet', () => {
    const fresh = person({ createdAt: '2026-11-20T08:00:00+00:00' });
    const old = person({ id: 'r2', createdAt: '2026-11-01T08:00:00+00:00' });
    const jobs = [
      job({ contacts: [{ personId: 'r1', isChannel: true }] }),
      job({ id: 'j2', contacts: [{ personId: 'r2', isChannel: true }] }),
    ];

    const result = followUps([fresh, old], jobs);

    expect(result.map((f) => f.person.id)).toEqual(['r2']);
  });

  it('puts the most urgent person first', () => {
    const late = person({ id: 'late', nextActionAt: '2026-11-13' });
    const today = person({ id: 'today', nextActionAt: TODAY });

    const result = followUps([today, late], []);

    expect(result.map((f) => f.person.id)).toEqual(['late', 'today']);
  });
});
