import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { L8cSelectComponent } from './select.component';
import { COMPACT_FIELD } from '@l8c/ui/internal';
import { SelectOption } from './select.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

const OPTIONS: SelectOption[] = [
  { value: 'cp', label: 'Customer portal' },
  { value: 'cs', label: 'Customer survey' },
  { value: 'gl', label: 'Go-live' },
  { value: 'in', label: 'Internal', disabled: true },
  { value: 'wr', label: 'Website relaunch' },
];

describe('L8cSelectComponent', () => {
  let component: L8cSelectComponent;
  let fixture: ComponentFixture<L8cSelectComponent>;
  let changed: string[];
  let chosen: string[];
  let formValues: string[];

  const field = (): HTMLButtonElement => fixture.nativeElement.querySelector('[role="combobox"]');
  const list = (): HTMLElement | null => fixture.nativeElement.querySelector('[role="listbox"]');
  const entries = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('[role="option"]'));
  const labels = (): string[] => entries().map((entry) => entry.textContent!.trim());
  const active = (): string | null => {
    const id = field().getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)!.textContent!.trim() : null;
  };
  const selected = (): string[] =>
    entries()
      .filter((entry) => entry.getAttribute('aria-selected') === 'true')
      .map((entry) => entry.textContent!.trim());

  function set(inputs: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  }

  function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    field().dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function open(): void {
    field().click();
    fixture.detectChanges();
  }

  function nextTask(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  function layOut(box: { left: number; top: number; width: number }): void {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const isList = this.matches('[role="listbox"]');
      const { left, top, width } = isList ? { left: 0, top: 0, width: 200 } : box;
      const height = isList ? 200 : 39;
      return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
    });
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [L8cSelectComponent] }).compileComponents();
    fixture = TestBed.createComponent(L8cSelectComponent);
    component = fixture.componentInstance;
    changed = [];
    chosen = [];
    formValues = [];
    component.valueChange.subscribe((value) => changed.push(value));
    component.valueChosen.subscribe((value) => chosen.push(value));
    component.registerOnChange((value: string) => formValues.push(value));
    document.body.appendChild(fixture.nativeElement);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.nativeElement.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('closed field', () => {
    it('is a combobox button that opens a listbox and is collapsed', () => {
      expect(fixture.nativeElement.querySelector('select')).toBeNull();
      expect(field().tagName).toBe('BUTTON');
      expect(field().type).toBe('button');
      expect(field().getAttribute('aria-haspopup')).toBe('listbox');
      expect(field().getAttribute('aria-expanded')).toBe('false');
      expect(field().hasAttribute('aria-controls')).toBe(false);
      expect(list()).toBeNull();
    });

    it('shows the label of the value, or the muted placeholder', () => {
      set({ placeholder: 'Choose project' });
      expect(field().textContent!.trim()).toBe('Choose project');
      expect(field().classList).toContain('placeholder');

      component.writeValue('gl');
      fixture.detectChanges();

      expect(field().textContent!.trim()).toBe('Go-live');
      expect(field().classList).not.toContain('placeholder');
    });

    it('renders the label with a required indicator hidden from screen readers and names the field by it', () => {
      set({ label: 'Project', required: true });

      const label: HTMLElement = fixture.nativeElement.querySelector('.select-label');
      expect(label.textContent).toContain('Project');
      expect(label.querySelector('.required-indicator')!.getAttribute('aria-hidden')).toBe('true');
      expect(field().getAttribute('aria-labelledby')).toBe(label.id);
      expect(field().hasAttribute('aria-label')).toBe(false);
      expect(field().getAttribute('aria-required')).toBe('true');
    });

    it('names the list like the field', () => {
      set({ label: 'Project' });
      open();

      expect(list()!.getAttribute('aria-labelledby')).toBe(field().getAttribute('aria-labelledby'));

      set({ ariaLabel: 'Project on Mon' });

      expect(list()!.getAttribute('aria-label')).toBe('Project on Mon');
      expect(list()!.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('takes its name from ariaLabel before the label', () => {
      set({ label: 'Project', ariaLabel: 'Project on Mon' });

      expect(field().getAttribute('aria-label')).toBe('Project on Mon');
      expect(field().hasAttribute('aria-labelledby')).toBe(false);
    });

    it('shows the error, marks the field invalid and describes it with the error', () => {
      set({ error: 'Choose a project' });

      const error: HTMLElement = fixture.nativeElement.querySelector('.error-message');
      expect(error.textContent!.trim()).toBe('Choose a project');
      expect(field().getAttribute('aria-invalid')).toBe('true');
      expect(field().getAttribute('aria-describedby')).toBe(error.id);
    });
  });

  describe('opening', () => {
    it('opens the list on a click, as wide as the field and at least 200px, and closes it on a second click', () => {
      open();

      expect(field().getAttribute('aria-expanded')).toBe('true');
      expect(field().getAttribute('aria-controls')).toBe(list()!.id);
      expect(list()!.getAttribute('popover')).toBe('manual');
      expect(getComputedStyle(list()!).minWidth).toBe('200px');
      expect(list()!.style.maxHeight).toBe('320px');
      expect(labels()).toEqual(OPTIONS.map((option) => option.label));

      open();

      expect(list()).toBeNull();
      expect(field().getAttribute('aria-expanded')).toBe('false');
    });

    it('ends a list at the right edge 4px inside the window, clear of the scrollbar of the page', () => {
      vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1185);
      layOut({ left: 1100, top: 100, width: 80 });

      open();

      expect(list()!.style.left).toBe(`${1185 - 200 - 4}px`);
    });

    it('follows its field in every frame while open, also when content above moves the field', () => {
      vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
      layOut({ left: 200, top: 100, width: 260 });
      open();
      expect(list()!.style.top).toBe(`${100 + 39 + 6}px`);

      layOut({ left: 200, top: 160, width: 260 });
      vi.advanceTimersToNextFrame();

      expect(list()!.style.top).toBe(`${160 + 39 + 6}px`);
    });

    it('takes the focus with the click that opens the list', () => {
      open();

      expect(document.activeElement).toBe(field());
    });

    it.each([
      { name: 'ArrowDown', key: 'ArrowDown', init: {} },
      { name: 'Alt+ArrowDown', key: 'ArrowDown', init: { altKey: true } },
      { name: 'Space', key: ' ', init: {} },
    ])('opens the list on $name and keeps the key', ({ key, init }) => {
      const event = press(key, init);

      expect(event.defaultPrevented).toBe(true);
      expect(list()).not.toBeNull();
    });

    it.each(['ArrowUp', 'Home', 'End', 'PageDown', 'g'])(
      'does nothing on %s on the closed field and changes no value',
      (key) => {
        const event = press(key);

        expect(event.defaultPrevented).toBe(false);
        expect(list()).toBeNull();
        expect(changed).toEqual([]);
      },
    );

    it('leaves Enter on the closed field to the button, whose click opens the list', () => {
      expect(press('Enter').defaultPrevented).toBe(false);
      expect(list()).toBeNull();
    });

    it('keeps the click of Space on its keyup', () => {
      const keyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
      field().dispatchEvent(keyup);

      expect(keyup.defaultPrevented).toBe(true);
    });

    it('does not open while disabled and closes when it becomes disabled', () => {
      open();
      component.setDisabledState(true);
      fixture.detectChanges();

      expect(list()).toBeNull();
      expect(field().disabled).toBe(true);

      press('ArrowDown');

      expect(list()).toBeNull();
    });
  });

  describe('placeholder', () => {
    it.each([
      {
        name: 'keeps the placeholder of a required field out of the list',
        inputs: { placeholder: 'Choose project', required: true },
        first: 'Customer portal',
      },
      {
        name: 'offers the placeholder of an optional field as the first entry',
        inputs: { placeholder: 'No project' },
        first: 'No project',
      },
      { name: 'offers no empty entry without a placeholder', inputs: {}, first: 'Customer portal' },
    ])('$name', ({ inputs, first }) => {
      set(inputs);
      open();

      expect(labels()[0]).toBe(first);
    });

    it('clears the value with the placeholder entry, reports it as a change and never as a choice', () => {
      set({ placeholder: 'No project' });
      component.writeValue('gl');
      open();

      entries()[0].click();
      fixture.detectChanges();

      expect(component.value()).toBe('');
      expect(changed).toEqual(['']);
      expect(formValues).toEqual(['']);
      expect(chosen).toEqual([]);
      expect(field().textContent!.trim()).toBe('No project');
    });

    it('marks the placeholder entry muted and selected while the value is empty', () => {
      set({ placeholder: 'No project' });
      open();

      expect(entries()[0].classList).toContain('placeholder');
      expect(selected()).toEqual(['No project']);
      expect(entries()[0].querySelector('.option-check')).not.toBeNull();
    });
  });

  describe('active entry', () => {
    it.each([
      {
        name: 'none without a value',
        inputs: { placeholder: 'Choose', required: true },
        value: '',
        result: null,
      },
      { name: 'the selected entry with a value', inputs: {}, value: 'gl', result: 'Go-live' },
      {
        name: 'the placeholder entry in an optional field without a value',
        inputs: { placeholder: 'No project' },
        value: '',
        result: 'No project',
      },
    ])('is $name when the list opens', ({ inputs, value, result }) => {
      set(inputs);
      component.writeValue(value);
      open();

      expect(active()).toBe(result);
    });

    it('marks the active entry for the look and the selected one with aria-selected and a check', () => {
      component.writeValue('gl');
      open();
      press('ArrowDown');

      expect(fixture.nativeElement.querySelector('.select-option.active').textContent.trim()).toBe(
        'Website relaunch',
      );
      expect(selected()).toEqual(['Go-live']);
      expect(entries().map((entry) => !!entry.querySelector('.option-check'))).toEqual([
        false,
        false,
        true,
        false,
        false,
      ]);
      expect(entries()[3].getAttribute('aria-disabled')).toBe('true');
    });

    it('follows a move of the pointer, but not onto a disabled entry', () => {
      open();

      entries()[1].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      fixture.detectChanges();
      expect(active()).toBe('Customer survey');

      entries()[3].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      fixture.detectChanges();
      expect(active()).toBe('Customer survey');
    });
  });

  describe('keys in the open list', () => {
    it.each([
      {
        name: 'ArrowDown without an active entry goes to the first',
        value: '',
        keys: ['ArrowDown'],
        result: 'Customer portal',
      },
      {
        name: 'ArrowUp without an active entry goes to the first',
        value: '',
        keys: ['ArrowUp'],
        result: 'Customer portal',
      },
      {
        name: 'ArrowDown skips a disabled entry',
        value: 'gl',
        keys: ['ArrowDown'],
        result: 'Website relaunch',
      },
      {
        name: 'ArrowDown stops at the last entry',
        value: 'wr',
        keys: ['ArrowDown'],
        result: 'Website relaunch',
      },
      { name: 'ArrowUp moves up', value: 'gl', keys: ['ArrowUp'], result: 'Customer survey' },
      {
        name: 'ArrowUp stops at the first entry',
        value: 'cp',
        keys: ['ArrowUp'],
        result: 'Customer portal',
      },
      {
        name: 'Home goes to the first entry',
        value: 'wr',
        keys: ['Home'],
        result: 'Customer portal',
      },
      {
        name: 'End goes to the last entry',
        value: 'cp',
        keys: ['End'],
        result: 'Website relaunch',
      },
    ])('$name', ({ value, keys, result }) => {
      component.writeValue(value);
      open();

      const events = keys.map((key) => press(key));

      expect(active()).toBe(result);
      expect(events.every((event) => event.defaultPrevented)).toBe(true);
    });

    it.each([
      { name: 'Enter', key: 'Enter' },
      { name: 'Space', key: ' ' },
    ])('picks the active entry with $name, closes and leaves the focus on the field', ({ key }) => {
      field().focus();
      press('ArrowDown');
      press('ArrowDown');

      const event = press(key);

      expect(event.defaultPrevented).toBe(true);
      expect(list()).toBeNull();
      expect(component.value()).toBe('cp');
      expect(changed).toEqual(['cp']);
      expect(formValues).toEqual(['cp']);
      expect(chosen).toEqual(['cp']);
      expect(document.activeElement).toBe(field());
    });

    it('closes without a change on Enter without an active entry and keeps the Enter', () => {
      open();

      expect(press('Enter').defaultPrevented).toBe(true);
      expect(list()).toBeNull();
      expect(changed).toEqual([]);
      expect(chosen).toEqual([]);
    });

    it('closes only the list on Escape, without a change, and keeps the key from everything around it', () => {
      const around = vi.fn();
      field().focus();
      component.writeValue('gl');
      open();
      press('ArrowDown');
      document.body.addEventListener('keydown', around);

      const event = press('Escape');
      document.body.removeEventListener('keydown', around);

      expect(event.defaultPrevented).toBe(true);
      expect(around).not.toHaveBeenCalled();
      expect(list()).toBeNull();
      expect(component.value()).toBe('gl');
      expect(changed).toEqual([]);
      expect(document.activeElement).toBe(field());
    });

    it('closes without a change on Tab and lets the focus move on', () => {
      component.writeValue('gl');
      open();
      press('ArrowDown');

      const event = press('Tab');

      expect(event.defaultPrevented).toBe(false);
      expect(list()).toBeNull();
      expect(changed).toEqual([]);
    });

    it('leaves a key that the app handled before it', () => {
      open();
      fixture.nativeElement.addEventListener('keydown', (event: Event) => event.preventDefault(), {
        capture: true,
        once: true,
      });

      press('Enter');

      expect(list()).not.toBeNull();
    });
  });

  describe('typed letters', () => {
    let now: number;

    beforeEach(() => {
      now = 10_000;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      open();
    });

    const type = (key: string, after = 100): KeyboardEvent => {
      now += after;
      return press(key);
    };

    it('jump to the entry that starts with them and form a prefix within one second', () => {
      expect(type('c').defaultPrevented).toBe(true);
      expect(active()).toBe('Customer portal');

      type('u');
      type('s');
      type('t');
      type('o');
      type('m');
      type('e');
      type('r');
      type(' ');
      type('s');

      expect(active()).toBe('Customer survey');
      expect(list()).not.toBeNull();
    });

    it('move on to the next entry when the same letter comes again', () => {
      type('c');
      type('c');

      expect(active()).toBe('Customer survey');
    });

    it('start a new prefix after one second', () => {
      type('g');
      type('c', 1000);

      expect(active()).toBe('Customer portal');
    });

    it('let Space pick once the typing has paused', () => {
      type('g');
      type(' ', 1000);

      expect(list()).toBeNull();
      expect(chosen).toEqual(['gl']);
    });

    it('ignore a letter with Ctrl', () => {
      expect(type('c', 100).defaultPrevented).toBe(true);
      const event = press('a', { ctrlKey: true });

      expect(event.defaultPrevented).toBe(false);
      expect(active()).toBe('Customer portal');
    });
  });

  describe('pointer', () => {
    it('picks an entry with a click and keeps the focus on the field', () => {
      field().focus();
      open();
      const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      entries()[2].dispatchEvent(mousedown);

      entries()[2].click();
      fixture.detectChanges();

      expect(mousedown.defaultPrevented).toBe(true);
      expect(component.value()).toBe('gl');
      expect(chosen).toEqual(['gl']);
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
    });

    it('does not pick a disabled entry', () => {
      open();

      entries()[3].click();
      fixture.detectChanges();

      expect(list()).not.toBeNull();
      expect(changed).toEqual([]);
      expect(chosen).toEqual([]);
    });

    it('closes without a change on a press outside', () => {
      open();

      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      fixture.detectChanges();

      expect(list()).toBeNull();
      expect(changed).toEqual([]);
    });
  });

  describe('a choice', () => {
    it('reports a pick of the value the field has as a choice, not as a change', () => {
      component.writeValue('gl');
      open();

      press('Enter');

      expect(changed).toEqual([]);
      expect(formValues).toEqual([]);
      expect(chosen).toEqual(['gl']);
    });

    it('closes the list before it reports, so a dialog that a choice opens keeps the focus', () => {
      const dialogButton = document.createElement('button');
      document.body.appendChild(dialogButton);
      component.valueChosen.subscribe(() => dialogButton.focus());
      field().focus();
      open();
      press('ArrowDown');

      press('Enter');

      expect(chosen).toEqual(['cp']);
      expect(document.activeElement).toBe(dialogButton);
      dialogButton.remove();
    });

    it('reports a value of an empty option as a choice when there is no placeholder', () => {
      set({ options: [{ value: '', label: 'Every team' }, ...OPTIONS] });
      component.writeValue('gl');
      open();

      entries()[0].click();

      expect(changed).toEqual(['']);
      expect(chosen).toEqual(['']);
    });
  });

  describe('resetAfterSelect', () => {
    it('reports the choice, then returns to the placeholder', async () => {
      set({ placeholder: 'Add member', resetAfterSelect: true });
      open();
      entries()[2].click();
      expect(component.value()).toBe('cs');

      await nextTask();
      fixture.detectChanges();

      expect(changed).toEqual(['cs']);
      expect(chosen).toEqual(['cs']);
      expect(formValues).toEqual(['cs', '']);
      expect(field().textContent!.trim()).toBe('Add member');
    });

    it('keeps the choice without a placeholder', async () => {
      set({ resetAfterSelect: true });
      open();
      entries()[1].click();

      await nextTask();

      expect(component.value()).toBe('cs');
      expect(formValues).toEqual(['cs']);
    });

    it('reads a bare resetAfterSelect attribute', () => {
      fixture.componentRef.setInput('resetAfterSelect', '');
      expect(component.resetAfterSelect()).toBe(true);
    });
  });

  describe('focus', () => {
    it('tracks the focus and reports touched when it leaves', () => {
      let touched = false;
      component.registerOnTouched(() => (touched = true));

      field().dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      expect(component.isFocused()).toBe(true);
      expect(fixture.nativeElement.querySelector('.select-wrapper').classList).toContain('focused');

      field().dispatchEvent(new FocusEvent('blur'));
      fixture.detectChanges();
      expect(component.isFocused()).toBe(false);
      expect(touched).toBe(true);
    });

    it('closes the list without a change when the focus moves to another control', () => {
      const other = document.createElement('input');
      document.body.appendChild(other);
      open();

      field().dispatchEvent(new FocusEvent('blur', { relatedTarget: other }));
      fixture.detectChanges();
      other.remove();

      expect(list()).toBeNull();
      expect(changed).toEqual([]);
    });
  });

  describe('value', () => {
    it('shows a value written before its option arrives once the option is there', () => {
      set({ options: [], placeholder: 'Choose project' });
      component.writeValue('wr');
      fixture.detectChanges();
      expect(field().textContent!.trim()).toBe('Choose project');

      set({ options: OPTIONS });

      expect(field().textContent!.trim()).toBe('Website relaunch');
    });

    it('reads null as the empty value', () => {
      component.writeValue('cs');
      component.writeValue(null);

      expect(component.value()).toBe('');
    });
  });

  describe('in a reactive form', () => {
    @Component({
      imports: [L8cSelectComponent, ReactiveFormsModule],
      template: `<l8c-select [formControl]="control" [options]="options" placeholder="Choose" />`,
    })
    class ReactiveHostComponent {
      readonly control = new FormControl('');
      readonly options = OPTIONS;
    }

    it('keeps the chosen value in the control and shows the value the control sets', () => {
      const host = TestBed.createComponent(ReactiveHostComponent);
      host.detectChanges();
      const combobox: HTMLButtonElement = host.nativeElement.querySelector('[role="combobox"]');

      combobox.click();
      host.detectChanges();
      host.nativeElement.querySelectorAll('[role="option"]')[3].click();
      host.detectChanges();

      expect(host.componentInstance.control.value).toBe('gl');
      expect(combobox.textContent!.trim()).toBe('Go-live');

      host.componentInstance.control.setValue('');
      host.detectChanges();
      expect(combobox.textContent!.trim()).toBe('Choose');

      host.componentInstance.control.disable();
      host.detectChanges();
      expect(combobox.disabled).toBe(true);
    });
  });

  describe('with ngModel', () => {
    @Component({
      imports: [L8cSelectComponent, FormsModule],
      template: `<l8c-select [(ngModel)]="value" [options]="options" required />`,
    })
    class NgModelHostComponent {
      value = 'cs';
      readonly options = OPTIONS;
    }

    it('shows the bound value and writes a pick back', async () => {
      const host = TestBed.createComponent(NgModelHostComponent);
      host.detectChanges();
      await host.whenStable();
      host.detectChanges();
      const combobox: HTMLButtonElement = host.nativeElement.querySelector('[role="combobox"]');
      expect(combobox.textContent!.trim()).toBe('Customer survey');

      combobox.click();
      host.detectChanges();
      host.nativeElement.querySelectorAll('[role="option"]')[4].click();

      expect(host.componentInstance.value).toBe('wr');
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('lists no options for a non-array and drops empty entries', () => {
      set({ options: 'de,en' as unknown as SelectOption[] });
      open();
      expect(entries().length).toBe(0);

      set({ options: [OPTIONS[0], null] as unknown as SelectOption[] });
      expect(entries().length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('reads a bare required attribute and rejects other text', () => {
      set({ required: '' });
      expect(field().getAttribute('aria-required')).toBe('true');

      set({ required: 'nope' });
      expect(field().hasAttribute('aria-required')).toBe(false);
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
