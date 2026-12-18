import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cNumberInputComponent } from './number-input.component';
import { COMPACT_FIELD } from '@l8c/ui/internal';
import { spyOnConsoleWarn } from '../../testing/console-warn';

const ERROR = 'Enter a whole number from 0 to 5.';

@Component({
  imports: [L8cNumberInputComponent],
  template: `
    <l8c-number-input label="Seats" error="${ERROR}" />
    <l8c-number-input label="Guests" hint="Up to 5 per booking" />
  `,
})
class TwoNumberInputsHostComponent {}

@Component({
  imports: [L8cNumberInputComponent],
  template: `<l8c-number-input label="Seats" required />`,
})
class RequiredAttributeHostComponent {}

describe('L8cNumberInputComponent', () => {
  let component: L8cNumberInputComponent;
  let fixture: ComponentFixture<L8cNumberInputComponent>;

  function field(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input');
  }

  function arrows(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  function typeValue(text: string) {
    const input = field();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function press(key: string, options: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...options });
    field().dispatchEvent(event);
    return event;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cNumberInputComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cNumberInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit valueChange and call the registered onChange on typing', () => {
    let emitted: number | undefined;
    let cvaValue: number | null | undefined;
    component.valueChange.subscribe((value) => (emitted = value));
    component.registerOnChange((value) => (cvaValue = value));

    typeValue('42');

    expect(emitted).toBe(42);
    expect(cvaValue).toBe(42);
    expect(component.value()).toBe(42);
  });

  it('should fall back to 0 for unparsable input and clear the text', () => {
    typeValue('abc');
    expect(component.value()).toBe(0);
    expect(field().value).toBe('');
  });

  describe('keyboard and paste filter', () => {
    function paste(text: string): void {
      const event = new Event('paste', { cancelable: true }) as ClipboardEvent;
      Object.defineProperty(event, 'clipboardData', {
        value: { getData: () => text },
      });
      field().dispatchEvent(event);
      fixture.detectChanges();
    }

    it('is a text field with the numeric keyboard and spinbutton semantics', () => {
      expect(field().type).toBe('text');
      expect(field().getAttribute('inputmode')).toBe('numeric');
      expect(field().getAttribute('role')).toBe('spinbutton');

      fixture.componentRef.setInput('decimals', 2);
      fixture.componentRef.setInput('min', 1);
      fixture.componentRef.setInput('max', 9);
      fixture.detectChanges();
      expect(field().getAttribute('inputmode')).toBe('decimal');
      expect(field().getAttribute('aria-valuemin')).toBe('1');
      expect(field().getAttribute('aria-valuemax')).toBe('9');
    });

    it('lets digits, control keys and shortcuts through and swallows letters', () => {
      field().value = '';
      expect(press('7').defaultPrevented).toBe(false);
      expect(press('Backspace').defaultPrevented).toBe(false);
      expect(press('Tab').defaultPrevented).toBe(false);
      expect(press('a', { ctrlKey: true }).defaultPrevented).toBe(false);
      expect(press('a').defaultPrevented).toBe(true);
      expect(press('e').defaultPrevented).toBe(true);
      expect(press('+').defaultPrevented).toBe(true);
      expect(press(' ').defaultPrevented).toBe(true);
    });

    it('allows one leading minus only when min permits a negative value', () => {
      field().value = '';
      field().setSelectionRange(0, 0);
      expect(press('-').defaultPrevented).toBe(false);

      field().value = '5';
      field().setSelectionRange(1, 1);
      expect(press('-').defaultPrevented).toBe(true);

      fixture.componentRef.setInput('min', 0);
      fixture.detectChanges();
      field().value = '';
      field().setSelectionRange(0, 0);
      expect(press('-').defaultPrevented).toBe(true);
    });

    it('allows one decimal separator only with decimals above 0', () => {
      field().value = '3';
      field().setSelectionRange(1, 1);
      expect(press('.').defaultPrevented).toBe(true);

      fixture.componentRef.setInput('decimals', 2);
      fixture.detectChanges();
      field().value = '3';
      field().setSelectionRange(1, 1);
      expect(press('.').defaultPrevented).toBe(false);
      expect(press(',').defaultPrevented).toBe(false);

      field().value = '3.5';
      field().setSelectionRange(3, 3);
      expect(press('.').defaultPrevented).toBe(true);
    });

    it('keeps only the usable characters of a paste', () => {
      fixture.componentRef.setInput('decimals', 2);
      fixture.detectChanges();
      field().value = '';
      field().setSelectionRange(0, 0);

      paste(' 1,2a3.4-5 ');

      expect(field().value).toBe('1,2345');
      expect(component.value()).toBe(1.2345);
    });

    it('drops characters that arrive through input events directly', () => {
      typeValue('12abc3');
      expect(field().value).toBe('123');
      expect(component.value()).toBe(123);
    });

    it('reads a comma as the decimal separator', () => {
      fixture.componentRef.setInput('decimals', 1);
      fixture.detectChanges();
      typeValue('2,5');
      expect(component.value()).toBe(2.5);
    });

    it('steps with the arrow keys', () => {
      fixture.componentRef.setInput('step', 3);
      component.writeValue(6);
      fixture.detectChanges();

      expect(press('ArrowUp').defaultPrevented).toBe(true);
      expect(component.value()).toBe(9);
      press('ArrowDown');
      press('ArrowDown');
      expect(component.value()).toBe(3);
    });
  });

  it('should format the display value with the configured decimals', () => {
    fixture.componentRef.setInput('decimals', 2);
    component.writeValue(3.5);
    fixture.detectChanges();

    expect(field().value).toBe('3.50');
  });

  it('should keep the raw text while typing and reformat on blur', () => {
    fixture.componentRef.setInput('decimals', 2);
    typeValue('3.456');

    expect(field().value).toBe('3.456');

    field().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(field().value).toBe('3.46');
  });

  it('should step with the arrow buttons using the configured step', () => {
    fixture.componentRef.setInput('step', 5);
    component.writeValue(10);
    fixture.detectChanges();

    const [up, down] = arrows();
    up.click();
    expect(component.value()).toBe(15);
    down.click();
    down.click();
    expect(component.value()).toBe(5);
  });

  it('should clamp the value to min and max without a message', () => {
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 10);
    fixture.detectChanges();

    typeValue('99');
    expect(component.value()).toBe(10);
    expect(fixture.nativeElement.querySelector('.number-error')).toBeNull();
    expect(field().hasAttribute('aria-invalid')).toBe(false);

    component.writeValue(0);
    fixture.detectChanges();
    const [, down] = arrows();
    down.click();
    expect(component.value()).toBe(0);
  });

  it('should update the value via writeValue and reset invalid values to 0', () => {
    component.writeValue(7);
    expect(component.value()).toBe(7);

    component.writeValue(null);
    expect(component.value()).toBe(0);
    fixture.detectChanges();
    expect(field().value).toBe('0');
    expect(field().getAttribute('aria-valuenow')).toBe('0');
  });

  it('should disable the field and the arrows via setDisabledState', () => {
    component.setDisabledState(true);
    fixture.detectChanges();

    expect(field().disabled).toBe(true);
    expect(arrows().every((arrow) => arrow.disabled)).toBe(true);
  });

  it('should call onTouched on blur', () => {
    let touched = false;
    component.registerOnTouched(() => (touched = true));

    field().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(touched).toBe(true);
  });

  it('should render suffix and hint when set', () => {
    fixture.componentRef.setInput('suffix', '%');
    fixture.componentRef.setInput('hint', 'Enter a whole number');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.number-suffix').textContent.trim()).toBe('%');
    expect(fixture.nativeElement.querySelector('.number-hint').textContent.trim()).toBe(
      'Enter a whole number',
    );
  });

  it('is 36px high with the value 12px from the left edge', () => {
    const box = fixture.nativeElement.querySelector('.number-input');

    expect(getComputedStyle(box).height).toBe('36px');
    expect(getComputedStyle(box).boxSizing).toBe('border-box');
    expect(getComputedStyle(field()).paddingTop).toBe('0px');
    expect(getComputedStyle(field()).paddingLeft).toBe('12px');
  });

  it.each([
    {
      name: 'keeps surface-2 without allowEmpty',
      allowEmpty: false,
      disabled: false,
      fill: 'var(--surface-2)',
    },
    {
      name: 'has the fill of l8c-input with allowEmpty',
      allowEmpty: true,
      disabled: false,
      fill: 'var(--surface)',
    },
    {
      name: 'has the disabled fill of l8c-input with allowEmpty when disabled',
      allowEmpty: true,
      disabled: true,
      fill: 'var(--surface-2)',
    },
  ])('$name', ({ allowEmpty, disabled, fill }) => {
    fixture.componentRef.setInput('allowEmpty', allowEmpty);
    component.setDisabledState(disabled);
    fixture.detectChanges();

    const box = fixture.nativeElement.querySelector('.number-input');
    expect(getComputedStyle(box).backgroundColor).toBe(fill);
  });

  describe('label', () => {
    it('stands above the field in the label size and names the field', () => {
      fixture.componentRef.setInput('label', 'Break');
      fixture.detectChanges();

      const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');
      expect(label.textContent?.trim()).toBe('Break');
      expect(label.nextElementSibling?.classList).toContain('number-input-row');
      expect(Array.from(field().labels ?? [])).toEqual([label]);
      expect(getComputedStyle(label).fontSize).toContain('--font-size-sm');
      expect(getComputedStyle(label).fontWeight).toBe('600');
    });

    it('renders no label element without a label', () => {
      expect(fixture.nativeElement.querySelector('label')).toBeNull();
    });
  });

  describe('required', () => {
    function label(): HTMLLabelElement {
      return fixture.nativeElement.querySelector('label');
    }

    function marker(): HTMLElement | null {
      return label().querySelector('.required-indicator');
    }

    it.each([
      {
        name: 'marks label and field with required, the field stays 36px high',
        required: true,
        aria: 'true',
      },
      {
        name: 'marks neither label nor field without required, the field stays 36px high',
        required: false,
        aria: null,
      },
    ])('$name', ({ required, aria }) => {
      fixture.componentRef.setInput('label', 'Seats');
      fixture.componentRef.setInput('required', required);
      fixture.detectChanges();

      expect(label().classList.contains('required')).toBe(required);
      expect(marker() !== null).toBe(required);
      expect(field().required).toBe(required);
      expect(field().getAttribute('aria-required')).toBe(aria);
      expect(getComputedStyle(fixture.nativeElement.querySelector('.number-input')).height).toBe(
        '36px',
      );
    });

    it('puts the marker of l8c-input after the label text, hidden from screen readers', () => {
      fixture.componentRef.setInput('label', 'Seats');
      fixture.componentRef.setInput('required', true);
      fixture.detectChanges();

      expect(label().textContent?.replace(/\s+/g, ' ').trim()).toBe('Seats *');
      expect(label().lastElementChild).toBe(marker());
      expect(marker()?.getAttribute('aria-hidden')).toBe('true');
      expect(getComputedStyle(marker()!).color).toBe('var(--error, #f44336)');
    });

    it('takes required as a bare attribute', () => {
      const host = TestBed.createComponent(RequiredAttributeHostComponent);
      host.detectChanges();

      const input: HTMLInputElement = host.nativeElement.querySelector('input');
      expect(host.nativeElement.querySelector('label .required-indicator')).not.toBeNull();
      expect(input.required).toBe(true);
      expect(input.getAttribute('aria-required')).toBe('true');
    });
  });

  it('draws the number and the suffix in --text', () => {
    fixture.componentRef.setInput('suffix', 'people');
    fixture.detectChanges();

    expect(getComputedStyle(field()).color).toBe('var(--text)');
    expect(getComputedStyle(fixture.nativeElement.querySelector('.number-suffix')).color).toBe(
      'var(--text)',
    );
  });

  describe('error', () => {
    function box(): HTMLElement {
      return fixture.nativeElement.querySelector('.number-input');
    }

    function message(): HTMLElement | null {
      return fixture.nativeElement.querySelector('p');
    }

    function setInputs(inputs: { error?: string; hint?: string }) {
      for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
      }
      fixture.detectChanges();
    }

    it('shows the error under the field in place of the hint and marks the box', () => {
      setInputs({ hint: 'Whole numbers only', error: ERROR });

      expect(message()?.textContent?.trim()).toBe(ERROR);
      expect(message()?.classList).toContain('number-error');
      expect(getComputedStyle(message()!).color).toBe('var(--error, #f44336)');
      expect(getComputedStyle(message()!).fontSize).toContain('--font-size-xs');
      expect(fixture.nativeElement.querySelector('.number-hint')).toBeNull();
      expect(box().classList).toContain('error');

      setInputs({ error: '' });
      expect(message()?.textContent?.trim()).toBe('Whole numbers only');
      expect(box().classList).not.toContain('error');
    });

    it.each([
      {
        name: 'the error',
        error: ERROR,
        hint: 'Whole numbers only',
        invalid: 'true',
        text: ERROR,
      },
      {
        name: 'the hint',
        error: '',
        hint: 'Whole numbers only',
        invalid: null,
        text: 'Whole numbers only',
      },
      { name: 'nothing', error: '', hint: undefined, invalid: null, text: undefined },
    ])('is described by $name', ({ error, hint, invalid, text }) => {
      setInputs({ error, hint });

      const describedBy = field().getAttribute('aria-describedby');
      expect(field().getAttribute('aria-invalid')).toBe(invalid);
      expect(describedBy && document.getElementById(describedBy)?.textContent?.trim()).toBe(
        text ?? null,
      );
    });

    it('keeps the error look with the focus and adds the focus ring', () => {
      setInputs({ error: ERROR });
      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();

      expect(box().classList).toContain('focused');
      expect(box().classList).toContain('error');
      expect(getComputedStyle(box()).boxShadow).toContain('--shadow-focus');
    });

    it('gives two fields on one page different ids for the field and the message', () => {
      const host = TestBed.createComponent(TwoNumberInputsHostComponent);
      host.detectChanges();

      const [first, second]: HTMLInputElement[] = Array.from(
        host.nativeElement.querySelectorAll('input'),
      );
      expect(first.id).not.toBe(second.id);
      expect(first.getAttribute('aria-describedby')).not.toBe(
        second.getAttribute('aria-describedby'),
      );
      expect(
        host.nativeElement.querySelector(`#${first.getAttribute('aria-describedby')}`).textContent,
      ).toContain(ERROR);
      expect(
        host.nativeElement.querySelector(`#${second.getAttribute('aria-describedby')}`).textContent,
      ).toContain('Up to 5 per booking');
    });
  });

  describe('allowEmpty', () => {
    let formValues: (number | null)[];
    let emitted: number[];

    const controls = {
      up: () => arrows()[0].click(),
      down: () => arrows()[1].click(),
      ArrowUp: () => press('ArrowUp'),
      ArrowDown: () => press('ArrowDown'),
    };

    beforeEach(() => {
      formValues = [];
      emitted = [];
      component.registerOnChange((value) => formValues.push(value));
      component.valueChange.subscribe((value) => emitted.push(value));
      fixture.componentRef.setInput('allowEmpty', true);
      fixture.componentRef.setInput('placeholder', 'No break');
      fixture.detectChanges();
    });

    it.each([null, undefined])(
      'shows the placeholder and no aria-valuenow for the form value %s',
      (value) => {
        component.writeValue(4);
        component.writeValue(value);
        fixture.detectChanges();

        expect(field().value).toBe('');
        expect(field().placeholder).toBe('No break');
        expect(field().hasAttribute('aria-valuenow')).toBe(false);
        expect(component.value()).toBeNull();
      },
    );

    it.each([
      { name: 'cleared', text: '' },
      { name: 'left with only a minus', text: '-' },
    ])('sets the form value to null without valueChange when the field is $name', ({ text }) => {
      component.writeValue(15);
      fixture.detectChanges();

      typeValue(text);
      field().dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(formValues).toEqual([null]);
      expect(emitted).toEqual([]);
      expect(field().value).toBe('');
      expect(field().hasAttribute('aria-valuenow')).toBe(false);
    });

    it.each([
      { control: 'up', min: 0, step: 5, expected: 5 },
      { control: 'down', min: 0, step: 5, expected: 0 },
      { control: 'ArrowUp', min: 0, step: 5, expected: 5 },
      { control: 'ArrowDown', min: 0, step: 5, expected: 0 },
      { control: 'up', min: undefined, step: 1, expected: 1 },
      { control: 'ArrowDown', min: undefined, step: 1, expected: -1 },
    ] as const)(
      '$control on an empty field with min $min and step $step gives $expected',
      ({ control, min, step, expected }) => {
        fixture.componentRef.setInput('min', min);
        fixture.componentRef.setInput('step', step);
        component.writeValue(null);
        fixture.detectChanges();

        controls[control]();
        fixture.detectChanges();

        expect(formValues).toEqual([expected]);
        expect(emitted).toEqual([expected]);
        expect(field().value).toBe(String(expected));
        expect(field().getAttribute('aria-valuenow')).toBe(String(expected));
      },
    );
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it.each([
      { name: 'reads a non-numeric step as 1', input: 'step', value: 'big', read: 1 },
      { name: 'clamps decimals to 20', input: 'decimals', value: 99, read: 20 },
      { name: 'ignores a non-numeric max', input: 'max', value: 'lots', read: undefined },
      { name: 'ignores a label that is no string', input: 'label', value: NaN, read: undefined },
      {
        name: 'reads an unknown allowEmpty as false',
        input: 'allowEmpty',
        value: 'yes',
        read: false,
      },
      { name: 'reads an unknown required as false', input: 'required', value: 'yes', read: false },
      {
        name: 'reads a placeholder that is no string as empty',
        input: 'placeholder',
        value: NaN,
        read: '',
      },
      { name: 'reads an error that is no string as empty', input: 'error', value: NaN, read: '' },
    ] as const)('$name', ({ input, value, read }) => {
      fixture.componentRef.setInput(input, value);
      fixture.detectChanges();

      expect(component[input]()).toBe(read);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('treats a step of 0 as 1 without a warning', () => {
      fixture.componentRef.setInput('step', 0);
      fixture.detectChanges();
      component.increment();

      expect(component.value()).toBe(1);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});

describe('L8cNumberInputComponent size', () => {
  it.each([
    { name: 'is compact in a row that l8c-table edits and in a compact l8c-table', compact: true },
    { name: 'keeps its size everywhere else', compact: false },
  ])('$name', ({ compact }) => {
    TestBed.configureTestingModule({
      providers: compact ? [{ provide: COMPACT_FIELD, useValue: true }] : [],
    });
    const fixture = TestBed.createComponent(L8cNumberInputComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.classList.contains('compact')).toBe(compact);
  });

  it('keeps its compact height with an error under the field', () => {
    TestBed.configureTestingModule({ providers: [{ provide: COMPACT_FIELD, useValue: true }] });
    const fixture = TestBed.createComponent(L8cNumberInputComponent);
    fixture.componentRef.setInput('error', ERROR);
    fixture.detectChanges();

    const box = fixture.nativeElement.querySelector('.number-input');
    expect(getComputedStyle(box).height).toBe('32px');
    expect(box.classList).toContain('error');
    expect(fixture.nativeElement.querySelector('.number-error').textContent.trim()).toBe(ERROR);
  });
});
