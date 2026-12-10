import { formatYearMonth, parseYearMonth } from './year-month-format';

describe('parseYearMonth', () => {
  it.each([
    { name: 'reads a number as the January of that year', value: 2026, parsed: { y: 2026, m: 0 } },
    { name: 'cuts the fraction of a number', value: 2026.7, parsed: { y: 2026, m: 0 } },
    { name: 'reads "YYYY" as the January of that year', value: '2026', parsed: { y: 2026, m: 0 } },
    { name: 'reads "YYYY-MM" with the month from 0', value: '2026-12', parsed: { y: 2026, m: 11 } },
    { name: 'reads the first month', value: '2026-01', parsed: { y: 2026, m: 0 } },
    { name: 'ignores blanks around the text', value: ' 2026-03 ', parsed: { y: 2026, m: 2 } },
  ])('$name', ({ value, parsed }) => {
    expect(parseYearMonth(value)).toEqual(parsed);
  });

  it.each([
    { name: 'rejects NaN', value: Number.NaN },
    { name: 'rejects Infinity', value: Number.POSITIVE_INFINITY },
    { name: 'rejects month 0', value: '2026-00' },
    { name: 'rejects month 13', value: '2026-13' },
    { name: 'rejects a month with one digit', value: '2026-3' },
    { name: 'rejects a full date', value: '2026-03-07' },
    { name: 'rejects other text', value: 'soon' },
    { name: 'rejects the empty string', value: '' },
    { name: 'rejects null', value: null },
    { name: 'rejects undefined', value: undefined },
    { name: 'rejects an object', value: { y: 2026, m: 0 } },
  ])('$name', ({ value }) => {
    expect(parseYearMonth(value)).toBeNull();
  });
});

describe('formatYearMonth', () => {
  it.each([
    { name: 'pads a month with one digit', value: { y: 2026, m: 0 }, text: '2026-01' },
    { name: 'counts the month from 1', value: { y: 2026, m: 11 }, text: '2026-12' },
  ])('$name', ({ value, text }) => {
    expect(formatYearMonth(value)).toBe(text);
  });
});
