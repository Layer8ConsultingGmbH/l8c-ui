import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  L8cYearMonthPickerComponent,
  YearMonthPickerKind,
  YearMonthValue,
} from './year-month-picker.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cYearMonthPickerComponent, ReactiveFormsModule],
  template: `
    <l8c-year-month-picker
      [kind]="kind()"
      [lang]="lang()"
      [min]="min()"
      [max]="max()"
      [today]="today()"
      [stepper]="stepper()"
      [currentLabel]="currentLabel()"
      [formControl]="control"
    />
  `,
})
class HostComponent {
  control = new FormControl<YearMonthValue | null>(2026);
  kind = signal<YearMonthPickerKind>('year');
  lang = signal('en');
  min = signal<YearMonthValue | undefined>(undefined);
  max = signal<YearMonthValue | undefined>(undefined);
  today = signal<string | undefined>(undefined);
  stepper = signal(true);
  currentLabel = signal<string | undefined>(undefined);
}

describe('L8cYearMonthPickerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const q = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);
  const trigger = (): HTMLButtonElement => q<HTMLButtonElement>('.ym-trigger')!;
  const panel = (): HTMLElement | null => q('.picker-panel');
  const prev = (): HTMLButtonElement => q<HTMLButtonElement>('[data-step="prev"]')!;
  const next = (): HTMLButtonElement => q<HTMLButtonElement>('[data-step="next"]')!;
  const title = (): string => q('.title-button, .title-text')!.textContent!.trim();
  const year = (y: number): HTMLButtonElement | null => q(`[data-year="${y}"]`);
  const month = (m: number): HTMLButtonElement | null => q(`[data-month="${m}"]`);
  const key = (target: Element, k: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true }));
    fixture.detectChanges();
  };
  const click = (element: HTMLElement) => {
    element.click();
    fixture.detectChanges();
  };
  const titleButton = (): HTMLButtonElement => q<HTMLButtonElement>('.title-button')!;
  const nav = (direction: 'prev' | 'next'): HTMLButtonElement =>
    q<HTMLButtonElement>(`[data-nav="${direction}"]`)!;
  const open = async () => {
    click(trigger());
    await fixture.whenStable();
  };
  const useMonths = (value: YearMonthValue | null) => {
    host.kind.set('month');
    host.control.setValue(value);
    fixture.detectChanges();
  };
  const showWithoutValue = (kind: YearMonthPickerKind, today?: string) => {
    vi.stubEnv('TZ', 'Pacific/Kiritimati');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T16:00:00Z') });
    host.kind.set(kind);
    host.today.set(today);
    host.control.setValue(null);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  describe('value', () => {
    it('shows a year in body size, medium, and names the control', () => {
      expect(trigger().textContent!.trim()).toBe('2026');
      expect(trigger().getAttribute('aria-label')).toBe('Choose year: 2026');
      expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
      const style = getComputedStyle(trigger());
      expect(style.fontSize).toContain('--font-size-base');
      expect(style.fontWeight).toContain('--font-weight-medium');
    });

    it('shows a month by its full name in the language', () => {
      useMonths('2026-12');
      expect(trigger().textContent!.trim()).toBe('December 2026');
      expect(trigger().getAttribute('aria-label')).toBe('Choose month: December 2026');

      host.lang.set('de');
      fixture.detectChanges();
      expect(trigger().textContent!.trim()).toBe('Dezember 2026');
    });
  });

  describe('today', () => {
    type Row = {
      name: string;
      kind: YearMonthPickerKind;
      today?: string;
      shown: string;
      marked: string;
      filled: YearMonthValue;
    };

    it.each<Row>([
      {
        name: 'month of the bound today',
        kind: 'month',
        today: '2026-12-31',
        shown: 'December 2026',
        marked: 'Dec',
        filled: '2026-12',
      },
      {
        name: 'local month without today',
        kind: 'month',
        shown: 'January 2027',
        marked: 'Jan',
        filled: '2027-01',
      },
      {
        name: 'year of the bound today',
        kind: 'year',
        today: '2026-12-31',
        shown: '2026',
        marked: '2026',
        filled: 2026,
      },
      {
        name: 'local year without today',
        kind: 'year',
        shown: '2027',
        marked: '2027',
        filled: 2027,
      },
    ])('shows, marks and fills the $name', async ({ kind, today, shown, marked, filled }) => {
      showWithoutValue(kind, today);
      expect(trigger().textContent!.trim()).toBe(shown);
      expect(host.control.value).toBeNull();

      await open();
      const current = Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll('.option.current'),
      ).map((option) => option.textContent!.trim());
      expect(current).toEqual([marked]);

      click(q<HTMLButtonElement>('.calendar-footer .text-action')!);
      expect(host.control.value).toBe(filled);
    });
  });

  describe('arrows', () => {
    it('step one year and report it as a number', () => {
      click(next());
      expect(host.control.value).toBe(2027);
      expect(trigger().textContent!.trim()).toBe('2027');

      click(prev());
      click(prev());
      expect(host.control.value).toBe(2025);
      expect(host.control.touched).toBe(true);
    });

    it('step one month across the turn of the year and report "YYYY-MM"', () => {
      useMonths('2026-12');
      click(next());
      expect(host.control.value).toBe('2027-01');
      expect(trigger().textContent!.trim()).toBe('January 2027');

      click(prev());
      click(prev());
      expect(host.control.value).toBe('2026-11');
    });

    it('stop at min and max', () => {
      host.min.set(2025);
      host.max.set(2026);
      fixture.detectChanges();
      expect(next().disabled).toBe(true);
      expect(prev().disabled).toBe(false);

      useMonths('2026-12');
      host.max.set('2026-12');
      host.min.set('2026-12');
      fixture.detectChanges();
      expect(next().disabled).toBe(true);
      expect(prev().disabled).toBe(true);
    });

    it('are left out with stepper off', () => {
      host.stepper.set(false);
      fixture.detectChanges();
      expect(q('.step-button')).toBeNull();
      expect(trigger()).toBeTruthy();
    });
  });

  describe('kind="year"', () => {
    it('opens a block of twelve years with the chosen year marked and focused', async () => {
      await open();

      expect(panel()!.getAttribute('role')).toBe('dialog');
      expect(panel()!.dataset['view']).toBe('years');
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
      expect(title()).toBe('2016 – 2027');
      expect(q('.title-button')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('.option').length).toBe(12);
      expect(year(2026)!.classList.contains('selected')).toBe(true);
      expect(year(2026)!.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(year(2026));
    });

    it('picks a year by click, closes and returns the focus', async () => {
      await open();
      click(year(2019)!);

      expect(host.control.value).toBe(2019);
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('steps twelve years with the panel arrows', async () => {
      await open();
      click(nav('next'));
      expect(title()).toBe('2028 – 2039');
    });

    it('opens with ArrowDown, moves with the keyboard and picks with Enter', async () => {
      key(trigger(), 'ArrowDown');
      await fixture.whenStable();
      expect(panel()).not.toBeNull();

      const grid = q('.option-grid')!;
      key(grid, 'ArrowRight');
      expect(document.activeElement).toBe(year(2027));
      key(grid, 'PageDown');
      expect(title()).toBe('2028 – 2039');
      key(grid, 'Enter');

      expect(host.control.value).toBe(2039);
      expect(panel()).toBeNull();
    });
  });

  describe('kind="month"', () => {
    beforeEach(() => useMonths('2026-12'));

    it('opens the months of the year with the chosen month marked and focused', async () => {
      await open();

      expect(panel()!.dataset['view']).toBe('months');
      expect(title()).toBe('2026');
      expect(month(11)!.classList.contains('selected')).toBe(true);
      expect(month(11)!.getAttribute('aria-label')).toBe('December 2026');
      expect(document.activeElement).toBe(month(11));
    });

    it('picks a month of another year through the year view', async () => {
      await open();
      click(titleButton());
      expect(panel()!.dataset['view']).toBe('years');

      click(year(2024)!);
      expect(panel()!.dataset['view']).toBe('months');
      expect(title()).toBe('2024');
      expect(host.control.value).toBe('2026-12');

      click(month(2)!);
      expect(host.control.value).toBe('2024-03');
      expect(trigger().textContent!.trim()).toBe('March 2024');
      expect(panel()).toBeNull();
    });

    it('goes back from the years to the months with Escape, then closes', async () => {
      await open();
      click(titleButton());

      key(panel()!, 'Escape');
      expect(panel()!.dataset['view']).toBe('months');
      key(panel()!, 'Escape');
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('moves a row up with the keyboard and picks with Enter', async () => {
      await open();
      const grid = q('.option-grid')!;
      key(grid, 'ArrowUp');
      expect(document.activeElement).toBe(month(8));
      key(grid, 'Enter');
      expect(host.control.value).toBe('2026-09');
    });

    it('disables months and years outside min and max, and the panel arrows at the edges', async () => {
      host.min.set('2026-03');
      host.max.set('2027-02');
      fixture.detectChanges();
      await open();

      expect(month(1)!.disabled).toBe(true);
      expect(month(2)!.disabled).toBe(false);
      expect(nav('prev').disabled).toBe(true);
      expect(nav('next').disabled).toBe(false);

      click(titleButton());
      expect(year(2025)!.disabled).toBe(true);
      expect(year(2027)!.disabled).toBe(false);
      expect(nav('next').disabled).toBe(true);
    });
  });

  it('jumps back to the current year from the footer, disabled outside the range', async () => {
    host.control.setValue(2020);
    host.currentLabel.set('Dieses Jahr');
    fixture.detectChanges();
    await open();

    const current = q<HTMLButtonElement>('.calendar-footer .text-action')!;
    expect(current.textContent!.trim()).toBe('Dieses Jahr');
    click(current);
    expect(host.control.value).toBe(new Date().getFullYear());

    host.max.set(2000);
    fixture.detectChanges();
    await open();
    expect(q<HTMLButtonElement>('.calendar-footer .text-action')!.disabled).toBe(true);
  });

  it('makes the panel as wide as arrows and value, from 200px to 284px', async () => {
    const control = q('.ym-control')!;
    vi.spyOn(control, 'getBoundingClientRect').mockReturnValue({ width: 230 } as DOMRect);
    await open();

    expect(panel()!.style.width).toBe('230px');
    const style = getComputedStyle(panel()!);
    expect(style.minWidth).toBe('200px');
    expect(style.maxWidth).toBe('284px');
  });

  it('closes on a click outside and marks the control touched', async () => {
    await open();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(host.control.touched).toBe(true);
  });

  it('follows the disabled state of the form control', () => {
    host.control.disable();
    fixture.detectChanges();
    expect(trigger().disabled).toBe(true);
    expect(prev().disabled).toBe(true);
    expect(next().disabled).toBe(true);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('falls back to years for an unknown kind', () => {
      host.kind.set('week' as unknown as YearMonthPickerKind);
      fixture.detectChanges();
      expect(trigger().textContent!.trim()).toBe('2026');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores a today that is no ISO date and shows the local year', () => {
      showWithoutValue('year', '2026-02-30');
      expect(trigger().textContent!.trim()).toBe('2027');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores a min that is no year or month', () => {
      host.min.set('soon');
      fixture.detectChanges();
      expect(prev().disabled).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
