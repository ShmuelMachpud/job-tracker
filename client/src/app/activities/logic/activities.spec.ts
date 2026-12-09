import { activity } from '../testing/builders';
import {
  activitiesFor,
  EMPTY_ACTIVITY_FILTER,
  filterActivities,
  sortActivities,
} from './activities';

describe('sortActivities', () => {
  it('puts the newest date first, and the latest recorded first on the same day', () => {
    const result = sortActivities([
      activity({ id: 'old', date: '2026-11-01' }),
      activity({ id: 'same-day-early', date: '2026-11-10', createdAt: '2026-11-10T08:00:00Z' }),
      activity({ id: 'same-day-late', date: '2026-11-10', createdAt: '2026-11-10T18:00:00Z' }),
    ]);

    expect(result.map((a) => a.id)).toEqual(['same-day-late', 'same-day-early', 'old']);
  });

  it('orders the same day by time, before the order they were recorded in', () => {
    const result = sortActivities([
      activity({ id: 'no-time', time: null, createdAt: '2026-11-10T20:00:00Z' }),
      activity({ id: 'morning', time: '09:00:00', createdAt: '2026-11-10T19:00:00Z' }),
      activity({ id: 'evening', time: '18:30:00', createdAt: '2026-11-10T08:00:00Z' }),
    ]);

    expect(result.map((a) => a.id)).toEqual(['evening', 'morning', 'no-time']);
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

describe('filterActivities', () => {
  const all = [
    activity({ id: 'call', type: 'phoneCall', date: '2026-11-01' }),
    activity({ id: 'cv', type: 'sentCv', date: '2026-11-10' }),
    activity({ id: 'late-call', type: 'phoneCall', date: '2026-11-20' }),
  ];
  const ids = (filter: Partial<typeof EMPTY_ACTIVITY_FILTER>) =>
    filterActivities(all, { ...EMPTY_ACTIVITY_FILTER, ...filter }).map((a) => a.id);

  it('keeps everything without a filter', () => {
    expect(ids({})).toEqual(['call', 'cv', 'late-call']);
  });

  it('filters by type', () => {
    expect(ids({ type: 'phoneCall' })).toEqual(['call', 'late-call']);
  });

  it('filters between two dates, including both', () => {
    expect(ids({ from: '2026-11-10', to: '2026-11-20' })).toEqual(['cv', 'late-call']);
    expect(ids({ to: '2026-11-01' })).toEqual(['call']);
  });
});
