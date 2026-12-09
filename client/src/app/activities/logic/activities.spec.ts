import { activity } from '../testing/builders';
import { activitiesFor, sortActivities } from './activities';

describe('sortActivities', () => {
  it('puts the newest date first, and the latest recorded first on the same day', () => {
    const result = sortActivities([
      activity({ id: 'old', date: '2026-11-01' }),
      activity({ id: 'same-day-early', date: '2026-11-10', createdAt: '2026-11-10T08:00:00Z' }),
      activity({ id: 'same-day-late', date: '2026-11-10', createdAt: '2026-11-10T18:00:00Z' }),
    ]);

    expect(result.map((a) => a.id)).toEqual(['same-day-late', 'same-day-early', 'old']);
  });
});

describe('activitiesFor', () => {
  const all = [
    activity({ id: 'a', personId: 'r1', applicationId: 'j1' }),
    activity({ id: 'b', personId: 'r1', applicationId: null }),
    activity({ id: 'c', personId: 'r2', applicationId: 'j1' }),
  ];

  it('filters by person', () => {
    expect(activitiesFor(all, { personId: 'r1' }).map((a) => a.id)).toEqual(['a', 'b']);
  });

  it('filters by job', () => {
    expect(activitiesFor(all, { applicationId: 'j1' }).map((a) => a.id)).toEqual(['a', 'c']);
  });
});
