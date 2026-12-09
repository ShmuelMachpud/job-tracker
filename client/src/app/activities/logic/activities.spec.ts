import { Activity } from '../models/activity';
import { activity } from '../testing/builders';
import {
  activitiesFor,
  ActivityFilter,
  dayLabel,
  EMPTY_ACTIVITY_FILTER,
  filterActivities,
  groupByDay,
  rangeDates,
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
    activity({ id: 'call', type: 'phoneCall', date: '2026-11-01', personId: 'dana' }),
    activity({ id: 'cv', type: 'sentCv', date: '2026-11-10', applicationId: 'j1', personId: null }),
    activity({ id: 'late-call', type: 'phoneCall', date: '2026-11-20', organizationId: 'acme' }),
  ];
  const today = '2026-11-20';
  const organizationsOf = (item: Activity) => [
    item.organizationId,
    item.applicationId === 'j1' ? 'acme' : null,
  ];
  const ids = (filter: Partial<ActivityFilter>) =>
    filterActivities(all, { ...EMPTY_ACTIVITY_FILTER, ...filter }, today, organizationsOf).map(
      (a) => a.id,
    );

  it('keeps everything without a filter', () => {
    expect(ids({})).toEqual(['call', 'cv', 'late-call']);
  });

  it('filters by type', () => {
    expect(ids({ type: 'phoneCall' })).toEqual(['call', 'late-call']);
  });

  it('filters between two custom dates, including both', () => {
    expect(ids({ range: 'custom', from: '2026-11-10', to: '2026-11-20' })).toEqual([
      'cv',
      'late-call',
    ]);
    expect(ids({ range: 'custom', to: '2026-11-01' })).toEqual(['call']);
  });

  it('ignores the custom dates in any other range', () => {
    expect(ids({ range: 'all', from: '2026-11-10' })).toEqual(['call', 'cv', 'late-call']);
  });

  it('filters by person and by job', () => {
    expect(ids({ personId: 'dana' })).toEqual(['call']);
    expect(ids({ applicationId: 'j1' })).toEqual(['cv']);
  });

  it('filters by organization, also through its jobs', () => {
    expect(ids({ organizationId: 'acme' })).toEqual(['cv', 'late-call']);
  });
});

describe('rangeDates', () => {
  // 2026-12-09 הוא יום רביעי
  const today = '2026-12-09';

  it('starts the week on Sunday', () => {
    expect(rangeDates({ range: 'week', from: '', to: '' }, today)).toEqual({
      from: '2026-12-06',
      to: today,
    });
  });

  it('starts the month on the first', () => {
    expect(rangeDates({ range: 'month', from: '', to: '' }, today)).toEqual({
      from: '2026-12-01',
      to: today,
    });
  });
});

describe('groupByDay', () => {
  it('groups activities of the same day, keeping their order', () => {
    const days = groupByDay([
      activity({ id: 'a', date: '2026-12-09' }),
      activity({ id: 'b', date: '2026-12-09' }),
      activity({ id: 'c', date: '2026-12-07' }),
    ]);

    expect(days.map((day) => [day.date, day.activities.map((a) => a.id)])).toEqual([
      ['2026-12-09', ['a', 'b']],
      ['2026-12-07', ['c']],
    ]);
  });
});

describe('dayLabel', () => {
  const today = '2026-12-09';

  it('says today and yesterday, and the day name otherwise', () => {
    expect(dayLabel('2026-12-09', today)).toBe('היום');
    expect(dayLabel('2026-12-08', today)).toBe('אתמול');
    expect(dayLabel('2026-12-06', today)).toBe('יום ראשון, 06/12/2026');
  });
});
