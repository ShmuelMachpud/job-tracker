import { ApplicationMetrics } from '../../applications/logic/application-metrics';

/** ברכה לפי שעת היום. */
export function greetingFor(date: Date): string {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    return 'בוקר טוב';
  }
  if (hour >= 12 && hour < 17) {
    return 'צהריים טובים';
  }
  if (hour >= 17 && hour < 22) {
    return 'ערב טוב';
  }
  return 'לילה טוב';
}

/** למשל "יום רביעי, 19 בנובמבר". */
export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

/**
 * שורת הסיכום שמתחת לברכה: כמה דברים לעשות היום וכמה הגשות השבוע.
 * למשל "4 דברים לעשות היום · 2 הגשות השבוע".
 */
export function summarize(
  metrics: ApplicationMetrics,
  todoCount: number,
  submissionsThisWeek: number,
): string {
  if (metrics.total === 0) {
    return 'עוד לא הוספת משרות. זה זמן טוב להתחיל.';
  }

  const todo =
    todoCount === 0
      ? 'אין משהו שמחכה לך היום'
      : todoCount === 1
        ? 'דבר אחד לעשות היום'
        : `${todoCount} דברים לעשות היום`;
  const submissions =
    submissionsThisWeek === 1 ? 'הגשה אחת השבוע' : `${submissionsThisWeek} הגשות השבוע`;

  return `${todo} · ${submissions}`;
}
