import { activity } from '../../activities/testing/builders';
import { countSubmissionsThisWeek } from './weekly-submissions';

describe('countSubmissionsThisWeek', () => {
  it('counts "sent CV" activities from Sunday to today', () => {
    const today = '2026-12-09'; // יום רביעי. השבוע התחיל ב־6.12
    const activities = [
      activity({ id: 'sunday', type: 'sentCv', date: '2026-12-06' }),
      activity({ id: 'today', type: 'sentCv', date: today }),
      activity({ id: 'last-saturday', type: 'sentCv', date: '2026-12-05' }),
      activity({ id: 'message', type: 'sentMessage', date: today }),
    ];

    expect(countSubmissionsThisWeek(activities, today)).toBe(2);
  });
});
