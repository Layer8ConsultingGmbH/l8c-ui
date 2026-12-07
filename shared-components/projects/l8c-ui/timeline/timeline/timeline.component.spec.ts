import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTimelineComponent } from './timeline.component';
import { isoWeek, utcDate } from './timeline-dates';
import { TimelineClosedDay, TimelineEntry, TimelineLevel, TimelineRow } from './timeline.model';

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
      [weekShortLabel]="weekShortLabel()"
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
  weekShortLabel = signal('W');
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

  it('cuts a range longer than 366 days with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    update(() => {
      host.level.set('months');
      host.from.set('2026-01-01');
      host.to.set('2027-12-31');
    });
    update(() => host.showLegend.set(false));
    expect(all('.months .mark').length).toBe(13);
    expect(all('.months .mark').at(-1)?.title).toBe('January 2027');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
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

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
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

    update(() => host.rows.set([ada([])]));
    expect(all('.empty').length).toBe(0);
  });

  it('shows the name with its muted suffix and the full name as title', () => {
    update(() => host.rows.set([ada([], '(you)')]));
    const name = row().querySelector<HTMLElement>('.name');
    expect(name?.title).toBe('Ada (you)');
    expect(name?.querySelector('.suffix')?.textContent).toBe('(you)');
  });

  describe('input validation', () => {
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
      expect(warn).not.toHaveBeenCalled();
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

    it('falls back to the default text for a label that is no string', () => {
      set('absentLabel', { text: 'Away' });
      set('weekShortLabel', 7);
      expect(plain.componentInstance.absentLabel()).toBe('Absent');
      expect(plain.componentInstance.weekShortLabel()).toBe('7');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
