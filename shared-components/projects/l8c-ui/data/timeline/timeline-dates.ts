export const TIMELINE_LANGS = ['en', 'de'] as const;

export type TimelineLang = (typeof TIMELINE_LANGS)[number];

export const MONTH_NAMES: Record<TimelineLang, readonly string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  de: [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ],
};

export const MONTH_SHORT_NAMES: Record<TimelineLang, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

/** Weekday names in tooltips, Sunday first as `getUTCDay`; the day row shows the first two letters */
export const WEEKDAY_NAMES: Record<TimelineLang, readonly string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
};

/** Longest period the timeline shows */
export const MAX_DAYS = 366;

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The UTC midnight of an ISO date, so time zones never shift a day */
export function utcDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function isoOf(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value) && isoOf(utcDate(value)) === value;
}

export function addDays(iso: string, days: number): string {
  return isoOf(new Date(utcDate(iso).getTime() + days * DAY_MS));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utcDate(to).getTime() - utcDate(from).getTime()) / DAY_MS);
}

export function monthStart(iso: string): string {
  return `${iso.slice(0, 8)}01`;
}

export function monthEnd(iso: string): string {
  const date = utcDate(iso);
  return isoOf(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)));
}

export function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** ISO 8601 week number: weeks start on Monday, week 1 holds the first Thursday */
export function isoWeek(date: Date): number {
  const thursday = new Date(date.getTime());
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.ceil(((thursday.getTime() - yearStart) / DAY_MS + 1) / 7);
}

/** "Mon 14 Dec 2026" / "Mo 14 Dez 2026" */
export function formatDay(iso: string, lang: TimelineLang): string {
  const date = utcDate(iso);
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = MONTH_SHORT_NAMES[lang][date.getUTCMonth()];
  return `${WEEKDAY_NAMES[lang][date.getUTCDay()]} ${day} ${month} ${date.getUTCFullYear()}`;
}
