import { job } from '../../people/testing/builders';
import { CatalogRow } from '../models/catalog-row';
import {
  countEmployersByAgency,
  dateLabel,
  responseRate,
  sortRows,
  statsByPlatform,
} from './catalog-summary';

function row(id: string, name: string, jobs: number | null): CatalogRow {
  return { id, name, subtitle: null, values: {}, sortValues: { jobs } };
}

describe('countEmployersByAgency', () => {
  it('counts each employer once per agency', () => {
    const counts = countEmployersByAgency([
      job({ id: 'a', agencyId: 'agency', employerId: 'x' }),
      job({ id: 'b', agencyId: 'agency', employerId: 'x' }),
      job({ id: 'c', agencyId: 'agency', employerId: 'y' }),
      job({ id: 'd', agencyId: 'agency', employerId: null }),
    ]);

    expect(counts.get('agency')).toBe(2);
  });
});

describe('sortRows', () => {
  const rows = [row('b', 'בתיה', 1), row('a', 'אבי', null), row('c', 'גלית', 5)];

  it('sorts by a column value, with empty values last', () => {
    const sorted = sortRows(rows, { column: 'jobs', direction: 'desc' });

    expect(sorted.map((r) => r.id)).toEqual(['c', 'b', 'a']);
  });

  it('sorts by name', () => {
    const sorted = sortRows(rows, { column: 'name', direction: 'asc' });

    expect(sorted.map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('dateLabel', () => {
  it('shows day, month and year', () => {
    expect(dateLabel('2026-11-19')).toBe('19/11/2026');
    expect(dateLabel(undefined)).toBeNull();
  });
});

describe('statsByPlatform', () => {
  it('counts found, submitted, responses and interviews, and the response rate', () => {
    const stats = statsByPlatform([
      job({ id: 'a', platformId: 'p1', status: 'notApplied' }),
      job({ id: 'b', platformId: 'p1', status: 'applied' }),
      job({ id: 'c', platformId: 'p1', status: 'interview' }),
      job({ id: 'd', platformId: null, status: 'interview' }),
    ]).get('p1')!;

    expect(stats).toEqual({ found: 3, submitted: 2, responses: 1, interviews: 1 });
    expect(responseRate(stats)).toBe(50);
  });

  it('has no response rate before submitting anything', () => {
    expect(responseRate({ found: 2, submitted: 0, responses: 0, interviews: 0 })).toBeNull();
  });
});
