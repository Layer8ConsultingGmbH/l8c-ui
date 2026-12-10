import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTimelineComponent } from './timeline.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';
import { TimelineEntry, TimelineLevel, TimelineRow, TimelineSort } from './timeline.model';

type Period = readonly [level: TimelineLevel, from: string, to: string];

const QUARTER_BY_WEEKS: Period = ['weeks', '2026-12-01', '2027-02-28'];
const YEAR_BY_MONTHS: Period = ['months', '2026-12-01', '2027-11-30'];

const person = (id: string, name: string, extra: Partial<TimelineRow> = {}): TimelineRow => ({
  id,
  name,
  entries: [],
  ...extra,
});
const ada = (entries: TimelineEntry[], suffix?: string): TimelineRow =>
  person('ada', 'Ada', { suffix, entries });
const absent = (from: string, to: string): TimelineRow => ada([{ from, to, state: 'absent' }]);

const LEGEND = ['Present', 'Absent', 'Requested', 'Half day', 'Weekend or public holiday', 'Today'];

describe('L8cTimelineComponent', () => {
  const warn = spyOnConsoleWarn();
  let fixture: ComponentFixture<L8cTimelineComponent>;

  const all = (selector: string, root: ParentNode = fixture.nativeElement): HTMLElement[] =>
    Array.from(root.querySelectorAll<HTMLElement>(selector));
  const texts = (selector: string): string[] =>
    all(selector).map((element) => element.textContent?.trim() ?? '');
  const row = (index = 0): HTMLElement => all('.row')[index];
  const bars = (state: string, index = 0): HTMLElement[] =>
    all(`.bar[data-state="${state}"]`, row(index));
  const cols = (elements: HTMLElement[]): string[] =>
    elements.map((element) => element.style.gridColumn);
  const names = (elements: HTMLElement[]): (string | null)[] =>
    elements.map((element) => element.getAttribute('aria-label'));
  const dayCells = (): string[][] =>
    all('.days .day').map((cell) => all('span', cell).map((part) => part.textContent ?? ''));
  const headerRows = (): string[] => all('.header-row').map((header) => header.classList[1]);
  const tooltip = (): Element | null => document.body.querySelector('.l8c-tooltip');

  const set = (inputs: Record<string, unknown>): void => {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  };
  const read = (name: string): unknown =>
    (fixture.componentInstance as unknown as Record<string, () => unknown>)[name]();
  const create = (inputs: Record<string, unknown> = { today: '2026-12-07' }): void => {
    fixture = TestBed.createComponent(L8cTimelineComponent);
    set(inputs);
  };
  const show = ([level, from, to]: Period): void => set({ level, from, to });
  const showRows = (...rows: TimelineRow[]): void => set({ rows });
  const openTooltipOf = (bar: HTMLElement): void => {
    vi.useFakeTimers();
    bar.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(300);
  };

  beforeEach(() => create());

  afterEach(() => {
    vi.useRealTimers();
    document.body.querySelectorAll('.l8c-tooltip').forEach((element) => element.remove());
  });

  it('shows the month of today by default', () => {
    expect(dayCells().length).toBe(31);
    expect(dayCells()[0]).toEqual(['Tu', '1']);
    expect(dayCells()[30]).toEqual(['Th', '31']);
    expect(texts('.months .mark')).toEqual(['December 2026']);
  });

  it('shows month, week and day rows by days', () => {
    expect(headerRows()).toEqual(['months', 'weeks', 'days']);
    expect(texts('.weeks .week')).toEqual(['Week 49', 'Week 50', 'Week 51', 'Week 52', 'Week 53']);
  });

  it('shows month and week rows by weeks', () => {
    show(QUARTER_BY_WEEKS);
    expect(headerRows()).toEqual(['months', 'weeks']);
    expect(texts('.months .mark')).toEqual(['December 2026', 'January 2027', 'February 2027']);
    expect(texts('.weeks .week').slice(0, 3)).toEqual(['W49', 'W50', 'W51']);
    expect(texts('.weeks .week').at(-1)).toBe('W8');
  });

  it('shows year and month rows by months', () => {
    show(YEAR_BY_MONTHS);
    expect(headerRows()).toEqual(['years', 'months']);
    expect(texts('.years .mark')).toEqual(['2026', '2027']);
    expect(texts('.months .mark').slice(0, 3)).toEqual(['Dec', 'Jan', 'Feb']);
    expect(all('.months .mark')[0].title).toBe('December 2026');
  });

  it('numbers the weeks by ISO 8601 across a year change', () => {
    show(['weeks', '2026-12-21', '2027-01-17']);
    expect(texts('.weeks .week')).toEqual(['W52', 'W53', 'W1', 'W2']);
    expect(all('.weeks .week')[1].title).toBe('Week 53');
  });

  it.each<[name: string, period: Period, label: string]>([
    ['by weeks from 84px', ['weeks', '2026-12-22', '2027-03-21'], 'Dec 2026'],
    ['by weeks from 44px', ['weeks', '2026-12-27', '2027-03-26'], 'Dec'],
    ['by weeks below 44px', ['weeks', '2026-12-28', '2027-03-27'], ''],
    ['by months below 40px', ['months', '2026-12-24', '2027-12-24'], 'D'],
  ])('shortens the label of a narrow first month %s', (_name, period, label) => {
    show(period);
    expect(texts('.months .mark')[0]).toBe(label);
  });

  it.each([
    { name: 'the short label from 34px', to: '2026-12-29', label: 'W53' },
    { name: 'nothing below 34px', to: '2026-12-28', label: '' },
  ])('shows $name for a narrow last week by days', ({ to, label }) => {
    show(['days', '2026-12-01', to]);
    expect(texts('.weeks .week').at(-1)).toBe(label);
  });

  it('needs more room for a longer short week label', () => {
    show(['weeks', '2026-12-03', '2027-03-02']);
    expect(texts('.weeks .week')[0]).toBe('W49');

    set({ weekShortLabel: 'KW' });
    expect(texts('.weeks .week')[0]).toBe('');
    expect(texts('.weeks .week')[1]).toBe('KW50');
  });

  it('needs more room for a longer week label', () => {
    set({ weekLabel: 'Kalenderwoche', weekShortLabel: 'KW' });
    expect(texts('.weeks .week').slice(0, 4)).toEqual(
      [49, 50, 51, 52].map((week) => `Kalenderwoche ${week}`),
    );
    expect(texts('.weeks .week')[4]).toBe('KW53');
  });

  it('places the bars on their half-day columns and names an absence with its days', () => {
    showRows(absent('2026-12-11', '2026-12-15'));
    expect(cols(bars('absent'))).toEqual(['22 / 32']);
    expect(names(bars('absent'))).toEqual(['Ada: Absent, Fri 11 Dec 2026 to Tue 15 Dec 2026']);
    expect(cols(bars('present'))).toEqual(['2 / 10', '14 / 22', '32 / 38', '42 / 52', '56 / 64']);
  });

  it('notes a start and an end at noon in the name of a bar', () => {
    showRows(
      ada([
        {
          from: '2026-12-14',
          to: '2026-12-18',
          state: 'absent',
          startsAtNoon: true,
          endsAtNoon: true,
        },
        { from: '2026-12-03', to: '2026-12-03', state: 'requested', startsAtNoon: true },
        { from: '2026-12-09', to: '2026-12-09', state: 'requested', endsAtNoon: true },
      ]),
    );
    expect(cols(bars('absent'))).toEqual(['29 / 37']);
    expect(names(bars('absent'))).toEqual([
      'Ada: Absent, Mon 14 Dec 2026 (from noon) to Fri 18 Dec 2026 (until noon)',
    ]);
    expect(cols(bars('requested'))).toEqual(['7 / 8', '18 / 19']);
    expect(names(bars('requested'))).toEqual([
      'Ada: Requested, Thu 03 Dec 2026 (from noon)',
      'Ada: Requested, Wed 09 Dec 2026 (until noon)',
    ]);
  });

  it('continues a bar across a weekend that ends the range', () => {
    show(['days', '2027-01-25', '2027-01-31']);
    showRows(absent('2027-01-27', '2027-02-05'));
    expect(cols(bars('absent'))).toEqual(['6 / 16']);
    expect(names(bars('absent'))).toEqual(['Ada: Absent, Wed 27 Jan 2027 to Sun 31 Jan 2027']);
  });

  it('treats closed days like weekends: hatched, named, absences continue across', () => {
    set({ closedDays: [{ date: '2026-12-24', label: 'Closing day' }] });
    showRows(
      ada([]),
      person('ben', 'Ben', {
        entries: [
          { from: '2026-12-23', to: '2026-12-23', state: 'absent' },
          { from: '2026-12-25', to: '2026-12-25', state: 'absent' },
        ],
      }),
    );
    expect(cols(bars('present'))).toContain('42 / 48');
    expect(cols(bars('absent', 1))).toEqual(['46 / 52']);
    expect(all('.off', row()).length).toBe(9);
    const closed = all('.off', row()).find((off) => off.style.gridColumn === '48 / span 2');
    expect(closed?.title).toBe('Closing day');
    const header = all('.days .day')[23];
    expect(header.classList.contains('closed')).toBe(true);
    expect(header.title).toBe('Closing day');
  });

  it('draws no present bars with showPresent off', () => {
    set({ showPresent: false });
    showRows(absent('2026-12-14', '2026-12-18'));
    expect(bars('present').length).toBe(0);
    expect(cols(bars('absent'))).toEqual(['28 / 38']);
  });

  it('runs present through weekends only below 6px a day', () => {
    showRows(ada([]));
    expect(bars('present').length).toBe(5);
    expect(all('.off', row()).length).toBe(8);

    show(YEAR_BY_MONTHS);
    expect(cols(bars('present'))).toEqual(['2 / 732']);
    expect(all('.off', row()).length).toBe(0);
    expect(all('.grid')[0].classList.contains('coarse')).toBe(true);
  });

  it('sets the grid min width per detail, with room for the focus ring at both ends', () => {
    const grid = (): HTMLElement => all('.grid')[0];
    expect(grid().style.minWidth).toBe('990px');
    expect(grid().style.getPropertyValue('--_columns')).toBe('180px repeat(62, minmax(0, 1fr))');

    show(QUARTER_BY_WEEKS);
    expect(grid().style.minWidth).toBe('904px');

    show(YEAR_BY_MONTHS);
    expect(grid().style.minWidth).toBe('914px');
  });

  it('labels absent and requested bars from 76px on', () => {
    showRows(
      ada([
        { from: '2026-12-14', to: '2026-12-18', state: 'absent' },
        { from: '2026-12-03', to: '2026-12-03', state: 'requested' },
        { from: '2026-12-21', to: '2026-12-23', state: 'requested' },
      ]),
    );
    expect(bars('absent')[0].textContent?.trim()).toBe('Absent');
    expect(bars('requested').map((bar) => bar.textContent?.trim())).toEqual(['', 'Requested']);
  });

  it('cuts a range longer than 366 days with one warning per range', () => {
    show(['months', '2026-01-01', '2027-12-31']);
    set({ today: '2026-12-08' });
    expect(all('.months .mark').length).toBe(13);
    expect(all('.months .mark').at(-1)?.title).toBe('January 2027');
    expect(texts('.months .mark').at(-1)).toBe('');
    expect(texts('.years .mark').at(-1)).toBe('');
    expect(warn).toHaveBeenCalledTimes(1);

    set({ to: '2028-01-31' });
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('keeps 366 days and cuts from the 367th', () => {
    show(['days', '2028-01-01', '2028-12-31']);
    expect(all('.days .day').length).toBe(366);
    expect(warn).not.toHaveBeenCalled();

    set({ to: '2029-01-01' });
    expect(all('.days .day').length).toBe(366);
    expect(all('.months .mark').at(-1)?.title).toBe('December 2028');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('shows only the first day when to is before from', () => {
    show(['days', '2026-12-10', '2026-12-05']);
    expect(dayCells()).toEqual([['Th', '10']]);
    expect(texts('.months .mark')).toEqual(['December 2026']);
  });

  it('draws the today line only inside the range', () => {
    showRows(ada([]), person('ben', 'Ben'));
    expect(cols(all('.today-line'))).toEqual(['14 / span 2', '14 / span 2']);
    expect(all('.days .day.today').map((day) => day.textContent)).toEqual(['Mo7']);

    show(['days', '2026-12-01', '2026-12-31']);
    set({ today: '2027-01-05' });
    expect(all('.today-line').length).toBe(0);
    expect(all('.days .day.today').length).toBe(0);
  });

  it('makes absent and requested bars focusable images and hides the decoration', () => {
    showRows(
      ada([
        { from: '2026-12-14', to: '2026-12-15', state: 'absent' },
        { from: '2026-12-21', to: '2026-12-22', state: 'requested' },
      ]),
    );
    const timeline: HTMLElement = fixture.nativeElement;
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

    show(YEAR_BY_MONTHS);
    expect(all('.header-row.years')[0].hasAttribute('aria-hidden')).toBe(false);
    expect(all('.header-row.months')[0].hasAttribute('aria-hidden')).toBe(false);
  });

  it('scrolls a bar into view on keyboard focus only', () => {
    showRows(absent('2026-12-14', '2026-12-18'));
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
    showRows(absent('2026-12-14', '2026-12-18'));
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
    showRows(absent('2027-01-11', '2027-01-15'));
    expect(region()).toEqual([null, null, null]);

    show(['days', '2026-12-01', '2027-01-09']);
    expect(region()).toEqual(['0', 'region', 'Availability']);

    set({ to: '2027-01-11' });
    expect(region()).toEqual([null, null, null]);

    showRows();
    expect(region()).toEqual(['0', 'region', 'Availability']);
  });

  it('shows the bar text as a tooltip on focus and closes it on Escape', () => {
    showRows(absent('2026-12-14', '2026-12-18'));
    const bar = bars('absent')[0];
    openTooltipOf(bar);
    expect(tooltip()?.textContent).toBe('Ada: Absent, Mon 14 Dec 2026 to Fri 18 Dec 2026');
    expect(bar.hasAttribute('aria-describedby')).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tooltip()).toBeNull();
  });

  it('closes the tooltip when the grid scrolls', () => {
    showRows(absent('2026-12-14', '2026-12-18'));
    openTooltipOf(bars('absent')[0]);
    expect(tooltip()).not.toBeNull();

    all('.scroller')[0].dispatchEvent(new Event('scroll'));
    expect(tooltip()).toBeNull();
  });

  it('shows the legend, the hatch entry only while days are hatched', () => {
    expect(texts('.legend li')).toEqual(LEGEND);

    show(YEAR_BY_MONTHS);
    expect(texts('.legend li')).not.toContain('Weekend or public holiday');

    set({ showLegend: false });
    expect(all('.legend').length).toBe(0);
  });

  it('shows present in the legend only while present is drawn', () => {
    set({ showPresent: false });
    expect(texts('.legend li')).toEqual(LEGEND.slice(1));
  });

  it('names months and weekdays in German', () => {
    set({ lang: 'de' });
    showRows(absent('2026-12-14', '2026-12-18'));
    expect(texts('.months .mark')).toEqual(['Dezember 2026']);
    expect(dayCells()[0]).toEqual(['Di', '1']);
    expect(names(bars('absent'))).toEqual(['Ada: Absent, Mo 14 Dez 2026 to Fr 18 Dez 2026']);

    set({ weekShortLabel: 'KW' });
    show(QUARTER_BY_WEEKS);
    expect(texts('.weeks .week')[0]).toBe('KW49');
    expect(texts('.months .mark')[2]).toBe('Februar 2027');
  });

  it('shows the empty label below the header without rows', () => {
    expect(texts('.empty')).toEqual(['No entries']);
    expect(all('.header-row').length).toBe(3);
    expect(all('.body .empty').length).toBe(0);

    showRows(ada([]));
    expect(all('.empty').length).toBe(0);
  });

  it('shows the name with its muted suffix and the full name as title', () => {
    showRows(ada([], '(you)'));
    const name = row().querySelector<HTMLElement>('.name');
    expect(name?.title).toBe('Ada (you)');
    expect(name?.querySelector('.suffix')?.textContent).toBe('(you)');
  });

  describe('column lines', () => {
    const lowestHeader = (): string => all('.body > .header-row')[0].classList[1];
    const lineCols = (): string[] => cols(all('.gridlines > span'));

    it('draws a line per day from the top of the day row on', () => {
      expect(lowestHeader()).toBe('days');
      expect(lineCols()).toEqual(cols(all('.days .day')));
      expect(all('.gridlines')[0].getAttribute('aria-hidden')).toBe('true');
    });

    it('draws a line per week by weeks and per month by months', () => {
      show(QUARTER_BY_WEEKS);
      expect(lowestHeader()).toBe('weeks');
      expect(lineCols()).toEqual(cols(all('.weeks .week')));
      expect(lineCols().length).toBe(13);

      show(YEAR_BY_MONTHS);
      expect(lowestHeader()).toBe('months');
      expect(lineCols()).toEqual(cols(all('.months .mark')));
      expect(lineCols().length).toBe(12);
    });

    it('runs a month line through the week row where a month starts inside a week', () => {
      show(QUARTER_BY_WEEKS);
      expect(cols(all('.weeks .month-line'))).toEqual(['64 / span 2']);
      expect(all('.weeks .month-line')[0].getAttribute('aria-hidden')).toBe('true');

      show(['days', '2026-12-15', '2027-01-15']);
      expect(cols(all('.weeks .month-line'))).toEqual(['36 / span 2']);

      show(['days', '2026-12-01', '2026-12-31']);
      expect(all('.month-line').length).toBe(0);
    });

    it('keeps the lines in the header without rows', () => {
      expect(lineCols().length).toBe(31);
      expect(all('.body .row').length).toBe(0);
    });
  });

  describe('sorting', () => {
    const rowNames = (): string[] => texts('.row .name-text');
    const sortSwitch = (): HTMLButtonElement => all('.sort')[0] as HTMLButtonElement;
    const clickSwitch = (): void => {
      sortSwitch().click();
      fixture.detectChanges();
    };

    beforeEach(() => {
      showRows(
        person('kim', 'kim'),
        person('robin', 'Robin', { suffix: '(you)', pinned: true }),
        person('ben10', 'Ben 10'),
        person('emile', 'Émile'),
        person('ben9', 'ben 9'),
        person('ada', 'Ada'),
      );
    });

    it('sorts by name A to Z by default: pinned rows first, case and accents aside, numbers by value', () => {
      expect(rowNames()).toEqual(['Robin', 'Ada', 'ben 9', 'Ben 10', 'Émile', 'kim']);
    });

    it('sorts Z to A after a click on the switch and back, and reports the order', () => {
      clickSwitch();
      expect(rowNames()).toEqual(['Robin', 'kim', 'Émile', 'Ben 10', 'ben 9', 'Ada']);
      expect(read('sort')).toBe('desc');

      clickSwitch();
      expect(rowNames()).toEqual(['Robin', 'Ada', 'ben 9', 'Ben 10', 'Émile', 'kim']);
      expect(read('sort')).toBe('asc');
    });

    it('names the switch with the current order and offers the next one as title', () => {
      expect(sortSwitch().getAttribute('aria-label')).toBe('Sort names: A–Z');
      expect(sortSwitch().title).toBe('Sort names: Z–A');
      expect(sortSwitch().textContent?.trim()).toBe('A–Z');
      expect(sortSwitch().type).toBe('button');

      set({ sort: 'desc' });
      expect(sortSwitch().getAttribute('aria-label')).toBe('Sort names: Z–A');
      expect(sortSwitch().title).toBe('Sort names: A–Z');
      expect(rowNames()[1]).toBe('kim');
    });

    it('keeps pinned rows in their given order above the others', () => {
      showRows(
        person('b', 'Bea', { pinned: true }),
        person('c', 'Cem'),
        person('a', 'Ada', { pinned: true }),
      );
      expect(rowNames()).toEqual(['Bea', 'Ada', 'Cem']);
    });

    it.each(['days', 'weeks', 'months'] as const)(
      'puts the switch in the corner of the lowest header row by %s',
      (level) => {
        set({ level: level });
        expect(all('.sort').length).toBe(1);
        expect(sortSwitch().closest('.header-row')?.classList[1]).toBe(level);
      },
    );

    it('keeps the given order and shows no switch with sortable off', () => {
      set({ sortable: false });
      expect(all('.sort').length).toBe(0);
      expect(rowNames()).toEqual(['kim', 'Robin', 'Ben 10', 'Émile', 'ben 9', 'Ada']);
    });

    it('sorts A to Z for an unknown sort, with one warning', () => {
      set({ sort: 'up' as unknown as TimelineSort });
      expect(rowNames()).toEqual(['Robin', 'Ada', 'ben 9', 'Ben 10', 'Émile', 'kim']);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('measured width', () => {
    const NAMES_AND_INSETS = 184;
    let resize: (width: number) => void;
    let observed: Element[];
    const disconnect = vi.fn();
    const coarse = (): boolean => all('.grid')[0].classList.contains('coarse');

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
      create();
    });

    afterEach(() => vi.unstubAllGlobals());

    it('observes the timeline element', () => {
      expect(observed).toEqual([fixture.nativeElement]);
    });

    it('shares the width beside the name column and the focus ring room among the days', () => {
      showRows(absent('2026-12-14', '2026-12-15'));
      resize(NAMES_AND_INSETS + 31 * 38);
      expect(bars('absent')[0].textContent?.trim()).toBe('Absent');

      resize(NAMES_AND_INSETS + 31 * 38 - 1);
      expect(bars('absent')[0].textContent?.trim()).toBe('');
    });

    it('hatches by months from a measured 6px a day and runs present through below', () => {
      showRows(ada([]));
      show(YEAR_BY_MONTHS);
      resize(NAMES_AND_INSETS + 365 * 6);
      expect(coarse()).toBe(false);
      expect(all('.off', row()).length).toBe(104);
      expect(texts('.legend li')).toContain('Weekend or public holiday');

      resize(NAMES_AND_INSETS + 365 * 6 - 1);
      expect(coarse()).toBe(true);
      expect(all('.off', row()).length).toBe(0);
      expect(texts('.legend li')).not.toContain('Weekend or public holiday');
      expect(cols(bars('present'))).toEqual(['2 / 732']);
    });

    it('uses the fallback width while the timeline has no width', () => {
      show(['months', '2026-12-01', '2027-02-28']);
      resize(NAMES_AND_INSETS + 90 * 4);
      expect(coarse()).toBe(true);

      resize(0);
      expect(coarse()).toBe(false);
    });

    it('disconnects the observer when destroyed', () => {
      expect(disconnect).not.toHaveBeenCalled();
      fixture.destroy();
      expect(disconnect).toHaveBeenCalledTimes(1);
    });
  });

  describe('without a bound today', () => {
    afterEach(() => vi.unstubAllEnvs());

    const createAt = (now: Date, inputs: Record<string, unknown> = {}): void => {
      vi.useFakeTimers({ toFake: ['Date'], now });
      create(inputs);
    };
    const marked = (): (string | null)[] => all('.days .day.today').map((day) => day.textContent);

    it.each([
      { name: 'after', zone: 'Europe/Berlin', now: '2026-12-01T00:30', days: 31, day: 'Tu1' },
      { name: 'before', zone: 'America/New_York', now: '2026-11-30T23:30', days: 30, day: 'Mo30' },
    ])('marks the local date just $name local midnight', ({ zone, now, days, day }) => {
      vi.stubEnv('TZ', zone);
      createAt(new Date(now));
      expect(all('.days .day').length).toBe(days);
      expect(marked()).toEqual([day]);
    });

    it('keeps the date of creation when a bound today is cleared later', () => {
      createAt(new Date(2026, 11, 31, 23, 59, 30));
      vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 30));
      set({ today: '2026-06-15' });
      set({ today: undefined });

      expect(texts('.months .mark')).toEqual(['December 2026']);
      expect(marked()).toEqual(['Th31']);
    });

    it('ignores an invalid today with a warning and marks the local date', () => {
      createAt(new Date(2026, 11, 9, 12), { today: 'soon' });
      expect(read('today')).toBeUndefined();
      expect(marked()).toEqual(['We9']);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('input validation', () => {
    type Row = [name: string, input: string, value: unknown, is: unknown, warnings: number];

    it.each<Row>([
      ['falls back to days for an unknown level', 'level', 'hours', 'days', 1],
      ['ignores an invalid from', 'from', '2026-13-01', undefined, 1],
      ['ignores an invalid to', 'to', 'soon', undefined, 1],
      ['reads a locale as its language', 'lang', 'de-DE', 'de', 0],
      ['reads an empty language as English', 'lang', '', 'en', 0],
      ['falls back to English for another language', 'lang', 'fr', 'en', 1],
      ['falls back to English for a language that is no text', 'lang', 7, 'en', 1],
      ['reads the text false as a boolean', 'showLegend', 'false', false, 0],
      ['reads the bare attribute as true', 'showLegend', '', true, 0],
      ['keeps the default for a boolean of other text', 'showPresent', 'maybe', true, 1],
      ['reads anything but an array of rows as no rows', 'rows', 'Ada', [], 1],
      ['keeps the default label for an object', 'absentLabel', { text: 'Away' }, 'Absent', 1],
      ['reads a number label as text', 'weekShortLabel', 7, '7', 0],
      [
        'ignores closed days without an ISO date',
        'closedDays',
        [{ date: '2026-12-24' }, { date: 'someday' }],
        [{ date: '2026-12-24' }],
        1,
      ],
    ])('%s', (_name, input, value, is, warnings) => {
      set({ [input]: value });
      expect(read(input)).toEqual(is);
      expect(warn).toHaveBeenCalledTimes(warnings);
    });

    it('accepts a Date for from and today and shows what the inputs say', () => {
      set({ from: new Date(2026, 11, 14), today: new Date(2026, 11, 15), showLegend: 'false' });
      expect([read('from'), read('today')]).toEqual(['2026-12-14', '2026-12-15']);
      expect(all('.days .day').length).toBe(18);
      expect(all('.days .day.today').map((day) => day.textContent)).toEqual(['Tu15']);
      expect(all('.legend').length).toBe(0);
      expect(warn).not.toHaveBeenCalled();
    });

    const valid: TimelineEntry = { from: '2026-12-14', to: '2026-12-15', state: 'absent' };
    const untilLater = { from: '2026-12-02', to: 'later', state: 'absent' } as TimelineEntry;
    const NOT_OBJECTS = 'ignored rows that are not objects';
    const NOT_AN_ARRAY = 'entries is not an array, using []';
    const INVALID_ENTRIES = 'ignored entries without a valid from, to and state';

    it.each<[name: string, rows: unknown[], is: TimelineRow[], reasons: string[]]>([
      ['ignores rows that are not objects', ['Ada', ['Ben'], ada([])], [ada([])], [NOT_OBJECTS]],
      [
        'reads entries that are not an array as no entries',
        [{ id: 'ada', name: 'Ada', entries: 'x' }],
        [ada([])],
        [NOT_AN_ARRAY],
      ],
      [
        'reads missing entries as no entries without a warning',
        [
          { id: 'ada', name: 'Ada', entries: null },
          { id: 'ben', name: 'Ben' },
        ],
        [ada([]), person('ben', 'Ben')],
        [],
      ],
      [
        'ignores entries without a valid from, to and state',
        [
          ada([
            valid,
            untilLater,
            { from: '2026-12-09', to: '2026-12-08', state: 'absent' },
            { from: '2026-12-21', to: '2026-12-22', state: 'away' as TimelineEntry['state'] },
          ]),
        ],
        [ada([valid])],
        [INVALID_ENTRIES],
      ],
      [
        'warns once per kind of problem in the rows',
        [
          'Ada',
          7,
          person('ben', 'Ben', { entries: {} as [] }),
          person('cy', 'Cy', { entries: 'x' as unknown as [] }),
          ada([untilLater, untilLater]),
        ],
        [person('ben', 'Ben'), person('cy', 'Cy'), ada([])],
        [NOT_OBJECTS, NOT_AN_ARRAY, INVALID_ENTRIES],
      ],
    ])('%s', (_name, rows, is, reasons) => {
      set({ rows });
      expect(read('rows')).toEqual(is);
      expect(warn.mock.calls.length).toBe(reasons.length);
      reasons.forEach((reason, call) => expect(warn.mock.calls[call][0]).toContain(reason));
    });
  });
});
