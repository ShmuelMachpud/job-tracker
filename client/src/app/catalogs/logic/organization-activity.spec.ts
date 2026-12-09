import { activity } from '../../activities/testing/builders';
import { job, person } from '../../people/testing/builders';
import { lastActivityByOrganization } from './organization-activity';

describe('lastActivityByOrganization', () => {
  it('takes the latest of its jobs, activities with it, and activities with its people', () => {
    const latest = lastActivityByOrganization(
      [job({ id: 'j1', employerId: 'company', agencyId: 'agency' })],
      new Map([['j1', '2026-11-05']]),
      [
        activity({ personId: 'dana', organizationId: null, date: '2026-11-10' }),
        activity({ personId: null, organizationId: 'company', date: '2026-11-08' }),
      ],
      [person({ id: 'dana', organizationId: 'agency' })],
    );

    expect(latest.get('company')).toBe('2026-11-08');
    expect(latest.get('agency')).toBe('2026-11-10');
  });

  it('leaves out an organization with nothing linked to it', () => {
    const latest = lastActivityByOrganization([], new Map(), [], []);

    expect(latest.has('company')).toBe(false);
  });
});
