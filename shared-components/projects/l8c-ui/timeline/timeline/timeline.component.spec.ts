import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTimelineComponent } from './timeline.component';
import { isoWeek, utcDate } from './timeline-dates';
import {
  TimelineClosedDay,
  TimelineEntry,
  TimelineLevel,
  TimelineRow,
  TimelineSort,
} from './timeline.model';

@Component({
  imports: [L8cTimelineComponent],
  template: `
    <l8c-timeline
      [rows]="rows()"
      [from]="from()"
      [to]="to()"
      [level]="level()"
      [today]="today()"
      [closedDays]="closedDays()"
      [showPresent]="showPresent()"
      [showLegend]="showLegend()"
      [lang]="lang()"
      [weekLabel]="weekLabel()"
      [weekShortLabel]="weekShortLabel()"
      [sortable]="sortable()"
      [(sort)]="sort"
    />
  `,
})
class HostComponent {
  rows = signal<TimelineRow[]>([]);
  from = signal<string | undefined>(undefined);
  to = signal<string | undefined>(undefined);
  level = signal<TimelineLevel>('days');
  today = signal<string | undefined>('2026-12-07');
  closedDays = signal<TimelineClosedDay[]>([]);
  showPresent = signal(true);
  showLegend = signal(true);
  lang = signal('en');
  weekLabel = signal('Week');
  weekShortLabel = signal('W');
  sortable = signal(true);
  sort = signal<TimelineSort>('asc');
}

const ada = (entries: TimelineEntry[], suffix?: string): TimelineRow => ({
  id: 'ada',
  name: 'Ada',
  suffix,
  entries,
});

describe('L8cTimelineComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const all = (selector: string, root: ParentNode = fixture.nativeElement): HTMLElement[] =>
    Array.from(root.querySelectorAll<HTMLElement>(selector));
  const texts = (selector: string): string[] =>
    all(selector).map((element) => element.textContent?.trim() ?? '');
  const row = (index = 0): HTMLElement => all('.row')[index];
  const bars = (state: string, index = 0): HTMLElement[] =>
    all(`.bar[data-state="${state}"]`, row(index));
  const cols = (elements: HTMLElement[]): string[] =>
    elements.map((element) => element.style.gridColumn);
  const dayCells = (): string[][] =>
    all('.days .day').map((cell) => all('span', cell).map((part) => part.textContent ?? ''));

  const update = (change: () => void): void => {
    change();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.body.querySelectorAll('.l8c-tooltip').forEach((tooltip) => tooltip.remove());
  });

  it('shows the month of today by default', () => {
    expect(dayCells().length).toBe(31);
    expect(dayCells()[0]).toEqual(['Tu', '1']);
    expect(dayCells()[30]).toEqual(['Th', '31']);
    expect(texts('.months .mark')).toEqual(['December 2026']);
  });

  it('shows month, week and day rows by days', () => {
    expect(all('.header-row').map((header) => header.classList[1])).toEqual([
      'months',
      'weeks',
      'days',
    ]);
    expect(texts('.weeks .week')).toEqual(['Week 49', 'Week 50', 'Week 51', 'Week 52', 'Week 53']);
  });

  it('shows month and week rows by weeks', () => {
    update(() => {
      host.level.set('weeks');
      host.from.set('2026-12-01');
      host.to.set('2027-02-28');
    });
    expect(all('.header-row').map((header) => header.classList[1])).toEqual(['months', 'weeks']);
    expect(texts('.months .mark')).toEqual(['December 2026', 'January 2027', 'February 2027']);
    expect(texts('.weeks .week').slice(0, 3)).toEqual(['W49', 'W50', 'W51']);
    expect(texts('.weeks .week').at(-1)).toBe('W8');
  });

  it('shows year and month rows by months', () => {
    update(() => {
      host.level.set('months');
      host.from.set('2026-12-01');
      host.to.set('2027-11-30');
    });
    expect(all('.header-row').map((header) => header.classList[1])).toEqual(['years', 'months']);
    expect(texts('.years .mark')).toEqual(['2026', '2027']);
    expect(texts('.months .mark').slice(0, 3)).toEqual(['Dec', 'Jan', 'Feb']);
    expect(all('.months .mark')[0].title).toBe('December 2026');
  });

  it('numbers the weeks by ISO 8601 across a year change', () => {
    update(() => {
      host.level.set('weeks');
      host.from.set('2026-12-21');
      host.to.set('2027-01-17');
    });
    expect(texts('.weeks .week')).toEqual(['W52', 'W53', 'W1', 'W2']);
    expect(all('.weeks .week')[1].title).toBe('Week 53');
    expect(isoWeek(utcDate('2026-12-28'))).toBe(53);
    expect(isoWeek(utcDate('2027-01-03'))).toBe(53);
    expect(isoWeek(utcDate('2027-01-04'))).toBe(1);
    expect(isoWeek(utcDate('2024-12-30'))).toBe(1);
  });

  it.each([
    ['2026-12-22', '2027-03-21', 'Dec 2026'],
    ['2026-12-27', '2027-03-26', 'Dec'],
    ['2026-12-28', '2027-03-27', ''],
  ])('shortens the month label by weeks from %s to %s to "%s"', (from, to, label) => {
    update(() => {
      host.level.set('weeks');
      host.from.set(from);
      host.to.set(to);
    });
    expect(texts('.months .mark')[0]).toBe(label);
  });

  it.each([
    ['2026-12-29', 'W53'],
    ['2026-12-28', ''],
  ])('shortens the last week label by days up to %s to "%s"', (to, label) => {
    update(() => {
      host.from.set('2026-12-01');
      host.to.set(to);
    });
    expect(texts('.weeks .week').at(-1)).toBe(label);
  });

  it('shows the first letter of a narrow month by months', () => {
    update(() => {
      host.level.set('months');
      host.from.set('2026-12-24');
      host.to.set('2027-12-24');
    });
    expect(texts('.months .mark')[0]).toBe('D');
  });

  it('needs more room for a longer short week label', () => {
    update(() => {
      host.level.set('weeks');
      host.from.set('2026-12-03');
      host.to.set('2027-03-02');
    });
    expect(texts('.weeks .week')[0]).toBe('W49');

    update(() => host.weekShortLabel.set('KW'));
    expect(texts('.weeks .week')[0]).toBe('');
    expect(texts('.weeks .week')[1]).toBe('KW50');
  });

  it('needs more room for a longer week label', () => {
    update(() => {
      host.weekLabel.set('Kalenderwoche');
      host.weekShortLabel.set('KW');
    });
    expect(texts('.weeks .week')).toEqual([
      'Kalenderwoche 49',
      'Kalenderwoche 50',
      'Kalenderwoche 51',
      'Kalenderwoche 52',
      'KW53',
    ]);
  });

  it('draws an absence from Friday to Tuesday as one bar across the weekend', () => {
    update(() => host.rows.set([ada([{ from: '2026-12-11', to: '2026-12-15', state: 'absent' }])]));
    expect(cols(bars('absent'))).toEqual(['22 / 32']);
    expect(bars('absent')[0].getAttribute('aria-label')).toBe(
      'Ada: Absent, Fri 11 Dec 2026 to Tue 15 Dec 2026',
    );
    expect(cols(bars('present'))).toEqual(['2 / 10', '14 / 22', '32 / 38', '42 / 52', '56 / 64']);
  });

  it('places entries that start or end at noon on half columns', () => {
    update(() =>
      host.rows.set([
        ada([
          {
            from: '2026-12-14',
            to: '2026-12-18',
            state: 'absent',
            startsAtNoon: true,
            endsAtNoon: true,
          },
        ]),
      ]),
    );
    expect(cols(bars('absent'))).toEqual(['29 / 37']);
    expect(cols(bars('present'))).toContain('28 / 29');
    expect(cols(bars('present'))).toContain('37 / 38');
    expect(bars('absent')[0].getAttribute('aria-label')).toBe(
      'Ada: Absent, Mon 14 Dec 2026 (from noon) to Fri 18 Dec 2026 (until noon)',
    );
  });

  it('lets startsAtNoon win on a single day with both flags', () => {
    update(() =>
      host.rows.set([
        ada([
          {
            from: '2026-12-03',
            to: '2026-12-03',
            state: 'requested',
            startsAtNoon: true,
            endsAtNoon: true,
          },
          { from: '2026-12-09', to: '2026-12-09', state: 'requested', endsAtNoon: true },
        ]),
      ]),
    );
    expect(cols(bars('requested'))).toEqual(['7 / 8', '18 / 19']);
    expect(bars('requested').map((bar) => bar.getAttribute('aria-label'))).toEqual([
      'Ada: Requested, Thu 03 Dec 2026 (from noon)',
      'Ada: Requested, Wed 09 Dec 2026 (until noon)',
    ]);
  });

  it('lets absent beat requested and requested beat present on the same half-day', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-09', to: '2026-12-09', state: 'absent' },
          { from: '2026-12-07', to: '2026-12-11', state: 'requested' },
        ]),
      ]),
    );
    expect(cols(bars('requested'))).toEqual(['14 / 18', '20 / 24']);
    expect(cols(bars('absent'))).toEqual(['18 / 20']);
    expect(cols(bars('present'))).not.toContain('14 / 24');
  });

  it('lets absent beat requested whatever the order of the entries', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-07', to: '2026-12-11', state: 'requested' },
          { from: '2026-12-09', to: '2026-12-09', state: 'absent' },
        ]),
      ]),
    );
    expect(cols(bars('requested'))).toEqual(['14 / 18', '20 / 24']);
    expect(cols(bars('absent'))).toEqual(['18 / 20']);

    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-09', to: '2026-12-09', state: 'requested' },
          { from: '2026-12-09', to: '2026-12-09', state: 'absent', startsAtNoon: true },
        ]),
      ]),
    );
    expect(cols(bars('requested'))).toEqual(['18 / 19']);
    expect(cols(bars('absent'))).toEqual(['19 / 20']);
  });

  it('merges adjacent entries of the same state, also across a weekend', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-01', to: '2026-12-02', state: 'absent' },
          { from: '2026-12-03', to: '2026-12-04', state: 'absent' },
          { from: '2026-12-09', to: '2026-12-11', state: 'requested' },
          { from: '2026-12-14', to: '2026-12-15', state: 'requested' },
        ]),
      ]),
    );
    expect(cols(bars('absent'))).toEqual(['2 / 10']);
    expect(cols(bars('requested'))).toEqual(['18 / 32']);
  });

  it('does not bridge a weekend between different states', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-11', to: '2026-12-11', state: 'absent' },
          { from: '2026-12-14', to: '2026-12-14', state: 'requested' },
        ]),
      ]),
    );
    expect(cols(bars('absent'))).toEqual(['22 / 24']);
    expect(cols(bars('requested'))).toEqual(['28 / 30']);
  });

  it('treats closed days like weekends: no present, hatched, absences continue across', () => {
    update(() => {
      host.closedDays.set([{ date: '2026-12-24', label: 'Closing day' }]);
      host.rows.set([
        ada([]),
        {
          id: 'ben',
          name: 'Ben',
          entries: [
            { from: '2026-12-23', to: '2026-12-23', state: 'absent' },
            { from: '2026-12-25', to: '2026-12-25', state: 'absent' },
          ],
        },
      ]);
    });
    expect(cols(bars('present'))).toContain('42 / 48');
    expect(cols(bars('present'))).toContain('50 / 52');
    expect(cols(bars('absent', 1))).toEqual(['46 / 52']);
    expect(all('.off', row()).length).toBe(9);
    const closed = all('.off', row()).find((off) => off.style.gridColumn === '48 / span 2');
    expect(closed?.title).toBe('Closing day');
    const header = all('.days .day')[23];
    expect(header.classList.contains('closed')).toBe(true);
    expect(header.title).toBe('Closing day');
  });

  it('draws no present bars with showPresent off', () => {
    update(() => {
      host.showPresent.set(false);
      host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]);
    });
    expect(bars('present').length).toBe(0);
    expect(cols(bars('absent'))).toEqual(['28 / 38']);
  });

  it('runs present through weekends only below 6px a day', () => {
    update(() => host.rows.set([ada([])]));
    expect(bars('present').length).toBe(5);
    expect(all('.off', row()).length).toBe(8);

    update(() => {
      host.level.set('months');
      host.from.set('2026-12-01');
      host.to.set('2027-11-30');
    });
    expect(cols(bars('present'))).toEqual(['2 / 732']);
    expect(all('.off', row()).length).toBe(0);
    expect(all('.grid')[0].classList.contains('coarse')).toBe(true);
  });

  it('sets the grid min width per detail, with room for the focus ring at both ends', () => {
    const grid = (): HTMLElement => all('.grid')[0];
    expect(grid().style.minWidth).toBe('990px');
    expect(grid().style.getPropertyValue('--_columns')).toBe('180px repeat(62, minmax(0, 1fr))');

    update(() => {
      host.level.set('weeks');
      host.from.set('2026-12-01');
      host.to.set('2027-02-28');
    });
    expect(grid().style.minWidth).toBe('904px');

    update(() => {
      host.level.set('months');
      host.to.set('2027-11-30');
    });
    expect(grid().style.minWidth).toBe('914px');
  });

  it('clips entries to the range and drops their noon flags there', () => {
    update(() =>
      host.rows.set([
        ada([
          {
            from: '2026-11-25',
            to: '2026-12-02',
            state: 'absent',
            startsAtNoon: true,
          },
          {
            from: '2026-12-30',
            to: '2027-01-05',
            state: 'requested',
            endsAtNoon: true,
          },
        ]),
      ]),
    );
    expect(cols(bars('absent'))).toEqual(['2 / 6']);
    expect(bars('absent')[0].getAttribute('aria-label')).toBe(
      'Ada: Absent, Tue 01 Dec 2026 to Wed 02 Dec 2026',
    );
    expect(cols(bars('requested'))).toEqual(['60 / 64']);
  });

  describe('at the edges of the range', () => {
    const states = ['absent', 'requested'] as const;
    const range = (from: string, to: string, entries: TimelineEntry[]): void =>
      update(() => {
        host.from.set(from);
        host.to.set(to);
        host.rows.set([ada(entries)]);
      });

    it.each(states)('continues %s across a weekend that ends the range', (state) => {
      range('2027-01-25', '2027-01-31', [{ from: '2027-01-27', to: '2027-02-05', state }]);
      expect(cols(bars(state))).toEqual(['6 / 16']);
      expect(bars(state)[0].getAttribute('aria-label')).toMatch(
        /, Wed 27 Jan 2027 to Sun 31 Jan 2027$/,
      );

      range('2027-01-25', '2027-01-31', [{ from: '2027-01-27', to: '2027-01-29', state }]);
      expect(cols(bars(state))).toEqual(['6 / 12']);
    });

    it.each(states)('continues %s across a weekend that starts the range', (state) => {
      range('2027-01-30', '2027-02-05', [{ from: '2027-01-27', to: '2027-02-05', state }]);
      expect(cols(bars(state))).toEqual(['2 / 16']);
      expect(bars(state)[0].getAttribute('aria-label')).toMatch(
        /, Sat 30 Jan 2027 to Fri 05 Feb 2027$/,
      );

      range('2027-01-30', '2027-02-05', [{ from: '2027-02-01', to: '2027-02-05', state }]);
      expect(cols(bars(state))).toEqual(['6 / 16']);
    });

    it('does not continue across the edge when the next working half-day is present', () => {
      range('2027-01-25', '2027-01-31', [
        { from: '2027-01-27', to: '2027-01-29', state: 'absent' },
        { from: '2027-02-01', to: '2027-02-05', state: 'absent', startsAtNoon: true },
      ]);
      expect(cols(bars('absent'))).toEqual(['6 / 12']);

      range('2027-01-30', '2027-02-05', [
        { from: '2027-01-27', to: '2027-01-29', state: 'absent', endsAtNoon: true },
        { from: '2027-02-01', to: '2027-02-05', state: 'absent' },
      ]);
      expect(cols(bars('absent'))).toEqual(['6 / 16']);

      range('2027-01-25', '2027-01-31', [
        { from: '2027-01-27', to: '2027-01-29', state: 'absent' },
        { from: '2027-02-01', to: '2027-02-05', state: 'requested' },
      ]);
      expect(cols(bars('absent'))).toEqual(['6 / 12']);
      expect(bars('requested').length).toBe(0);
    });

    it('counts closed days outside the range when it looks for the next working day', () => {
      const entries: TimelineEntry[] = [
        { from: '2026-12-21', to: '2026-12-23', state: 'absent' },
        { from: '2026-12-28', to: '2026-12-30', state: 'absent' },
      ];
      update(() => host.closedDays.set([{ date: '2026-12-24' }]));
      range('2026-12-01', '2026-12-24', entries);
      expect(cols(bars('absent'))).toEqual(['42 / 48']);

      update(() => host.closedDays.set([{ date: '2026-12-24' }, { date: '2026-12-25' }]));
      expect(cols(bars('absent'))).toEqual(['42 / 50']);
      expect(bars('absent')[0].getAttribute('aria-label')).toBe(
        'Ada: Absent, Mon 21 Dec 2026 to Thu 24 Dec 2026',
      );
    });

    it('runs present across a weekend at the edge only below 6px a day', () => {
      range('2027-01-25', '2027-01-31', []);
      expect(cols(bars('present'))).toEqual(['2 / 12']);

      update(() => host.level.set('months'));
      range('2027-05-01', '2028-04-28', []);
      expect(cols(bars('present'))).toEqual(['2 / 730']);
    });
  });

  it('labels absent and requested bars from 76px on', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-14', to: '2026-12-18', state: 'absent' },
          { from: '2026-12-03', to: '2026-12-03', state: 'requested' },
          { from: '2026-12-21', to: '2026-12-23', state: 'requested' },
        ]),
      ]),
    );
    expect(bars('absent')[0].textContent?.trim()).toBe('Absent');
    expect(bars('requested').map((bar) => bar.textContent?.trim())).toEqual(['', 'Requested']);
  });

  it('cuts a range longer than 366 days with one warning per range', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      update(() => {
        host.level.set('months');
        host.from.set('2026-01-01');
        host.to.set('2027-12-31');
      });
      update(() => host.today.set('2026-12-08'));
      expect(all('.months .mark').length).toBe(13);
      expect(all('.months .mark').at(-1)?.title).toBe('January 2027');
      expect(texts('.months .mark').at(-1)).toBe('');
      expect(texts('.years .mark').at(-1)).toBe('');
      expect(warn).toHaveBeenCalledTimes(1);

      update(() => host.to.set('2028-01-31'));
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });

  it('keeps 366 days and cuts from the 367th', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      update(() => {
        host.from.set('2028-01-01');
        host.to.set('2028-12-31');
      });
      expect(all('.days .day').length).toBe(366);
      expect(warn).not.toHaveBeenCalled();

      update(() => host.to.set('2029-01-01'));
      expect(all('.days .day').length).toBe(366);
      expect(all('.months .mark').at(-1)?.title).toBe('December 2028');
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it('shows only the first day when to is before from', () => {
    update(() => {
      host.from.set('2026-12-10');
      host.to.set('2026-12-05');
    });
    expect(dayCells()).toEqual([['Th', '10']]);
    expect(texts('.months .mark')).toEqual(['December 2026']);
  });

  it('draws the today line only inside the range', () => {
    update(() => host.rows.set([ada([]), { id: 'ben', name: 'Ben', entries: [] }]));
    expect(cols(all('.today-line'))).toEqual(['14 / span 2', '14 / span 2']);
    expect(all('.days .day.today').map((day) => day.textContent)).toEqual(['Mo7']);

    update(() => {
      host.from.set('2026-12-01');
      host.to.set('2026-12-31');
      host.today.set('2027-01-05');
    });
    expect(all('.today-line').length).toBe(0);
    expect(all('.days .day.today').length).toBe(0);
  });

  it('makes absent and requested bars focusable images and hides the decoration', () => {
    update(() =>
      host.rows.set([
        ada([
          { from: '2026-12-14', to: '2026-12-15', state: 'absent' },
          { from: '2026-12-21', to: '2026-12-22', state: 'requested' },
        ]),
      ]),
    );
    const timeline: HTMLElement = fixture.nativeElement.querySelector('l8c-timeline');
    expect(timeline.getAttribute('role')).toBe('group');
    expect(timeline.getAttribute('aria-label')).toBe('Availability');

    for (const bar of [...bars('absent'), ...bars('requested')]) {
      expect(bar.getAttribute('role')).toBe('img');
      expect(bar.getAttribute('tabindex')).toBe('0');
      expect(bar.getAttribute('aria-label')).toMatch(/^Ada: (Absent|Requested), /);
    }
    for (const decoration of [
      ...bars('present'),
      ...all('.off'),
      ...all('.today-line'),
      ...all('.legend .swatch'),
    ]) {
      expect(decoration.getAttribute('aria-hidden')).toBe('true');
      expect(decoration.hasAttribute('tabindex')).toBe(false);
    }
  });

  it('hides the week and day cells from screen readers and keeps the period and the sort switch readable', () => {
    const cells = [...all('.weeks .week'), ...all('.days .day')];
    expect(cells.length).toBe(36);
    expect(cells.every((cell) => cell.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(all('.header-row').some((header) => header.hasAttribute('aria-hidden'))).toBe(false);
    expect(all('.sort')[0].closest('[aria-hidden]')).toBeNull();

    update(() => {
      host.level.set('months');
      host.from.set('2026-12-01');
      host.to.set('2027-11-30');
    });
    expect(all('.header-row.years')[0].hasAttribute('aria-hidden')).toBe(false);
    expect(all('.header-row.months')[0].hasAttribute('aria-hidden')).toBe(false);
  });

  it('scrolls a bar into view on keyboard focus only', () => {
    update(() => host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]));
    const bar = bars('absent')[0];
    const scrollIntoView = vi.fn();
    bar.scrollIntoView = scrollIntoView;
    const matches = vi.spyOn(bar, 'matches').mockReturnValue(true);

    bar.dispatchEvent(new FocusEvent('focus'));
    expect(matches).toHaveBeenCalledWith(':focus-visible');
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });

    matches.mockReturnValue(false);
    bar.dispatchEvent(new FocusEvent('focus'));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('focuses a bar without scrollIntoView', () => {
    update(() => host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]));
    const bar = bars('absent')[0];
    expect(() => bar.focus()).not.toThrow();
    expect(document.activeElement).toBe(bar);
  });

  it('makes the grid a focusable region only while it scrolls without a focusable bar', () => {
    const scroller = (): HTMLElement => all('.scroller')[0];
    const region = (): (string | null)[] => [
      scroller().getAttribute('tabindex'),
      scroller().getAttribute('role'),
      scroller().getAttribute('aria-label'),
    ];
    update(() => host.rows.set([ada([{ from: '2027-01-11', to: '2027-01-15', state: 'absent' }])]));
    expect(region()).toEqual([null, null, null]);

    update(() => {
      host.from.set('2026-12-01');
      host.to.set('2027-01-09');
    });
    expect(region()).toEqual(['0', 'region', 'Availability']);

    update(() => host.to.set('2027-01-11'));
    expect(region()).toEqual([null, null, null]);

    update(() => host.rows.set([]));
    expect(region()).toEqual(['0', 'region', 'Availability']);
  });

  it('shows the bar text as a tooltip on focus and closes it on Escape', () => {
    vi.useFakeTimers();
    try {
      update(() =>
        host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]),
      );
      const bar = bars('absent')[0];
      bar.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      vi.advanceTimersByTime(300);
      const tooltip = document.body.querySelector('.l8c-tooltip');
      expect(tooltip?.textContent).toBe('Ada: Absent, Mon 14 Dec 2026 to Fri 18 Dec 2026');
      expect(bar.hasAttribute('aria-describedby')).toBe(false);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(document.body.querySelector('.l8c-tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes the tooltip when the grid scrolls', () => {
    vi.useFakeTimers();
    try {
      update(() =>
        host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]),
      );
      bars('absent')[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      vi.advanceTimersByTime(300);
      expect(document.body.querySelector('.l8c-tooltip')).not.toBeNull();

      all('.scroller')[0].dispatchEvent(new Event('scroll'));
      expect(document.body.querySelector('.l8c-tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the legend, the hatch entry only while days are hatched', () => {
    expect(texts('.legend li')).toEqual([
      'Present',
      'Absent',
      'Requested',
      'Half day',
      'Weekend or public holiday',
      'Today',
    ]);

    update(() => {
      host.level.set('months');
      host.from.set('2026-12-01');
      host.to.set('2027-11-30');
    });
    expect(texts('.legend li')).not.toContain('Weekend or public holiday');

    update(() => host.showLegend.set(false));
    expect(all('.legend').length).toBe(0);
  });

  it('shows present in the legend only while present is drawn', () => {
    update(() => host.showPresent.set(false));
    expect(texts('.legend li')).toEqual([
      'Absent',
      'Requested',
      'Half day',
      'Weekend or public holiday',
      'Today',
    ]);
  });

  it('names months and weekdays in German', () => {
    update(() => {
      host.lang.set('de');
      host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-18', state: 'absent' }])]);
    });
    expect(texts('.months .mark')).toEqual(['Dezember 2026']);
    expect(dayCells()[0]).toEqual(['Di', '1']);
    expect(bars('absent')[0].getAttribute('aria-label')).toBe(
      'Ada: Absent, Mo 14 Dez 2026 to Fr 18 Dez 2026',
    );

    update(() => {
      host.level.set('weeks');
      host.weekShortLabel.set('KW');
      host.from.set('2026-12-01');
      host.to.set('2027-02-28');
    });
    expect(texts('.weeks .week')[0]).toBe('KW49');
    expect(texts('.months .mark')[2]).toBe('Februar 2027');
  });

  it('shows the empty label below the header without rows', () => {
    expect(texts('.empty')).toEqual(['No entries']);
    expect(all('.header-row').length).toBe(3);
    expect(all('.body .empty').length).toBe(0);

    update(() => host.rows.set([ada([])]));
    expect(all('.empty').length).toBe(0);
  });

  it('shows the name with its muted suffix and the full name as title', () => {
    update(() => host.rows.set([ada([], '(you)')]));
    const name = row().querySelector<HTMLElement>('.name');
    expect(name?.title).toBe('Ada (you)');
    expect(name?.querySelector('.suffix')?.textContent).toBe('(you)');
  });

  describe('column lines', () => {
    const lowestHeader = (): string => all('.body > .header-row')[0].classList[1];

    it('draws a line per day from the top of the day row on', () => {
      expect(lowestHeader()).toBe('days');
      expect(cols(all('.gridlines > span'))).toEqual(cols(all('.days .day')));
      expect(all('.gridlines')[0].getAttribute('aria-hidden')).toBe('true');
    });

    it('draws a line per week by weeks and per month by months', () => {
      update(() => {
        host.level.set('weeks');
        host.from.set('2026-12-01');
        host.to.set('2027-02-28');
      });
      expect(lowestHeader()).toBe('weeks');
      expect(cols(all('.gridlines > span'))).toEqual(cols(all('.weeks .week')));
      expect(all('.gridlines > span').length).toBe(13);

      update(() => {
        host.level.set('months');
        host.to.set('2027-11-30');
      });
      expect(lowestHeader()).toBe('months');
      expect(cols(all('.gridlines > span'))).toEqual(cols(all('.months .mark')));
      expect(all('.gridlines > span').length).toBe(12);
    });

    it('runs a month line through the week row where a month starts inside a week', () => {
      update(() => {
        host.level.set('weeks');
        host.from.set('2026-12-01');
        host.to.set('2027-02-28');
      });
      expect(cols(all('.weeks .month-line'))).toEqual(['64 / span 2']);
      expect(all('.weeks .month-line')[0].getAttribute('aria-hidden')).toBe('true');

      update(() => {
        host.level.set('days');
        host.from.set('2026-12-15');
        host.to.set('2027-01-15');
      });
      expect(cols(all('.weeks .month-line'))).toEqual(['36 / span 2']);

      update(() => {
        host.from.set('2026-12-01');
        host.to.set('2026-12-31');
      });
      expect(all('.month-line').length).toBe(0);
    });

    it('keeps the lines in the header without rows', () => {
      expect(all('.gridlines > span').length).toBe(31);
      expect(all('.body .row').length).toBe(0);
    });
  });

  describe('sorting', () => {
    const person = (id: string, name: string, extra: Partial<TimelineRow> = {}): TimelineRow => ({
      id,
      name,
      entries: [],
      ...extra,
    });
    const names = (): string[] => texts('.row .name-text');
    const sortSwitch = (): HTMLButtonElement => all('.sort')[0] as HTMLButtonElement;

    beforeEach(() => {
      update(() =>
        host.rows.set([
          person('kim', 'kim'),
          person('robin', 'Robin', { suffix: '(you)', pinned: true }),
          person('ben10', 'Ben 10'),
          person('emile', 'Émile'),
          person('ben9', 'ben 9'),
          person('ada', 'Ada'),
        ]),
      );
    });

    it('sorts by name A to Z by default: pinned rows first, case and accents aside, numbers by value', () => {
      expect(names()).toEqual(['Robin', 'Ada', 'ben 9', 'Ben 10', 'Émile', 'kim']);
    });

    it('sorts Z to A after a click on the switch and back, and reports the order', () => {
      sortSwitch().click();
      fixture.detectChanges();
      expect(names()).toEqual(['Robin', 'kim', 'Émile', 'Ben 10', 'ben 9', 'Ada']);
      expect(host.sort()).toBe('desc');

      sortSwitch().click();
      fixture.detectChanges();
      expect(names()).toEqual(['Robin', 'Ada', 'ben 9', 'Ben 10', 'Émile', 'kim']);
      expect(host.sort()).toBe('asc');
    });

    it('names the switch with the current order and offers the next one as title', () => {
      expect(sortSwitch().getAttribute('aria-label')).toBe('Sort names: A–Z');
      expect(sortSwitch().title).toBe('Sort names: Z–A');
      expect(sortSwitch().textContent?.trim()).toBe('A–Z');
      expect(sortSwitch().type).toBe('button');

      update(() => host.sort.set('desc'));
      expect(sortSwitch().getAttribute('aria-label')).toBe('Sort names: Z–A');
      expect(sortSwitch().title).toBe('Sort names: A–Z');
      expect(names()[1]).toBe('kim');
    });

    it('keeps pinned rows in their given order above the others', () => {
      update(() =>
        host.rows.set([
          person('b', 'Bea', { pinned: true }),
          person('c', 'Cem'),
          person('a', 'Ada', { pinned: true }),
        ]),
      );
      expect(names()).toEqual(['Bea', 'Ada', 'Cem']);
    });

    it('puts the switch in the corner of the lowest header row at every level', () => {
      expect(all('.sort').length).toBe(1);
      expect(sortSwitch().closest('.header-row')?.classList[1]).toBe('days');

      update(() => host.level.set('weeks'));
      expect(all('.sort').length).toBe(1);
      expect(sortSwitch().closest('.header-row')?.classList[1]).toBe('weeks');

      update(() => host.level.set('months'));
      expect(all('.sort').length).toBe(1);
      expect(sortSwitch().closest('.header-row')?.classList[1]).toBe('months');
    });

    it('keeps the given order and shows no switch with sortable off', () => {
      update(() => host.sortable.set(false));
      expect(all('.sort').length).toBe(0);
      expect(names()).toEqual(['kim', 'Robin', 'Ben 10', 'Émile', 'ben 9', 'Ada']);
    });
  });

  describe('measured width', () => {
    let resize: (width: number) => void;
    let observed: Element[];
    const disconnect = vi.fn();

    beforeEach(() => {
      observed = [];
      disconnect.mockClear();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
            resize = (width) => {
              callback([{ contentRect: { width } }]);
              fixture.detectChanges();
            };
          }
          observe = (target: Element) => observed.push(target);
          disconnect = disconnect;
        },
      );
      fixture = TestBed.createComponent(HostComponent);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    afterEach(() => vi.unstubAllGlobals());

    it('observes the timeline element', () => {
      expect(observed).toEqual([fixture.nativeElement.querySelector('l8c-timeline')]);
    });

    it('shares the width beside the name column and the focus ring room among the days', () => {
      update(() =>
        host.rows.set([ada([{ from: '2026-12-14', to: '2026-12-15', state: 'absent' }])]),
      );
      resize(184 + 31 * 38);
      expect(bars('absent')[0].textContent?.trim()).toBe('Absent');

      resize(184 + 31 * 38 - 1);
      expect(bars('absent')[0].textContent?.trim()).toBe('');
    });

    it('hatches by months from a measured 6px a day and runs present through below', () => {
      update(() => {
        host.rows.set([ada([])]);
        host.level.set('months');
        host.from.set('2026-12-01');
        host.to.set('2027-11-30');
      });
      resize(184 + 365 * 6);
      expect(all('.grid')[0].classList.contains('coarse')).toBe(false);
      expect(all('.off', row()).length).toBe(104);
      expect(texts('.legend li')).toContain('Weekend or public holiday');

      resize(184 + 365 * 6 - 1);
      expect(all('.grid')[0].classList.contains('coarse')).toBe(true);
      expect(all('.off', row()).length).toBe(0);
      expect(texts('.legend li')).not.toContain('Weekend or public holiday');
      expect(cols(bars('present'))).toEqual(['2 / 732']);
    });

    it('uses the fallback width while the timeline has no width', () => {
      update(() => {
        host.level.set('months');
        host.from.set('2026-12-01');
        host.to.set('2027-02-28');
      });
      resize(184 + 90 * 4);
      expect(all('.grid')[0].classList.contains('coarse')).toBe(true);

      resize(0);
      expect(all('.grid')[0].classList.contains('coarse')).toBe(false);
    });

    it('disconnects the observer when destroyed', () => {
      expect(disconnect).not.toHaveBeenCalled();
      fixture.destroy();
      expect(disconnect).toHaveBeenCalledTimes(1);
    });
  });

  describe('default today', () => {
    const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } })
      .process.env;

    const renderIn = (zone: string, now: () => Date): HTMLElement => {
      const zoneBefore = env['TZ'];
      env['TZ'] = zone;
      vi.useFakeTimers({ toFake: ['Date'], now: now() });
      try {
        const plain = TestBed.createComponent(L8cTimelineComponent);
        plain.detectChanges();
        return plain.nativeElement;
      } finally {
        vi.useRealTimers();
        if (zoneBefore === undefined) {
          delete env['TZ'];
        } else {
          env['TZ'] = zoneBefore;
        }
      }
    };
    const days = (root: HTMLElement): number => root.querySelectorAll('.days .day').length;
    const marked = (root: HTMLElement): (string | null)[] =>
      Array.from(root.querySelectorAll('.days .day.today')).map((day) => day.textContent);

    it('marks the local date just after local midnight', () => {
      const root = renderIn('Europe/Berlin', () => new Date(2026, 11, 1, 0, 30));
      expect(days(root)).toBe(31);
      expect(marked(root)).toEqual(['Tu1']);
    });

    it('marks the local date just before local midnight', () => {
      const root = renderIn('America/New_York', () => new Date(2026, 10, 30, 23, 30));
      expect(days(root)).toBe(30);
      expect(marked(root)).toEqual(['Mo30']);
    });

    it('keeps the date of creation when a bound today is cleared later', () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 23, 59, 30) });
      try {
        const plain = TestBed.createComponent(L8cTimelineComponent);
        plain.detectChanges();
        vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 30));
        plain.componentRef.setInput('today', '2026-06-15');
        plain.detectChanges();
        plain.componentRef.setInput('today', undefined);
        plain.detectChanges();

        const root: HTMLElement = plain.nativeElement;
        expect(root.querySelector('.months .mark')?.textContent?.trim()).toBe('December 2026');
        expect(marked(root)).toEqual(['Th31']);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('input validation', () => {
    it('sorts A to Z for an unknown sort, with one warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      update(() => {
        host.rows.set([
          { id: 'b', name: 'Bea', entries: [] },
          { id: 'a', name: 'Ada', entries: [] },
        ]);
        host.sort.set('up' as unknown as TimelineSort);
      });
      fixture.detectChanges();
      expect(texts('.row .name-text')).toEqual(['Ada', 'Bea']);
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
    });

    let warn: ReturnType<typeof vi.spyOn>;
    let plain: ComponentFixture<L8cTimelineComponent>;

    const set = (name: string, value: unknown): void => {
      plain.componentRef.setInput(name, value);
      plain.detectChanges();
    };
    const plainAll = (selector: string): HTMLElement[] =>
      Array.from(plain.nativeElement.querySelectorAll(selector));

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      plain = TestBed.createComponent(L8cTimelineComponent);
      plain.componentRef.setInput('today', '2026-12-07');
      plain.detectChanges();
    });

    afterEach(() => {
      warn.mockRestore();
    });

    it('falls back to days for an unknown level', () => {
      set('level', 'hours');
      expect(plain.componentInstance.level()).toBe('days');
      expect(plainAll('.days').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores an invalid from and to and shows the month of today', () => {
      set('from', '2026-13-01');
      set('to', 'soon');
      expect(plain.componentInstance.from()).toBeUndefined();
      expect(plainAll('.days .day').length).toBe(31);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('accepts a Date for from and today', () => {
      set('from', new Date(2026, 11, 14));
      expect(plain.componentInstance.from()).toBe('2026-12-14');
      expect(plainAll('.days .day').length).toBe(18);

      set('today', new Date(2026, 11, 15));
      expect(plain.componentInstance.today()).toBe('2026-12-15');
      expect(plainAll('.days .day.today').map((day) => day.textContent)).toEqual(['Tu15']);
      expect(warn).not.toHaveBeenCalled();
    });

    it('ignores an invalid today and marks the local date', () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 9, 12) });
      try {
        const created = TestBed.createComponent(L8cTimelineComponent);
        created.componentRef.setInput('today', 'soon');
        created.detectChanges();
        expect(created.componentInstance.today()).toBeUndefined();
        expect(
          Array.from<HTMLElement>(created.nativeElement.querySelectorAll('.days .day.today')).map(
            (day) => day.textContent,
          ),
        ).toEqual(['We9']);
        expect(warn).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('reads a locale as its language and falls back to English for others', () => {
      set('lang', 'de-DE');
      expect(plain.componentInstance.lang()).toBe('de');
      expect(warn).not.toHaveBeenCalled();

      set('lang', 'fr');
      expect(plain.componentInstance.lang()).toBe('en');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads the bare attribute and strings for the booleans', () => {
      set('showLegend', 'false');
      expect(plainAll('.legend').length).toBe(0);

      set('showLegend', '');
      expect(plainAll('.legend').length).toBe(1);

      set('showPresent', 'maybe');
      expect(plain.componentInstance.showPresent()).toBe(true);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads anything but an array of rows as no rows', () => {
      set('rows', 'Ada');
      expect(plain.componentInstance.rows()).toEqual([]);
      expect(plainAll('.empty').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores rows that are not objects, with one warning', () => {
      set('rows', ['Ada', ['Ben'], ada([])]);
      expect(plain.componentInstance.rows()).toEqual([ada([])]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('ignored rows that are not objects');
    });

    it('reads entries that are not an array as no entries, with one warning', () => {
      set('rows', [{ id: 'ada', name: 'Ada', entries: 'x' }]);
      expect(plain.componentInstance.rows()[0].entries).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('entries is not an array, using []');

      set('rows', [
        { id: 'ada', name: 'Ada', entries: null },
        { id: 'ben', name: 'Ben' },
      ]);
      expect(plain.componentInstance.rows().map((row) => row.entries)).toEqual([[], []]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('warns once per kind of problem in the rows', () => {
      const bad = { from: '2026-12-02', to: 'later', state: 'absent' } as const;
      set('rows', [
        'Ada',
        7,
        { id: 'ben', name: 'Ben', entries: {} },
        { id: 'cy', name: 'Cy', entries: 'x' },
        ada([bad, bad]),
      ]);
      expect(plain.componentInstance.rows().length).toBe(3);
      expect(warn).toHaveBeenCalledTimes(3);
      expect(warn.mock.calls[0][0]).toContain('ignored rows that are not objects');
      expect(warn.mock.calls[1][0]).toContain('entries is not an array, using []');
      expect(warn.mock.calls[2][0]).toContain('ignored entries without a valid from, to and state');
    });

    it('ignores entries without a valid from, to and state, with one warning', () => {
      set('rows', [
        ada([
          { from: '2026-12-14', to: '2026-12-15', state: 'absent' },
          { from: '2026-12-02', to: 'later', state: 'absent' },
          { from: '2026-12-09', to: '2026-12-08', state: 'absent' },
          { from: '2026-12-21', to: '2026-12-22', state: 'away' as TimelineEntry['state'] },
        ]),
      ]);
      expect(plain.componentInstance.rows()[0].entries.length).toBe(1);
      expect(plainAll('.bar[data-state="absent"]').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores closed days without an ISO date', () => {
      set('closedDays', [{ date: '2026-12-24' }, { date: 'someday' }]);
      expect(plain.componentInstance.closedDays()).toEqual([{ date: '2026-12-24' }]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads a number label as text and falls back to the default for other values', () => {
      set('absentLabel', { text: 'Away' });
      set('weekShortLabel', 7);
      expect(plain.componentInstance.absentLabel()).toBe('Absent');
      expect(plain.componentInstance.weekShortLabel()).toBe('7');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
