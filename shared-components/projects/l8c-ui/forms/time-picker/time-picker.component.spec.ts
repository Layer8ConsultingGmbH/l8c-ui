import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTimePickerComponent } from './time-picker.component';
import { COMPACT_FIELD } from '@l8c/ui/internal';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cTimePickerComponent],
  template: `<l8c-time-picker
    [(value)]="value"
    [step]="step()"
    [hourLabel]="'Stunden'"
    [minuteLabel]="'Minuten'"
    [listLabel]="'Pick a time'"
  />`,
})
class HostComponent {
  value = signal('');
  step = signal(30);
}

describe('L8cTimePickerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const segments = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input'));
  const texts = (): string[] => segments().map((input) => input.value);
  const clock = (): HTMLButtonElement => fixture.nativeElement.querySelector('.clock-button');
  const options = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.time-option'));
  const list = (): HTMLElement => fixture.nativeElement.querySelector('.time-list');
  const openList = () => {
    clock().click();
    fixture.detectChanges();
  };

  function type(digits: string): void {
    for (const digit of digits) {
      const element = document.activeElement as HTMLInputElement;
      if (element.value.length >= element.maxLength) {
        return;
      }
      element.value = element.value + digit;
      element.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  });

  it('renders two labelled segments and the clock button', () => {
    expect(segments().map((input) => input.getAttribute('aria-label'))).toEqual([
      'Stunden',
      'Minuten',
    ]);
    expect(texts()).toEqual(['', '']);
    expect(clock().getAttribute('aria-label')).toBe('Pick a time');
  });

  it('types a time across both segments', () => {
    segments()[0].focus();
    type('1430');

    expect(texts()).toEqual(['14', '30']);
    expect(host.value()).toBe('14:30');
  });

  it('stops hours at 23 and minutes at 59', () => {
    segments()[0].focus();
    type('25');
    expect(texts()).toEqual(['02', '5']);

    segments()[1].focus();
    segments()[1].value = '';
    segments()[1].dispatchEvent(new Event('input'));
    type('7');
    expect(texts()).toEqual(['02', '7']);
    segments()[1].blur();
    fixture.detectChanges();
    expect(texts()).toEqual(['02', '07']);
    expect(host.value()).toBe('02:07');
  });

  describe('typing over a value', () => {
    function press(key: string): void {
      const element = document.activeElement as HTMLInputElement;
      const keydown = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      element.dispatchEvent(keydown);
      const start = element.selectionStart ?? element.value.length;
      const end = element.selectionEnd ?? start;
      if (!keydown.defaultPrevented && element.value.length - (end - start) < element.maxLength) {
        element.setRangeText(key, start, end, 'end');
        element.dispatchEvent(new Event('input'));
      }
      fixture.detectChanges();
    }

    function click(element: HTMLInputElement): void {
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      element.focus();
      const mouseup = new MouseEvent('mouseup', { bubbles: true, cancelable: true });
      element.dispatchEvent(mouseup);
      if (!mouseup.defaultPrevented) {
        element.setSelectionRange(1, 1);
      }
    }

    beforeEach(() => {
      host.value.set('09:00');
      fixture.detectChanges();
    });

    it.each([
      { name: 'a click', focus: () => click(segments()[0]) },
      { name: 'Tab', focus: () => segments()[0].focus() },
    ])(
      'replaces the hours focused by $name and then the minutes after the jump with the digits typed',
      ({ focus }) => {
        focus();
        expect([segments()[0].selectionStart, segments()[0].selectionEnd]).toEqual([0, 2]);

        for (const key of '1030') {
          press(key);
        }

        expect(texts()).toEqual(['10', '30']);
        expect(host.value()).toBe('10:30');
      },
    );

    it('starts a full segment anew with a digit typed after a second click put the caret into it', () => {
      click(segments()[0]);
      click(segments()[0]);
      press('2');

      expect(texts()).toEqual(['2', '00']);
      expect(host.value()).toBe('02:00');
    });
  });

  it('shows a bound value and stays empty for anything else', () => {
    host.value.set('09:05');
    fixture.detectChanges();
    expect(texts()).toEqual(['09', '05']);

    host.value.set('25:00');
    fixture.detectChanges();
    expect(texts()).toEqual(['', '']);
  });

  it('lifts the list into the top layer and places it in viewport coordinates', async () => {
    const show = vi.fn();
    HTMLElement.prototype.showPopover = show;
    openList();
    await fixture.whenStable();

    expect(list().getAttribute('popover')).toBe('manual');
    expect(show).toHaveBeenCalledTimes(1);
    expect(list().style.top).toMatch(/px$/);
    expect(list().style.left).toMatch(/px$/);
  });

  it('makes the list as wide as the field, from 96px to 120px', async () => {
    const box: HTMLElement = fixture.nativeElement.querySelector('.picker-field');
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({ width: 104 } as DOMRect);
    openList();
    await fixture.whenStable();

    expect(list().style.width).toBe('104px');
    const style = getComputedStyle(list());
    expect(style.minWidth).toBe('96px');
    expect(style.maxWidth).toBe('120px');
  });

  it('lists times by step, marks the current one and picks by click', () => {
    host.value.set('14:30');
    fixture.detectChanges();
    openList();

    expect(options().length).toBe(48);
    expect(options()[0].textContent?.trim()).toBe('00:00');
    expect(
      options()
        .find((o) => o.getAttribute('aria-selected') === 'true')
        ?.textContent?.trim(),
    ).toBe('14:30');

    options()[3].click();
    fixture.detectChanges();

    expect(host.value()).toBe('01:30');
    expect(texts()).toEqual(['01', '30']);
    expect(options()).toEqual([]);
  });

  it('lists every quarter of an hour with step 15', () => {
    host.step.set(15);
    fixture.detectChanges();
    openList();

    expect(options().length).toBe(96);
    expect(options()[1].textContent?.trim()).toBe('00:15');
  });

  it('closes the list on Escape', () => {
    openList();
    list().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(options()).toEqual([]);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it.each([
      {
        name: 'keeps the default step for a step that is no number',
        step: 'fast',
        times: 48,
        warnings: 1,
      },
      { name: 'clamps the step to one day', step: 5000, times: 1, warnings: 1 },
      { name: 'reads a numeric string as the step', step: '60', times: 24, warnings: 0 },
    ])('$name', ({ step, times, warnings }) => {
      host.step.set(step as number);
      fixture.detectChanges();
      openList();

      expect(options().length).toBe(times);
      expect(warn).toHaveBeenCalledTimes(warnings);
    });
  });
});

describe('L8cTimePickerComponent size', () => {
  it.each([
    { name: 'is compact in a row that l8c-table edits and in a compact l8c-table', compact: true },
    { name: 'keeps its size everywhere else', compact: false },
  ])('$name', ({ compact }) => {
    TestBed.configureTestingModule({
      providers: compact ? [{ provide: COMPACT_FIELD, useValue: true }] : [],
    });
    const fixture = TestBed.createComponent(L8cTimePickerComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.classList.contains('compact')).toBe(compact);
  });
});
