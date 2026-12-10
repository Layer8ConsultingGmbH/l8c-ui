import { barPeriod, barSpans } from './timeline-bars';
import { addDays, utcDate } from './timeline-dates';
import { TimelineEntry } from './timeline.model';

type Entry = [
  from: string,
  to: string,
  state: TimelineEntry['state'],
  noon?: 'start' | 'end' | 'both',
];

interface Case {
  name: string;
  from?: string;
  to?: string;
  entries: Entry[];
  closed?: string[];
  showPresent?: boolean;
  fine?: boolean;
  bars: string[];
}

const DECEMBER = { from: '2026-12-01', to: '2026-12-31' };
const LAST_WEEK_OF_JANUARY = { from: '2027-01-25', to: '2027-01-31' };
const FROM_A_SATURDAY = { from: '2027-01-30', to: '2027-02-05' };

const offDays =
  (closed: string[]) =>
  (iso: string): boolean =>
    [0, 6].includes(utcDate(iso).getUTCDay()) || closed.includes(iso);

const entry = ([from, to, state, noon]: Entry): TimelineEntry => ({
  from,
  to,
  state,
  startsAtNoon: noon === 'start' || noon === 'both',
  endsAtNoon: noon === 'end' || noon === 'both',
});

function bars({ from, to, entries, closed, showPresent, fine }: Case): string[] {
  const first = from ?? DECEMBER.from;
  const period = barPeriod(first, to ?? DECEMBER.to, offDays(closed ?? []));
  return barSpans(entries.map(entry), period, {
    showPresent: showPresent ?? false,
    fine: fine ?? true,
  }).map(({ state, start, end }) => {
    const head = addDays(first, start >> 1) + (start % 2 ? ' noon' : '');
    const tail = addDays(first, end >> 1) + (end % 2 ? '' : ' noon');
    return `${state} ${head}..${tail}`;
  });
}

describe('timeline bars', () => {
  it.each<Case>([
    {
      name: 'draws an absence from Friday to Tuesday as one bar and present around it per week',
      entries: [['2026-12-11', '2026-12-15', 'absent']],
      showPresent: true,
      bars: [
        'present 2026-12-01..2026-12-04',
        'present 2026-12-07..2026-12-10',
        'absent 2026-12-11..2026-12-15',
        'present 2026-12-16..2026-12-18',
        'present 2026-12-21..2026-12-25',
        'present 2026-12-28..2026-12-31',
      ],
    },
    {
      name: 'starts and ends an entry at noon on the half-day, present takes the other half',
      entries: [['2026-12-14', '2026-12-18', 'absent', 'both']],
      showPresent: true,
      bars: [
        'present 2026-12-01..2026-12-04',
        'present 2026-12-07..2026-12-11',
        'present 2026-12-14..2026-12-14 noon',
        'absent 2026-12-14 noon..2026-12-18 noon',
        'present 2026-12-18 noon..2026-12-18',
        'present 2026-12-21..2026-12-25',
        'present 2026-12-28..2026-12-31',
      ],
    },
    {
      name: 'lets the start at noon win on a single day with both flags',
      entries: [
        ['2026-12-03', '2026-12-03', 'requested', 'both'],
        ['2026-12-09', '2026-12-09', 'requested', 'end'],
      ],
      bars: ['requested 2026-12-03 noon..2026-12-03', 'requested 2026-12-09..2026-12-09 noon'],
    },
    {
      name: 'lets absent beat requested and requested beat present on the same half-day',
      from: '2026-12-07',
      to: '2026-12-11',
      entries: [
        ['2026-12-09', '2026-12-09', 'absent'],
        ['2026-12-08', '2026-12-10', 'requested'],
      ],
      showPresent: true,
      bars: [
        'present 2026-12-07..2026-12-07',
        'requested 2026-12-08..2026-12-08',
        'absent 2026-12-09..2026-12-09',
        'requested 2026-12-10..2026-12-10',
        'present 2026-12-11..2026-12-11',
      ],
    },
    {
      name: 'lets absent beat requested when the absence comes first',
      entries: [
        ['2026-12-09', '2026-12-09', 'absent'],
        ['2026-12-07', '2026-12-11', 'requested'],
      ],
      bars: [
        'requested 2026-12-07..2026-12-08',
        'absent 2026-12-09..2026-12-09',
        'requested 2026-12-10..2026-12-11',
      ],
    },
    {
      name: 'lets absent beat requested when the absence comes last',
      entries: [
        ['2026-12-07', '2026-12-11', 'requested'],
        ['2026-12-09', '2026-12-09', 'absent'],
      ],
      bars: [
        'requested 2026-12-07..2026-12-08',
        'absent 2026-12-09..2026-12-09',
        'requested 2026-12-10..2026-12-11',
      ],
    },
    {
      name: 'lets an absence from noon take only the afternoon of a requested day',
      entries: [
        ['2026-12-09', '2026-12-09', 'requested'],
        ['2026-12-09', '2026-12-09', 'absent', 'start'],
      ],
      bars: ['requested 2026-12-09..2026-12-09 noon', 'absent 2026-12-09 noon..2026-12-09'],
    },
    {
      name: 'merges adjacent entries of the same state, also across a weekend',
      entries: [
        ['2026-12-01', '2026-12-02', 'absent'],
        ['2026-12-03', '2026-12-04', 'absent'],
        ['2026-12-09', '2026-12-11', 'requested'],
        ['2026-12-14', '2026-12-15', 'requested'],
      ],
      bars: ['absent 2026-12-01..2026-12-04', 'requested 2026-12-09..2026-12-15'],
    },
    {
      name: 'does not join different states across a weekend',
      entries: [
        ['2026-12-11', '2026-12-11', 'absent'],
        ['2026-12-14', '2026-12-14', 'requested'],
      ],
      bars: ['absent 2026-12-11..2026-12-11', 'requested 2026-12-14..2026-12-14'],
    },
    {
      name: 'draws no present on a closed day',
      entries: [],
      closed: ['2026-12-24'],
      showPresent: true,
      bars: [
        'present 2026-12-01..2026-12-04',
        'present 2026-12-07..2026-12-11',
        'present 2026-12-14..2026-12-18',
        'present 2026-12-21..2026-12-23',
        'present 2026-12-25..2026-12-25',
        'present 2026-12-28..2026-12-31',
      ],
    },
    {
      name: 'continues an absence across a closed day',
      entries: [
        ['2026-12-23', '2026-12-23', 'absent'],
        ['2026-12-25', '2026-12-25', 'absent'],
      ],
      closed: ['2026-12-24'],
      bars: ['absent 2026-12-23..2026-12-25'],
    },
    {
      name: 'draws no present with showPresent off',
      entries: [['2026-12-14', '2026-12-18', 'absent']],
      bars: ['absent 2026-12-14..2026-12-18'],
    },
    {
      name: 'runs present through the weekends when the days are not fine',
      to: '2027-11-30',
      entries: [],
      showPresent: true,
      fine: false,
      bars: ['present 2026-12-01..2027-11-30'],
    },
    {
      name: 'clips entries to the period and drops their noon flags there',
      entries: [
        ['2026-11-25', '2026-12-02', 'absent', 'start'],
        ['2026-12-30', '2027-01-05', 'requested', 'end'],
      ],
      bars: ['absent 2026-12-01..2026-12-02', 'requested 2026-12-30..2026-12-31'],
    },
    {
      name: 'ignores entries outside the period',
      entries: [
        ['2026-11-02', '2026-11-06', 'absent'],
        ['2027-01-11', '2027-01-15', 'requested'],
      ],
      bars: [],
    },
  ])('$name', (given) => {
    expect(bars(given)).toEqual(given.bars);
  });

  describe.each(['absent', 'requested'] as const)('%s at the edges of the period', (state) => {
    it.each<Case>([
      {
        name: 'continues across a weekend that ends the period',
        ...LAST_WEEK_OF_JANUARY,
        entries: [['2027-01-27', '2027-02-05', state]],
        bars: [`${state} 2027-01-27..2027-01-31`],
      },
      {
        name: 'stops on Friday when the entry ends before the weekend that ends the period',
        ...LAST_WEEK_OF_JANUARY,
        entries: [['2027-01-27', '2027-01-29', state]],
        bars: [`${state} 2027-01-27..2027-01-29`],
      },
      {
        name: 'continues across a weekend that starts the period',
        ...FROM_A_SATURDAY,
        entries: [['2027-01-27', '2027-02-05', state]],
        bars: [`${state} 2027-01-30..2027-02-05`],
      },
      {
        name: 'starts on Monday when the entry starts after the weekend that starts the period',
        ...FROM_A_SATURDAY,
        entries: [['2027-02-01', '2027-02-05', state]],
        bars: [`${state} 2027-02-01..2027-02-05`],
      },
    ])('$name', (given) => {
      expect(bars(given)).toEqual(given.bars);
    });
  });

  it.each<Case>([
    {
      name: 'does not continue to the end when the next working half-day is present',
      ...LAST_WEEK_OF_JANUARY,
      entries: [
        ['2027-01-27', '2027-01-29', 'absent'],
        ['2027-02-01', '2027-02-05', 'absent', 'start'],
      ],
      bars: ['absent 2027-01-27..2027-01-29'],
    },
    {
      name: 'does not continue from the start when the last working half-day before is present',
      ...FROM_A_SATURDAY,
      entries: [
        ['2027-01-27', '2027-01-29', 'absent', 'end'],
        ['2027-02-01', '2027-02-05', 'absent'],
      ],
      bars: ['absent 2027-02-01..2027-02-05'],
    },
    {
      name: 'does not continue to the end when the next working day has another state',
      ...LAST_WEEK_OF_JANUARY,
      entries: [
        ['2027-01-27', '2027-01-29', 'absent'],
        ['2027-02-01', '2027-02-05', 'requested'],
      ],
      bars: ['absent 2027-01-27..2027-01-29'],
    },
    {
      name: 'stops before a closed day that ends the period when the next working day is free',
      to: '2026-12-24',
      entries: [
        ['2026-12-21', '2026-12-23', 'absent'],
        ['2026-12-28', '2026-12-30', 'absent'],
      ],
      closed: ['2026-12-24'],
      bars: ['absent 2026-12-21..2026-12-23'],
    },
    {
      name: 'counts closed days after the period when it looks for the next working day',
      to: '2026-12-24',
      entries: [
        ['2026-12-21', '2026-12-23', 'absent'],
        ['2026-12-28', '2026-12-30', 'absent'],
      ],
      closed: ['2026-12-24', '2026-12-25'],
      bars: ['absent 2026-12-21..2026-12-24'],
    },
    {
      name: 'ends present before a weekend that ends the period while the days are fine',
      ...LAST_WEEK_OF_JANUARY,
      entries: [],
      showPresent: true,
      bars: ['present 2027-01-25..2027-01-29'],
    },
    {
      name: 'runs present across the weekends at both ends when the days are not fine',
      from: '2027-05-01',
      to: '2028-04-28',
      entries: [],
      showPresent: true,
      fine: false,
      bars: ['present 2027-05-01..2028-04-28'],
    },
  ])('$name', (given) => {
    expect(bars(given)).toEqual(given.bars);
  });

  it('widens the period to the next working day at both ends', () => {
    const isOff = offDays(['2027-02-08']);

    expect(barPeriod('2027-01-30', '2027-02-07', isOff)).toEqual({
      from: '2027-01-29',
      to: '2027-02-09',
      lead: 1,
      count: 9,
      off: [false, true, true, false, false, false, false, false, true, true, true, false],
    });
    expect(barPeriod('2027-01-31', '2027-02-05', isOff)).toMatchObject({
      from: '2027-01-29',
      to: '2027-02-05',
      lead: 2,
      count: 6,
    });
  });

  it('does not widen the period when every day around it is off', () => {
    expect(barPeriod('2026-12-01', '2026-12-02', () => true)).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-02',
      lead: 0,
      count: 2,
    });
  });
});
