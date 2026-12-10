import {
  addDays,
  daysBetween,
  formatDay,
  isIsoDate,
  isoOf,
  isoWeek,
  localToday,
  monthEnd,
  monthStart,
  utcDate,
} from './timeline-dates';

describe('timeline dates', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reads an ISO date as UTC midnight and writes it back', () => {
    expect(utcDate('2026-12-07').toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(isoOf(utcDate('2026-12-07'))).toBe('2026-12-07');
  });

  it.each([
    { name: 'a calendar day', value: '2026-12-07', valid: true },
    { name: 'the leap day of a leap year', value: '2028-02-29', valid: true },
    { name: 'the leap day of another year', value: '2026-02-29', valid: false },
    { name: 'a thirteenth month', value: '2026-13-01', valid: false },
    { name: 'a date with a time', value: '2026-12-07T10:00', valid: false },
    { name: 'a date without leading zeros', value: '2026-12-7', valid: false },
    { name: 'text', value: 'soon', valid: false },
    { name: 'a Date object', value: new Date(2026, 11, 7), valid: false },
    { name: 'undefined', value: undefined, valid: false },
  ])('tells for $name whether it is an ISO date', ({ value, valid }) => {
    expect(isIsoDate(value)).toBe(valid);
  });

  it.each([
    { name: 'forward within a month', from: '2026-12-07', days: 3, to: '2026-12-10' },
    { name: 'back across a year change', from: '2027-01-01', days: -1, to: '2026-12-31' },
    { name: 'across the leap day', from: '2028-02-28', days: 2, to: '2028-03-01' },
    { name: 'across the change to summer time', from: '2027-03-27', days: 2, to: '2027-03-29' },
    { name: 'by nothing', from: '2026-12-07', days: 0, to: '2026-12-07' },
  ])('adds and counts days $name', ({ from, days, to }) => {
    expect(addDays(from, days)).toBe(to);
    expect(daysBetween(from, to)).toBe(days);
  });

  it.each([
    { name: 'December', day: '2026-12-07', start: '2026-12-01', end: '2026-12-31' },
    { name: 'a month of 30 days', day: '2026-11-30', start: '2026-11-01', end: '2026-11-30' },
    { name: 'February', day: '2027-02-01', start: '2027-02-01', end: '2027-02-28' },
    { name: 'February of a leap year', day: '2028-02-10', start: '2028-02-01', end: '2028-02-29' },
  ])('finds the first and the last day of $name', ({ day, start, end }) => {
    expect(monthStart(day)).toBe(start);
    expect(monthEnd(day)).toBe(end);
  });

  it('reads today as the local calendar day with leading zeros', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 2, 5, 23, 59) });
    expect(localToday()).toBe('2027-03-05');
  });

  it.each([
    { name: 'the Monday of the last week of 2026', day: '2026-12-28', week: 53 },
    { name: 'the Sunday that still belongs to 2026', day: '2027-01-03', week: 53 },
    { name: 'the first Monday of 2027', day: '2027-01-04', week: 1 },
    { name: 'a Monday in December that opens week 1', day: '2024-12-30', week: 1 },
    { name: 'a day in the middle of the year', day: '2026-06-17', week: 25 },
  ])('numbers the ISO week of $name', ({ day, week }) => {
    expect(isoWeek(utcDate(day))).toBe(week);
  });

  it.each([
    { name: 'English', lang: 'en' as const, day: '2026-12-14', text: 'Mon 14 Dec 2026' },
    { name: 'German', lang: 'de' as const, day: '2026-12-14', text: 'Mo 14 Dez 2026' },
    {
      name: 'English with a leading zero',
      lang: 'en' as const,
      day: '2027-03-07',
      text: 'Sun 07 Mar 2027',
    },
    {
      name: 'German with an umlaut',
      lang: 'de' as const,
      day: '2027-03-07',
      text: 'So 07 Mär 2027',
    },
  ])('formats a day in $name', ({ lang, day, text }) => {
    expect(formatDay(day, lang)).toBe(text);
  });
});
