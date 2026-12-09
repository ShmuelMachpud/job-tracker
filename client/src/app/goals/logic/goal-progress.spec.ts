import { activity } from '../../activities/testing/builders';
import { Goal } from '../models/goal';
import { goalProgress, periodRange, startOfWeek } from './goal-progress';

function goal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'g1',
    activityType: 'sentCv',
    target: 5,
    period: 'weekly',
    position: 0,
    createdAt: '2026-12-01T10:00:00+00:00',
    ...overrides,
  };
}

describe('startOfWeek', () => {
  it('returns the Sunday of the week', () => {
    // 9.12.2026 הוא יום רביעי
    expect(startOfWeek('2026-12-09')).toBe('2026-12-06');
  });

  it('keeps a Sunday as is', () => {
    expect(startOfWeek('2026-12-06')).toBe('2026-12-06');
  });

  it('goes back across a month boundary from Saturday', () => {
    expect(startOfWeek('2026-12-05')).toBe('2026-11-29');
  });
});

describe('periodRange', () => {
  it('is only today for a daily goal', () => {
    expect(periodRange('daily', '2026-12-09')).toEqual({ from: '2026-12-09', to: '2026-12-09' });
  });

  it('is Sunday to Saturday for a weekly goal', () => {
    expect(periodRange('weekly', '2026-12-09')).toEqual({ from: '2026-12-06', to: '2026-12-12' });
  });
});

describe('goalProgress', () => {
  const activities = [
    activity({ id: 'a1', type: 'sentCv', date: '2026-12-05' }), // שבת שעברה
    activity({ id: 'a2', type: 'sentCv', date: '2026-12-06' }),
    activity({ id: 'a3', type: 'sentCv', date: '2026-12-09' }),
    activity({ id: 'a4', type: 'sentMessage', date: '2026-12-09' }),
  ];

  it('counts only the goal type in the current week', () => {
    const [progress] = goalProgress([goal()], activities, '2026-12-09');
    expect(progress.done).toBe(2);
    expect(progress.reached).toBe(false);
  });

  it('counts only today for a daily goal', () => {
    const [progress] = goalProgress(
      [goal({ period: 'daily', target: 1 })],
      activities,
      '2026-12-09',
    );
    expect(progress.done).toBe(1);
    expect(progress.reached).toBe(true);
  });
});
