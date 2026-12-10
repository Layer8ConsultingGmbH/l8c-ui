export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Upper bound per segment, in "DD:HH:MM:SS" order: days stop at a year */
export const DURATION_SEGMENT_MAX = [365, 23, 59, 59] as const;

export const DURATION_SEGMENT_COUNT = DURATION_SEGMENT_MAX.length;

const LEGACY_SEGMENT_COUNT = 3;
const HOURS_PER_DAY = 24;

function isWithinBounds(parts: DurationParts): boolean {
  return [parts.days, parts.hours, parts.minutes, parts.seconds].every(
    (value, index) => value <= DURATION_SEGMENT_MAX[index],
  );
}

/** Reads "DD:HH:MM:SS" or legacy "HH:MM:SS" (hours above 23 carry into days); null for anything else or out of bounds */
export function parseDuration(value: unknown): DurationParts | null {
  if (typeof value !== 'string') {
    return null;
  }
  const texts = value.trim().split(':');
  if (texts.length !== DURATION_SEGMENT_COUNT && texts.length !== LEGACY_SEGMENT_COUNT) {
    return null;
  }
  const numbers: number[] = [];
  for (const text of texts) {
    const trimmed = text.trim();
    if (!/^\d{1,3}$/.test(trimmed)) {
      return null;
    }
    numbers.push(Number(trimmed));
  }
  if (numbers.length === LEGACY_SEGMENT_COUNT) {
    numbers.unshift(0);
    numbers[0] = Math.floor(numbers[1] / HOURS_PER_DAY);
    numbers[1] = numbers[1] % HOURS_PER_DAY;
  }
  const [days, hours, minutes, seconds] = numbers;
  const parts = { days, hours, minutes, seconds };
  return isWithinBounds(parts) ? parts : null;
}

/** Renders "DD:HH:MM:SS", zero padded to two digits; days above 99 take a third digit */
export function formatDuration(parts: DurationParts): string {
  return [parts.days, parts.hours, parts.minutes, parts.seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

/** Segment texts of a stored duration; four empty texts when it is no duration */
export function durationToSegments(value: unknown): string[] {
  const parts = parseDuration(value);
  return parts ? formatDuration(parts).split(':') : Array(DURATION_SEGMENT_COUNT).fill('');
}

/** "DD:HH:MM:SS" from the segment texts, empty ones count as zero; "" while all are empty */
export function durationFromSegments(segments: readonly string[]): string {
  if (segments.every((segment) => segment === '')) {
    return '';
  }
  return segments.map((segment) => (segment === '' ? '00' : segment.padStart(2, '0'))).join(':');
}
