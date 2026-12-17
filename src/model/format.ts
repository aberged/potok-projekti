// Days are `YYYY-MM-DD` strings: Potok keeps no dates of its own, so a day is
// what an editor typed, and every comparison goes through UTC midnight.

export type Lang = 'sr' | 'sr-Cyrl' | 'en';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function at(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

/** The viewer's own day, not UTC's. */
export function today(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isDay(value: unknown): value is string {
  return typeof value === 'string' && DAY.test(value) && !Number.isNaN(at(value));
}

/** Whole days from `from` to `to`: negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((at(to) - at(from)) / DAY_MS);
}

export function shiftDay(day: string, days: number): string {
  return new Date(at(day) + days * DAY_MS).toISOString().slice(0, 10);
}

export function formatDay(day: string, lang: Lang): string {
  if (!isDay(day)) return day;

  const [year, month, date] = day.split('-').map(Number) as [number, number, number];

  return lang === 'en' ? `${MONTHS_EN[month - 1]} ${date}, ${year}` : `${date}. ${month}. ${year}.`;
}

/** How far a due date is from today: 0 for today, negative when it passed. */
export function gap(day: string | null, now: string): number | null {
  return isDay(day) && isDay(now) ? daysBetween(now, day) : null;
}

/**
 * The day at `hour` in the viewer's zone, as an ISO 8601 moment Potok reads
 * (`saveEvent` refuses one without an offset).
 */
export function dueMoment(day: string, hour = 9): string | null {
  if (!isDay(day) || !Number.isInteger(hour) || hour < 0 || hour > 23) return null;

  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const moment = new Date(year, month - 1, date, hour, 0, 0, 0);

  return Number.isNaN(moment.getTime()) ? null : moment.toISOString();
}
