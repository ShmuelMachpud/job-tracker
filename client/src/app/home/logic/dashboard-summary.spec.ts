import { ApplicationMetrics } from '../../applications/logic/application-metrics';
import { summarize } from './dashboard-summary';

const METRICS: ApplicationMetrics = { total: 20, active: 18, interviewed: 1, responseRate: 12 };

describe('summarize', () => {
  it('counts what is waiting today and the submissions this week', () => {
    expect(summarize(METRICS, 4, 2)).toBe('4 דברים לעשות היום · 2 הגשות השבוע');
  });

  it('uses singular words for one', () => {
    expect(summarize(METRICS, 1, 1)).toBe('דבר אחד לעשות היום · הגשה אחת השבוע');
  });

  it('says so when nothing is waiting', () => {
    expect(summarize(METRICS, 0, 0)).toBe('אין משהו שמחכה לך היום · 0 הגשות השבוע');
  });

  it('invites to start when there are no jobs yet', () => {
    expect(summarize({ ...METRICS, total: 0 }, 0, 0)).toBe(
      'עוד לא הוספת משרות. זה זמן טוב להתחיל.',
    );
  });
});
