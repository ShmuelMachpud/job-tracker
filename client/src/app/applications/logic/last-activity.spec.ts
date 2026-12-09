import { activity } from '../../activities/testing/builders';
import { job } from '../../people/testing/builders';
import { lastActivityByJob, waitingDaysByJob, waitingLabel } from './last-activity';

describe('lastActivityByJob', () => {
  it('uses the apply date when nothing else happened', () => {
    const latest = lastActivityByJob([job({ id: 'j1', appliedAt: '2026-11-05' })], []);

    expect(latest.get('j1')).toBe('2026-11-05');
  });

  it('takes the latest of the apply date, a status change and an activity on the job', () => {
    const latest = lastActivityByJob(
      [
        job({
          id: 'j1',
          appliedAt: '2026-11-05',
          history: [{ status: 'screening', at: '2026-11-12T10:00:00+02:00' }],
        }),
      ],
      [
        activity({ applicationId: 'j1', date: '2026-11-09' }),
        activity({ applicationId: 'j1', date: '2026-11-15' }),
        activity({ applicationId: 'other', date: '2026-11-30' }),
      ],
    );

    expect(latest.get('j1')).toBe('2026-11-15');
  });

  it('ignores activities that are older than the apply date', () => {
    const latest = lastActivityByJob(
      [job({ id: 'j1', appliedAt: '2026-11-05' })],
      [activity({ applicationId: 'j1', date: '2026-11-01' })],
    );

    expect(latest.get('j1')).toBe('2026-11-05');
  });
});

describe('waitingDaysByJob', () => {
  it('counts the days from the last activity until today', () => {
    const days = waitingDaysByJob(new Map([['j1', '2026-11-05']]), '2026-11-12');

    expect(days.get('j1')).toBe(7);
  });

  it('shows a short label for today and for one day', () => {
    expect(waitingLabel(0)).toBe('היום');
    expect(waitingLabel(1)).toBe('יום אחד');
    expect(waitingLabel(9)).toBe('9 ימים');
  });
});
