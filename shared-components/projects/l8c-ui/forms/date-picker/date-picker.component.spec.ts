import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { L8cDatePickerComponent } from './date-picker.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cDatePickerComponent, ReactiveFormsModule],
  template: `
    <l8c-date-picker
      [label]="'Due date'"
      [lang]="lang()"
      [min]="min()"
      [max]="max()"
      [today]="today()"
      [todayLabel]="'Heute'"
      [clearLabel]="'Leeren'"
      [width]="width()"
      [formControl]="control"
    />
  `,
})
class HostComponent {
  control = new FormControl('2026-03-07', { nonNullable: true });
  lang = signal('en');
  min = signal<string | Date | undefined>(undefined);
  max = signal<string | Date | undefined>(undefined);
  today = signal<string | undefined>(undefined);
  width = signal<number | string>(260);
}

describe('L8cDatePickerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const field = (): HTMLButtonElement => fixture.nativeElement.querySelector('.picker-field');
  const panel = (): HTMLElement | null => fixture.nativeElement.querySelector('.picker-panel');
  const title = (): string =>
    fixture.nativeElement.querySelector('.title-button, .title-text').textContent.trim();
  const day = (iso: string): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector(`[data-date="${iso}"]`);
  const click = (element: HTMLElement) => {
    element.click();
    fixture.detectChanges();
  };
  const openCalendar = () => click(field());
  const keyOn = (selector: string, key: string, init: KeyboardEventInit = {}) => {
    fixture.nativeElement
      .querySelector(selector)
      .dispatchEvent(
        new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init }),
      );
    fixture.detectChanges();
  };
  const keyOnGrid = (key: string, init: KeyboardEventInit = {}) =>
    keyOn('.calendar-grid', key, init);
  const markedToday = (): (string | null)[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.day.today')).map((cell) =>
      cell.getAttribute('data-date'),
    );
  const openOnToday = (now: string, today?: string) => {
    vi.stubEnv('TZ', 'Pacific/Kiritimati');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) });
    host.control.setValue('');
    host.today.set(today);
    fixture.detectChanges();
    openCalendar();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('shows the value in the platform notation and is labelled', () => {
    expect(field().textContent?.trim()).toBe('07 Mar 2026');
    expect(fixture.nativeElement.querySelector('label').getAttribute('for')).toBe(field().id);

    host.control.setValue('2026-10-07');
    host.lang.set('de');
    fixture.detectChanges();
    expect(field().textContent?.trim()).toBe('07 Okt 2026');
  });

  it('shows its value in the size of input and select values, its label in the label size', () => {
    expect(getComputedStyle(field()).fontSize).toContain('--font-size-base');
    expect(getComputedStyle(fixture.nativeElement.querySelector('label')).fontSize).toContain(
      '--font-size-sm',
    );
  });

  it('lifts the calendar into the top layer and places it in viewport coordinates', async () => {
    const show = vi.fn();
    HTMLElement.prototype.showPopover = show;
    openCalendar();
    await fixture.whenStable();

    expect(panel()!.getAttribute('popover')).toBe('manual');
    expect(show).toHaveBeenCalledTimes(1);
    expect(panel()!.style.top).toMatch(/px$/);
    expect(panel()!.style.left).toMatch(/px$/);
    expect(panel()!.dataset['placement']).toBe('below');
  });

  it('makes the calendar as wide as the field, from 236px to 284px', async () => {
    vi.spyOn(field(), 'getBoundingClientRect').mockReturnValue({ width: 250 } as DOMRect);
    openCalendar();
    await fixture.whenStable();

    expect(panel()!.style.width).toBe('250px');
    const style = getComputedStyle(panel()!);
    expect(style.minWidth).toBe('236px');
    expect(style.maxWidth).toBe('284px');
  });

  it('opens the calendar on the selected month with the selected day marked and weeks starting on Monday', () => {
    openCalendar();

    expect(panel()).not.toBeNull();
    expect(title()).toBe('March 2026');
    const selected = day('2026-03-07')!;
    expect(selected.classList.contains('selected')).toBe(true);
    expect(selected.getAttribute('aria-selected')).toBe('true');
    expect(selected.getAttribute('tabindex')).toBe('0');
    expect(fixture.nativeElement.querySelector('.day').getAttribute('data-date')).toBe(
      '2026-02-23',
    );
  });

  it('picks a day by click and closes', () => {
    openCalendar();

    click(day('2026-03-12')!);

    expect(host.control.value).toBe('2026-03-12');
    expect(panel()).toBeNull();
    expect(field().textContent?.trim()).toBe('12 Mar 2026');
  });

  it('moves with the keyboard and picks with Enter', () => {
    openCalendar();

    keyOnGrid('ArrowDown');
    keyOnGrid('ArrowRight');
    expect(day('2026-03-15')!.getAttribute('tabindex')).toBe('0');

    keyOnGrid('PageDown');
    expect(title()).toBe('April 2026');
    keyOnGrid('Enter');

    expect(host.control.value).toBe('2026-04-15');
    expect(panel()).toBeNull();
  });

  describe('month and year views', () => {
    const titleButton = (): HTMLButtonElement | null =>
      fixture.nativeElement.querySelector('.title-button');
    const options = (): HTMLButtonElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('.option'));
    const view = (): string | null => panel()?.getAttribute('data-view') ?? null;
    const clickTitle = () => click(titleButton()!);
    const nav = (label: string): HTMLButtonElement =>
      fixture.nativeElement.querySelector(`.nav-button[aria-label="${label}"]`);

    beforeEach(() => openCalendar());

    it('opens the month view from the title and returns to the picked month', () => {
      expect(titleButton()!.getAttribute('aria-label')).toBe('Choose month: March 2026');
      clickTitle();

      expect(view()).toBe('months');
      expect(title()).toBe('2026');
      expect(options()[2].textContent?.trim()).toBe('Mar');
      expect(options()[2].classList.contains('selected')).toBe(true);
      expect(options()[2].getAttribute('tabindex')).toBe('0');

      click(options()[10]);

      expect(view()).toBe('days');
      expect(title()).toBe('November 2026');
      expect(day('2026-11-07')!.getAttribute('tabindex')).toBe('0');
      expect(host.control.value).toBe('2026-03-07');
    });

    it('opens the year view from the month view and steps twelve years at a time', () => {
      clickTitle();
      expect(titleButton()!.getAttribute('aria-label')).toBe('Choose year: 2026');
      clickTitle();

      expect(view()).toBe('years');
      expect(titleButton()).toBeNull();
      expect(title()).toBe('2016 – 2027');
      expect(options().map((o) => o.textContent?.trim())[0]).toBe('2016');
      expect(options()[10].classList.contains('selected')).toBe(true);

      click(nav('Next years'));
      expect(title()).toBe('2028 – 2039');
      click(nav('Previous years'));
      click(nav('Previous years'));
      expect(title()).toBe('2004 – 2015');

      click(options()[7]);
      expect(view()).toBe('months');
      expect(title()).toBe('2011');

      click(options()[0]);
      expect(view()).toBe('days');
      expect(title()).toBe('January 2011');
    });

    it('steps a year with the arrows in the month view', () => {
      clickTitle();

      click(nav('Next year'));
      expect(title()).toBe('2027');
      click(nav('Previous year'));
      click(nav('Previous year'));
      expect(title()).toBe('2025');
    });

    it('moves a year with Shift+PageDown in the day view', () => {
      keyOnGrid('PageDown');
      expect(title()).toBe('April 2026');

      keyOnGrid('PageDown', { shiftKey: true });
      expect(title()).toBe('April 2027');
    });

    it('navigates the month and year grids with the keyboard', () => {
      clickTitle();

      keyOn('.option-grid', 'ArrowDown');
      keyOn('.option-grid', 'ArrowRight');
      expect(options()[6].getAttribute('tabindex')).toBe('0');
      keyOn('.option-grid', 'PageDown');
      expect(title()).toBe('2027');

      clickTitle();
      keyOn('.option-grid', 'ArrowRight');
      expect(
        options()
          .find((o) => o.getAttribute('tabindex') === '0')
          ?.textContent?.trim(),
      ).toBe('2028');
      keyOn('.option-grid', 'Enter');
      expect(view()).toBe('months');
      expect(title()).toBe('2028');
      keyOn('.option-grid', 'Enter');
      expect(view()).toBe('days');
      expect(title()).toBe('July 2028');
    });

    it('steps back one view with Escape and closes from the day view', () => {
      clickTitle();
      clickTitle();
      expect(view()).toBe('years');

      keyOn('.picker-panel', 'Escape');
      expect(view()).toBe('months');
      keyOn('.picker-panel', 'Escape');
      expect(view()).toBe('days');
      keyOn('.picker-panel', 'Escape');
      expect(panel()).toBeNull();
    });

    it('disables months and years that are entirely outside min and max', () => {
      host.min.set('2026-02-10');
      host.max.set('2027-05-20');
      fixture.detectChanges();

      clickTitle();
      expect(options()[0].disabled).toBe(true);
      expect(options()[1].disabled).toBe(false);
      expect(options()[11].disabled).toBe(false);

      clickTitle();
      const years = options();
      expect(years.find((o) => o.textContent?.trim() === '2025')!.disabled).toBe(true);
      expect(years.find((o) => o.textContent?.trim() === '2026')!.disabled).toBe(false);
      expect(years.find((o) => o.textContent?.trim() === '2027')!.disabled).toBe(false);
      expect(years.find((o) => o.textContent?.trim() === '2024')!.disabled).toBe(true);
    });

    it('starts in the day view again after reopening', () => {
      clickTitle();
      click(field());
      click(field());

      expect(view()).toBe('days');
    });
  });

  it('disables days outside min and max and the today shortcut outside the range', () => {
    host.min.set('2026-03-05');
    host.max.set('2026-03-20');
    fixture.detectChanges();
    expect(field().getAttribute('max')).toBe('2026-03-20');

    openCalendar();

    expect(day('2026-03-04')!.disabled).toBe(true);
    expect(day('2026-03-05')!.disabled).toBe(false);
    expect(day('2026-03-21')!.disabled).toBe(true);
    const today = fixture.nativeElement.querySelector('.calendar-footer button:last-child');
    expect(today.textContent.trim()).toBe('Heute');
    expect(today.disabled).toBe(true);

    click(day('2026-03-04')!);
    expect(host.control.value).toBe('2026-03-07');
  });

  describe('today', () => {
    const todayButton = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('.calendar-footer button:last-child');
    const currentOptions = (): (string | undefined)[] =>
      Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.option.current')).map(
        (option) => option.textContent?.trim(),
      );
    const clickTitle = () => click(fixture.nativeElement.querySelector('.title-button'));

    it.each([
      { name: 'the bound today', today: '2026-12-17', iso: '2026-12-17' },
      { name: 'the local date without today', today: undefined, iso: '2026-12-18' },
    ])('marks $name and fills it with the today button', ({ today, iso }) => {
      openOnToday('2026-12-17T16:00:00Z', today);

      expect(markedToday()).toEqual([iso]);
      expect(day(iso)!.getAttribute('aria-current')).toBe('date');
      click(todayButton());
      expect(host.control.value).toBe(iso);
    });

    it('moves the mark when today changes while the calendar is open', () => {
      openOnToday('2026-12-17T16:00:00Z', '2026-12-16');

      host.today.set('2026-12-17');
      fixture.detectChanges();

      expect(panel()).not.toBeNull();
      expect(markedToday()).toEqual(['2026-12-17']);
    });

    it.each([
      {
        name: 'the bound today',
        today: '2026-12-31',
        shown: 'December 2026',
        month: 'Dec',
        year: '2026',
      },
      {
        name: 'the local date without today',
        today: undefined,
        shown: 'January 2027',
        month: 'Jan',
        year: '2027',
      },
    ])(
      'opens on the month of $name and marks its month and year',
      ({ today, shown, month, year }) => {
        openOnToday('2026-12-31T16:00:00Z', today);
        expect(title()).toBe(shown);

        clickTitle();
        expect(currentOptions()).toEqual([month]);
        clickTitle();
        expect(currentOptions()).toEqual([year]);
      },
    );
  });

  it('clears the value from the footer', () => {
    openCalendar();

    const clear = fixture.nativeElement.querySelector('.calendar-footer button:first-child');
    expect(clear.textContent.trim()).toBe('Leeren');
    click(clear);

    expect(host.control.value).toBe('');
    expect(field().textContent?.trim()).toBe('Select date');
  });

  it('closes on a click outside', () => {
    openCalendar();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  describe('opening from code', () => {
    const picker = (): L8cDatePickerComponent =>
      fixture.debugElement.query(By.directive(L8cDatePickerComponent)).componentInstance;

    it('opens on the current value with the keyboard focus in the day grid', async () => {
      picker().open();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(panel()).not.toBeNull();
      expect(title()).toBe('March 2026');
      expect(field().getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(day('2026-03-07'));
    });

    it('does nothing while the picker is disabled or already open', () => {
      host.control.disable();
      fixture.detectChanges();
      picker().open();
      fixture.detectChanges();
      expect(panel()).toBeNull();

      host.control.enable();
      fixture.detectChanges();
      picker().open();
      fixture.detectChanges();
      keyOnGrid('ArrowRight');
      picker().open();
      fixture.detectChanges();
      expect(day('2026-03-08')!.getAttribute('tabindex')).toBe('0');
    });

    it('closes from code without taking the focus to the field and does nothing while closed', () => {
      picker().open();
      fixture.detectChanges();
      picker().close();
      fixture.detectChanges();

      expect(panel()).toBeNull();
      expect(field().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).not.toBe(field());
      picker().close();
      expect(panel()).toBeNull();
    });
  });

  it('follows the disabled state of the form control', () => {
    host.control.disable();
    fixture.detectChanges();

    expect(field().disabled).toBe(true);
    click(field());
    expect(panel()).toBeNull();
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();
    const container = (): HTMLElement => fixture.nativeElement.querySelector('.picker-container');

    it('falls back to English for an unknown language and reads a locale by its language', () => {
      host.lang.set('xx');
      fixture.detectChanges();
      expect(field().textContent?.trim()).toBe('07 Mar 2026');
      expect(warn).toHaveBeenCalledTimes(1);

      host.control.setValue('2026-10-07');
      host.lang.set('de-DE');
      fixture.detectChanges();
      expect(field().textContent?.trim()).toBe('07 Okt 2026');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads min as a Date and ignores a min that is no ISO date', () => {
      host.min.set(new Date(2026, 2, 10));
      fixture.detectChanges();
      openCalendar();
      expect(day('2026-03-09')?.disabled).toBe(true);
      expect(day('2026-03-10')?.disabled).toBe(false);
      expect(warn).not.toHaveBeenCalled();

      host.min.set('10.03.2026');
      fixture.detectChanges();
      expect(day('2026-03-09')?.disabled).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores a today that is no ISO date and marks the local date', () => {
      openOnToday('2026-12-17T16:00:00Z', '17.12.2026');

      expect(markedToday()).toEqual(['2026-12-18']);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('keeps the default width for a width that is no CSS length', () => {
      host.width.set('100%');
      fixture.detectChanges();
      expect(container().style.width).toBe('100%');

      host.width.set('wide');
      fixture.detectChanges();
      expect(container().style.width).toBe('260px');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
