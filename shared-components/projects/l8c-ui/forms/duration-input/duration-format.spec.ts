import {
  durationFromSegments,
  durationToSegments,
  formatDuration,
  parseDuration,
} from './duration-format';
import { applySegmentDigits } from '@l8c/ui/internal/picker';

describe('parseDuration', () => {
  it.each([
    {
      name: 'reads the stored DD:HH:MM:SS format',
      value: '01:02:03:04',
      parsed: { days: 1, hours: 2, minutes: 3, seconds: 4 },
    },
    {
      name: 'reads legacy HH:MM:SS values as zero days',
      value: '12:30:00',
      parsed: { days: 0, hours: 12, minutes: 30, seconds: 0 },
    },
    {
      name: 'carries legacy hours beyond a day into the days segment',
      value: '48:15:00',
      parsed: { days: 2, hours: 0, minutes: 15, seconds: 0 },
    },
    {
      name: 'reads up to a year of days',
      value: '365:23:59:59',
      parsed: { days: 365, hours: 23, minutes: 59, seconds: 59 },
    },
  ])('$name', ({ value, parsed }) => {
    expect(parseDuration(value)).toEqual(parsed);
  });

  it('rejects values above the segment maximum', () => {
    expect(parseDuration('99:99:99')).toBeNull();
    expect(parseDuration('366:00:00:00')).toBeNull();
    expect(parseDuration('00:24:00:00')).toBeNull();
    expect(parseDuration('00:00:60:00')).toBeNull();
  });

  it('rejects anything that is not a duration', () => {
    expect(parseDuration('')).toBeNull();
    expect(parseDuration('about two hours')).toBeNull();
    expect(parseDuration('01:02')).toBeNull();
    expect(parseDuration('01:-2:03:04')).toBeNull();
    expect(parseDuration(42)).toBeNull();
    expect(parseDuration(null)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('pads every segment to two digits', () => {
    expect(formatDuration({ days: 0, hours: 1, minutes: 2, seconds: 3 })).toBe('00:01:02:03');
  });
});

describe('durationToSegments', () => {
  it('splits a stored value into segment texts', () => {
    expect(durationToSegments('01:02:03:04')).toEqual(['01', '02', '03', '04']);
  });

  it('yields empty segments for unparsable input', () => {
    expect(durationToSegments('99:99:99')).toEqual(['', '', '', '']);
    expect(durationToSegments('')).toEqual(['', '', '', '']);
  });
});

describe('durationFromSegments', () => {
  it.each([
    {
      name: 'fills empty segments with zeros once one segment is filled',
      segments: ['', '1', '', ''],
      value: '00:01:00:00',
    },
    { name: 'pads single digits', segments: ['1', '2', '3', '4'], value: '01:02:03:04' },
    { name: 'stays empty while no segment is filled', segments: ['', '', '', ''], value: '' },
  ])('$name', ({ segments, value }) => {
    expect(durationFromSegments(segments)).toBe(value);
  });
});

describe('applySegmentDigits', () => {
  const max = [365, 23, 59, 59];

  it('carries a day value beyond the maximum into the hours', () => {
    expect(applySegmentDigits(['', '', '', ''], max, 0, '366')).toEqual({
      texts: ['36', '06', '', ''],
      focusIndex: 2,
    });
  });

  it('stops at the last segment', () => {
    expect(applySegmentDigits(['', '', '', ''], max, 3, '5959')).toEqual({
      texts: ['', '', '', '59'],
      focusIndex: 3,
    });
  });
});
