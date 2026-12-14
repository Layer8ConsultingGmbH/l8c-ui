import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { L8cSelectComponent } from './select.component';
import { COMPACT_FIELD } from '@l8c/ui/internal';
import { SelectOption } from './select.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cSelectComponent', () => {
  let component: L8cSelectComponent;
  let fixture: ComponentFixture<L8cSelectComponent>;

  const options: SelectOption[] = [
    { value: 'de', label: 'German' },
    { value: 'en', label: 'English' },
  ];

  function selectElement(): HTMLSelectElement {
    return fixture.nativeElement.querySelector('select');
  }

  function selectValue(value: string) {
    selectElement().value = value;
    selectElement().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function nextTask(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    selectElement().dispatchEvent(event);
    return event;
  }

  function step(key: string, value: string): void {
    press(key);
    selectValue(value);
  }

  function leave(): void {
    selectElement().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cSelectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cSelectComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render label and required indicator', () => {
    fixture.componentRef.setInput('label', 'Language');
    fixture.componentRef.setInput('required', true);
    fixture.detectChanges();

    const label = fixture.nativeElement.querySelector('.select-label');
    expect(label.textContent).toContain('Language');
    expect(fixture.nativeElement.querySelector('.required-indicator')).toBeTruthy();
  });

  it('should render all options plus the placeholder option', () => {
    fixture.componentRef.setInput('placeholder', 'Choose...');
    fixture.detectChanges();

    const optionElements = fixture.nativeElement.querySelectorAll('option');
    expect(optionElements.length).toBe(3);
    expect(optionElements[0].textContent.trim()).toBe('Choose...');
    expect(optionElements[1].textContent.trim()).toBe('German');
  });

  it('should emit valueChange and call the registered onChange on selection', () => {
    let emitted: string | undefined;
    let cvaValue: string | undefined;
    component.valueChange.subscribe((value) => (emitted = value));
    component.registerOnChange((value: string) => (cvaValue = value));

    selectValue('en');

    expect(emitted).toBe('en');
    expect(cvaValue).toBe('en');
    expect(component.value()).toBe('en');
  });

  it.each([
    {
      name: 'should keep the selection when a placeholder exists',
      inputs: { placeholder: 'Choose...' },
    },
    { name: 'should keep the selection when no placeholder exists', inputs: {} },
    {
      name: 'should keep the selection with resetAfterSelect but no placeholder',
      inputs: { resetAfterSelect: true },
    },
  ])('$name', async ({ inputs }) => {
    let cvaValue: string | undefined;
    component.registerOnChange((value: string) => (cvaValue = value));
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();

    selectValue('en');
    await nextTask();
    fixture.detectChanges();

    expect(component.value()).toBe('en');
    expect(cvaValue).toBe('en');
    expect(selectElement().value).toBe('en');
  });

  it('should select a value outside a form', () => {
    selectValue('en');

    expect(component.value()).toBe('en');
  });

  describe('resetAfterSelect', () => {
    it('reports the selection, then returns to the placeholder', async () => {
      const emitted: string[] = [];
      const cvaValues: string[] = [];
      component.valueChange.subscribe((value) => emitted.push(value));
      component.registerOnChange((value: string) => cvaValues.push(value));
      fixture.componentRef.setInput('placeholder', 'Add language...');
      fixture.componentRef.setInput('resetAfterSelect', true);
      fixture.detectChanges();

      selectValue('en');
      expect(component.value()).toBe('en');

      await nextTask();
      fixture.detectChanges();

      expect(emitted).toEqual(['en']);
      expect(cvaValues).toEqual(['en', '']);
      expect(component.value()).toBe('');
      expect(selectElement().value).toBe('');
    });

    it('keeps a value the keys stepped to until Enter chooses it, then returns to the placeholder', async () => {
      const chosen: string[] = [];
      const cvaValues: string[] = [];
      component.valueChosen.subscribe((value) => chosen.push(value));
      component.registerOnChange((value: string) => cvaValues.push(value));
      fixture.componentRef.setInput('placeholder', 'Add language...');
      fixture.componentRef.setInput('resetAfterSelect', true);
      fixture.detectChanges();

      step('ArrowDown', 'de');
      step('ArrowDown', 'en');
      await nextTask();
      fixture.detectChanges();

      expect(selectElement().value).toBe('en');

      press('Enter');
      await nextTask();
      fixture.detectChanges();

      expect(chosen).toEqual(['en']);
      expect(cvaValues).toEqual(['de', 'en', '']);
      expect(selectElement().value).toBe('');
    });

    it('returns to the placeholder without a choice when the focus leaves a value the keys stepped to', () => {
      const chosen: string[] = [];
      const cvaValues: string[] = [];
      component.valueChosen.subscribe((value) => chosen.push(value));
      component.registerOnChange((value: string) => cvaValues.push(value));
      fixture.componentRef.setInput('placeholder', 'Add language...');
      fixture.componentRef.setInput('resetAfterSelect', true);
      fixture.detectChanges();

      step('ArrowDown', 'de');
      leave();

      expect(chosen).toEqual([]);
      expect(cvaValues).toEqual(['de', '']);
      expect(selectElement().value).toBe('');
    });

    it('reads a bare resetAfterSelect attribute', () => {
      fixture.componentRef.setInput('resetAfterSelect', '');
      expect(component.resetAfterSelect()).toBe(true);
    });
  });

  describe('valueChosen', () => {
    let changed: string[];
    let chosen: string[];

    beforeEach(() => {
      changed = [];
      chosen = [];
      component.valueChange.subscribe((value) => changed.push(value));
      component.valueChosen.subscribe((value) => chosen.push(value));
    });

    it('reports a value chosen in the open list', () => {
      selectValue('en');

      expect(changed).toEqual(['en']);
      expect(chosen).toEqual(['en']);
    });

    it.each(['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'PageDown', 'e'])(
      'reports a step with %s on the closed select as a change only',
      (key) => {
        step(key, 'en');

        expect(changed).toEqual(['en']);
        expect(chosen).toEqual([]);
      },
    );

    it('chooses the value the keys stepped to with Enter, which goes no further, and leaves the next Enter alone', () => {
      step('ArrowDown', 'de');
      step('ArrowDown', 'en');

      const enter = press('Enter');
      const next = press('Enter');

      expect(changed).toEqual(['de', 'en']);
      expect(chosen).toEqual(['en']);
      expect(enter.defaultPrevented).toBe(true);
      expect(next.defaultPrevented).toBe(false);
    });

    it('chooses nothing with Enter after the keys stepped back to the placeholder, and lets that Enter go on', () => {
      fixture.componentRef.setInput('placeholder', 'Choose...');
      fixture.detectChanges();

      step('ArrowDown', 'de');
      step('ArrowUp', '');

      const enter = press('Enter');

      expect(changed).toEqual(['de', '']);
      expect(chosen).toEqual([]);
      expect(enter.defaultPrevented).toBe(false);
    });

    it('reports no choice of the placeholder in the open list', () => {
      fixture.componentRef.setInput('placeholder', 'Choose...');
      fixture.detectChanges();

      selectValue('en');
      selectValue('');

      expect(changed).toEqual(['en', '']);
      expect(chosen).toEqual(['en']);
    });

    it.each([
      { name: 'Shift+Enter', init: { shiftKey: true } },
      { name: 'Ctrl+Enter', init: { ctrlKey: true } },
    ])('does not choose the value the keys stepped to with $name', ({ init }) => {
      step('ArrowDown', 'en');

      const enter = press('Enter', init);

      expect(chosen).toEqual([]);
      expect(enter.defaultPrevented).toBe(false);
    });

    it.each([
      { name: 'Alt+ArrowDown', key: 'ArrowDown', init: { altKey: true } },
      { name: 'F4', key: 'F4', init: {} },
      { name: 'Space', key: ' ', init: {} },
    ])('reports a value chosen in the list that $name opened', ({ key, init }) => {
      press(key, init);
      selectValue('en');

      expect(chosen).toEqual(['en']);
    });

    it('reports a value chosen in a list that an arrow key opened instead of stepping', async () => {
      press('ArrowDown');
      await nextTask();
      selectValue('en');

      expect(chosen).toEqual(['en']);
    });

    it('does not choose a value the keys stepped to once the focus left it', () => {
      step('ArrowDown', 'en');
      leave();

      const enter = press('Enter');

      expect(chosen).toEqual([]);
      expect(enter.defaultPrevented).toBe(false);
      expect(component.value()).toBe('en');
    });

    it.each([
      {
        name: 'keeps a value the keys stepped to that the app writes back unchanged',
        written: 'en',
        result: ['en'],
      },
      {
        name: 'drops a value the keys stepped to that the app writes over',
        written: 'de',
        result: [],
      },
    ])('$name', ({ written, result }) => {
      step('ArrowDown', 'en');
      component.writeValue(written);

      press('Enter');

      expect(chosen).toEqual(result);
    });
  });

  describe('in a reactive form', () => {
    @Component({
      imports: [L8cSelectComponent, ReactiveFormsModule],
      template: `<l8c-select
        [formControl]="control"
        [options]="options"
        placeholder="Choose..."
      />`,
    })
    class HostComponent {
      readonly control = new FormControl('');
      readonly options = options;
    }

    it('keeps the chosen value in the control and shows the placeholder only without one', async () => {
      const host = TestBed.createComponent(HostComponent);
      host.detectChanges();
      const select: HTMLSelectElement = host.nativeElement.querySelector('select');
      expect(select.value).toBe('');
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Choose...');

      select.value = 'de';
      select.dispatchEvent(new Event('change'));
      await nextTask();
      host.detectChanges();

      expect(host.componentInstance.control.value).toBe('de');
      expect(select.value).toBe('de');

      host.componentInstance.control.setValue('');
      host.detectChanges();
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Choose...');
    });
  });

  it('should apply a value written before the options arrive', () => {
    fixture.componentRef.setInput('options', []);
    fixture.detectChanges();
    component.writeValue('en');
    fixture.detectChanges();

    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();

    expect(selectElement().value).toBe('en');
  });

  it('should update the value via writeValue', () => {
    component.writeValue('de');
    expect(component.value()).toBe('de');

    component.writeValue(null as unknown as string);
    expect(component.value()).toBe('');
  });

  it('should disable the select via setDisabledState', () => {
    component.setDisabledState(true);
    fixture.detectChanges();

    expect(selectElement().disabled).toBe(true);
    expect(component.disabled()).toBe(true);
  });

  it('should track focus state and call onTouched on blur', () => {
    let touched = false;
    component.registerOnTouched(() => (touched = true));

    selectElement().dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(component.isFocused()).toBe(true);

    selectElement().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(component.isFocused()).toBe(false);
    expect(touched).toBe(true);
  });

  it('should show the error message', () => {
    fixture.componentRef.setInput('error', 'Required field');
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.error-message');
    expect(error.textContent.trim()).toBe('Required field');
  });
  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('renders no options for a non-array and drops empty entries', () => {
      fixture.componentRef.setInput('options', 'de,en' as unknown as SelectOption[]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('option').length).toBe(0);

      fixture.componentRef.setInput('options', [options[0], null] as unknown as SelectOption[]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('option').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('reads a bare required attribute and rejects other text', () => {
      fixture.componentRef.setInput('required', '');
      fixture.detectChanges();
      expect(selectElement().required).toBe(true);

      fixture.componentRef.setInput('required', 'nope');
      fixture.detectChanges();
      expect(selectElement().required).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});

describe('L8cSelectComponent size', () => {
  it.each([
    { name: 'is compact in a row that l8c-table edits and in a compact l8c-table', compact: true },
    { name: 'keeps its size everywhere else', compact: false },
  ])('$name', ({ compact }) => {
    TestBed.configureTestingModule({
      providers: compact ? [{ provide: COMPACT_FIELD, useValue: true }] : [],
    });
    const fixture = TestBed.createComponent(L8cSelectComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.classList.contains('compact')).toBe(compact);
  });
});
