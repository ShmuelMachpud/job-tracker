import { IsoDate, IsoDateTime } from '../models/job-application';

/** התאריך של היום לפי השעון המקומי, בפורמט "2026-11-19". */
export function todayIsoDate(now = new Date()): IsoDate {
  return localIsoDate(now);
}

/** היום שבו קרה רגע מסוים, לפי השעון המקומי. למשל שינוי סטטוס שנשמר עם שעה. */
export function isoDateOf(dateTime: IsoDateTime): IsoDate {
  return localIsoDate(new Date(dateTime));
}

function localIsoDate(date: Date): IsoDate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** השעה עכשיו לפי השעון המקומי, בפורמט של שדה שעה בדפדפן: "09:30". */
export function nowTimeOfDay(now = new Date()): string {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** כמה ימים עברו מ־from עד to. שלילי אם to לפני from. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

/** התאריך days ימים אחרי date (שלילי = לפני). */
export function addDays(date: IsoDate, days: number): IsoDate {
  const result = new Date(toUtcMs(date) + days * MS_PER_DAY);
  return result.toISOString().slice(0, 10);
}

function toUtcMs(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}
