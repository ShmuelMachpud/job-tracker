import { job } from '../../people/testing/builders';
import { getFollowUps, getStaleApplications } from './follow-ups';

const TODAY = '2026-12-09';

describe('getFollowUps', () => {
  it('lists a job waiting 7 to 30 days, and leaves out an older one', () => {
    const result = getFollowUps(
      [
        job({ id: 'j-7', appliedAt: '2026-12-02' }),
        job({ id: 'j-30', appliedAt: '2026-11-09' }),
        job({ id: 'j-31', appliedAt: '2026-11-08' }),
      ],
      TODAY,
    );

    expect(result.map((item) => item.application.id)).toEqual(['j-30', 'j-7']);
  });

  it('keeps an old job that has a next action due', () => {
    const result = getFollowUps(
      [job({ id: 'old', appliedAt: '2026-09-01', nextAction: 'לשלוח מייל', nextActionAt: TODAY })],
      TODAY,
    );

    expect(result.map((item) => item.application.id)).toEqual(['old']);
  });
});

describe('getStaleApplications', () => {
  it('returns jobs waiting over 30 days with no response and no next action, oldest first', () => {
    const result = getStaleApplications(
      [
        job({ id: 'j-31', appliedAt: '2026-11-08' }),
        job({ id: 'j-30', appliedAt: '2026-11-09' }),
        job({ id: 'j-90', appliedAt: '2026-09-10', status: 'cvReceived' }),
        job({ id: 'answered', appliedAt: '2026-09-10', status: 'interview' }),
        job({ id: 'closed', appliedAt: '2026-09-10', status: 'noResponse' }),
        job({ id: 'planned', appliedAt: '2026-09-10', nextActionAt: '2026-12-20' }),
      ],
      TODAY,
    );

    expect(result.map((application) => application.id)).toEqual(['j-90', 'j-31']);
  });
});
