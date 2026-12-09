import { job } from '../../people/testing/builders';
import { DEFAULT_JOB_SORT, JobSortContext, sortApplications, sortJobs } from './sort-applications';

describe('sortApplications', () => {
  it('puts the newest date first, and the latest time first within a day', () => {
    const sorted = sortApplications([
      job({ id: 'older-day', appliedAt: '2026-11-20', appliedTime: '23:00:00' }),
      job({ id: 'morning', appliedAt: '2026-11-23', appliedTime: '09:30:00' }),
      job({ id: 'evening', appliedAt: '2026-11-23', appliedTime: '18:15:00' }),
    ]);

    expect(sorted.map((a) => a.id)).toEqual(['evening', 'morning', 'older-day']);
  });

  it('puts jobs without a time after timed ones on the same day, newest added first', () => {
    const sorted = sortApplications([
      job({ id: 'no-time-old', appliedAt: '2026-11-23', createdAt: '2026-11-23T08:00:00+00:00' }),
      job({ id: 'timed', appliedAt: '2026-11-23', appliedTime: '07:00:00' }),
      job({ id: 'no-time-new', appliedAt: '2026-11-23', createdAt: '2026-11-23T12:00:00+00:00' }),
    ]);

    expect(sorted.map((a) => a.id)).toEqual(['timed', 'no-time-new', 'no-time-old']);
  });
});

describe('sortJobs', () => {
  const context: JobSortContext = {
    waitingDays: (application) => ({ fresh: 1, stale: 20, middle: 5 })[application.id] ?? null,
    sourceName: (application) => ({ fresh: 'רונית', stale: 'אבי' })[application.id] ?? null,
  };
  const jobs = [job({ id: 'stale' }), job({ id: 'fresh' }), job({ id: 'middle' })];

  it('puts the most recent activity first by default', () => {
    const sorted = sortJobs(jobs, DEFAULT_JOB_SORT, context);

    expect(sorted.map((a) => a.id)).toEqual(['fresh', 'middle', 'stale']);
  });

  it('sorts by the status order, and puts jobs without a source last', () => {
    expect(
      sortJobs(
        [job({ id: 'offer', status: 'offer' }), job({ id: 'applied', status: 'applied' })],
        { column: 'status', direction: 'asc' },
        context,
      ).map((a) => a.id),
    ).toEqual(['applied', 'offer']);

    expect(
      sortJobs(jobs, { column: 'source', direction: 'desc' }, context).map((a) => a.id),
    ).toEqual(['fresh', 'stale', 'middle']);
  });
});
