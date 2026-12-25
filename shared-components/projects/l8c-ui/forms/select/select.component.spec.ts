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

  describe('search mode', () => {
    const GROUPS: SelectOption[] = Array.from({ length: 37 }, (_, index) => ({
      value: `g${index + 1}`,
      label: `Group ${index + 1}`,
    }));
    const NORTH: SelectOption[] = [
      { value: 'g24', label: 'Sales Nordics', hint: 'nordics@example.com' },
      { value: 'g28', label: 'Suppliers North', hint: 'north@example.com' },
    ];
    let searched: string[];
    let retried: string[];

    const panel = (): HTMLElement | null => fixture.nativeElement.querySelector('.select-panel');
    const searchInput = (): HTMLInputElement => panel()!.querySelector('input')!;
    const text = (selector: string): string | null =>
      fixture.nativeElement.querySelector(selector)?.textContent.trim() ?? null;
    const searchActive = (): string | null => {
      const id = searchInput().getAttribute('aria-activedescendant');
      return id ? document.getElementById(id)!.textContent!.trim() : null;
    };

    function type(term: string): void {
      searchInput().value = term;
      searchInput().dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    function pressInSearch(key: string): KeyboardEvent {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      searchInput().dispatchEvent(event);
      fixture.detectChanges();
      return event;
    }

    beforeEach(() => {
      searched = [];
      retried = [];
      component.searchRequested.subscribe((term) => searched.push(term));
      component.retryRequested.subscribe((term) => retried.push(term));
      set({
        searchable: true,
        options: GROUPS.slice(0, 10),
        total: 37,
        placeholder: 'Select group',
        required: true,
      });
    });

    it('opens a search input above the entries, gives it the focus and asks for the first options', () => {
      open();

      expect(panel()!.getAttribute('popover')).toBe('manual');
      expect(panel()!.contains(list())).toBe(true);
      expect(list()!.hasAttribute('popover')).toBe(false);
      expect(document.activeElement).toBe(searchInput());
      expect(searchInput().placeholder).toBe('Search…');
      expect(searchInput().getAttribute('aria-label')).toBe('Search');
      expect(searchInput().getAttribute('aria-controls')).toBe(list()!.id);
      expect(searchInput().getAttribute('aria-autocomplete')).toBe('list');
      expect(field().getAttribute('aria-controls')).toBe(list()!.id);
      expect(field().hasAttribute('aria-activedescendant')).toBe(false);
      expect(searched).toEqual(['']);
    });

    it('reports every change of the term, and an empty term again when the list opens anew', () => {
      open();
      type('n');
      type('no');
      pressInSearch('Escape');

      open();

      expect(searchInput().value).toBe('');
      expect(searched).toEqual(['', 'n', 'no', '']);
    });

    it('shows at most 10 of the options the application passes', () => {
      set({ options: GROUPS });
      open();

      expect(labels()).toEqual(GROUPS.slice(0, 10).map((option) => option.label));
    });

    it.each([
      {
        name: 'counts the options shown against the total',
        inputs: {},
        more: '10 of 37 shown · type a more precise term for better matches',
      },
      {
        name: 'counts all options without a total',
        inputs: { options: GROUPS, total: undefined },
        more: '10 of 37 shown · type a more precise term for better matches',
      },
      {
        name: 'fills the numbers into its own text',
        inputs: { moreText: '{shown} von {total} angezeigt' },
        more: '10 von 37 angezeigt',
      },
      { name: 'stays away when all matches are shown', inputs: { total: 10 }, more: null },
      { name: 'stays away while a request runs', inputs: { loading: true }, more: null },
      { name: 'stays away after a failed request', inputs: { loadError: 'Failed' }, more: null },
    ])('$name in the footer', ({ inputs, more }) => {
      set(inputs);
      open();

      expect(text('.select-more')).toBe(more);
    });

    it('dims the entries and shows a spinner in the search input while a request runs', () => {
      open();
      type('nor');

      set({ loading: true });

      const spinner = panel()!.querySelector('.select-search [role="status"]')!;
      expect(spinner.getAttribute('aria-label')).toBe('Loading…');
      expect(list()!.classList).toContain('dimmed');
      expect(list()!.getAttribute('aria-busy')).toBe('true');
      expect(entries().length).toBe(10);
      expect(text('.select-note')).toBeNull();
    });

    it.each([
      {
        name: 'shows Loading on the first request, without entries to dim',
        inputs: { options: [], loading: true },
        note: 'Loading…',
      },
      {
        name: 'shows No matches when the application finds nothing',
        inputs: { options: [], total: 0 },
        note: 'No matches',
      },
      {
        name: 'shows its own text for no matches',
        inputs: { options: [], total: 0, noResultsText: 'Keine Treffer' },
        note: 'Keine Treffer',
      },
    ])('$name', ({ inputs, note }) => {
      open();
      type('xyz');

      set(inputs);

      expect(fixture.nativeElement.querySelector('.select-note').getAttribute('role')).toBe(
        'status',
      );
      expect(text('.select-note')).toBe(note);
      expect(list()!.classList).not.toContain('dimmed');
    });

    it('shows a failed request with Try again, which reports the term and keeps the focus in the search input', () => {
      open();
      type('nor');

      set({ loadError: 'The groups could not be loaded.' });

      const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
      expect(alert.textContent).toContain('The groups could not be loaded.');
      expect(entries()).toEqual([]);
      expect(searchInput().hasAttribute('aria-activedescendant')).toBe(false);

      const retry = alert.querySelector('button')!;
      expect(retry.textContent!.trim()).toBe('Try again');
      retry.click();

      expect(retried).toEqual(['nor']);
      expect(document.activeElement).toBe(searchInput());
    });

    it('shows the label of a value outside the options: selectedLabel, else its label in earlier options, else the value', () => {
      component.writeValue('g28');
      set({ selectedLabel: 'Suppliers North' });
      expect(field().textContent!.trim()).toBe('Suppliers North');
      expect(field().classList).not.toContain('placeholder');

      set({ selectedLabel: undefined, options: NORTH });
      set({ options: GROUPS.slice(0, 10) });
      expect(field().textContent!.trim()).toBe('Suppliers North');

      component.writeValue('g99');
      fixture.detectChanges();
      expect(field().textContent!.trim()).toBe('g99');
    });

    it('offers the placeholder as the first entry of an optional field while nothing is typed', () => {
      set({ placeholder: 'No group', required: false, options: GROUPS.slice(0, 2), total: 2 });
      component.writeValue('g2');
      open();
      expect(labels()).toEqual(['No group', 'Group 1', 'Group 2']);

      type('gr');
      expect(labels()).toEqual(['Group 1', 'Group 2']);

      type('');
      entries()[0].click();
      fixture.detectChanges();

      expect(changed).toEqual(['']);
      expect(chosen).toEqual([]);
      expect(field().textContent!.trim()).toBe('No group');
    });

    it('keeps the placeholder out of the list of a required field', () => {
      set({ options: GROUPS.slice(0, 2), total: 2 });
      open();

      expect(labels()).toEqual(['Group 1', 'Group 2']);
    });

    it('shows the hint of an option muted after its label', () => {
      set({ options: NORTH, total: 2 });
      open();

      expect(labels()).toEqual([
        'Sales Nordics nordics@example.com',
        'Suppliers North north@example.com',
      ]);
      expect(entries()[0].querySelector('.option-label .option-hint')!.textContent).toBe(
        'nordics@example.com',
      );
    });

    it('makes the selected entry active, else the first match, when it opens and after every new list', () => {
      component.writeValue('g3');
      open();
      expect(searchActive()).toBe('Group 3');

      pressInSearch('ArrowDown');
      expect(searchActive()).toBe('Group 4');

      type('north');
      set({ options: NORTH, total: 2 });
      expect(searchActive()).toBe('Sales Nordics nordics@example.com');

      set({ options: [{ ...NORTH[0], disabled: true }, NORTH[1]] });
      expect(searchActive()).toBe('Suppliers North north@example.com');
    });

    it.each([
      { key: 'ArrowDown', active: 'Group 4' },
      { key: 'ArrowUp', active: 'Group 2' },
      { key: 'Home', active: 'Group 1' },
      { key: 'End', active: 'Group 10' },
    ])('moves the active entry on $key in the search input', ({ key, active }) => {
      component.writeValue('g3');
      open();

      const event = pressInSearch(key);

      expect(event.defaultPrevented).toBe(true);
      expect(searchActive()).toBe(active);
    });

    it('leaves letters and Space to the search input', () => {
      open();

      expect(pressInSearch('a').defaultPrevented).toBe(false);
      expect(pressInSearch(' ').defaultPrevented).toBe(false);
      expect(list()).not.toBeNull();
    });

    it('leaves Home and End to the search input while there are no entries', () => {
      set({ options: [], total: 0 });
      open();

      expect(pressInSearch('Home').defaultPrevented).toBe(false);
      expect(pressInSearch('End').defaultPrevented).toBe(false);
    });

    it('picks the active entry with Enter, closes the list and puts the focus on the field', () => {
      open();
      pressInSearch('ArrowDown');

      const enter = pressInSearch('Enter');

      expect(enter.defaultPrevented).toBe(true);
      expect(changed).toEqual(['g2']);
      expect(chosen).toEqual(['g2']);
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
      expect(field().textContent!.trim()).toBe('Group 2');
    });

    it('keeps Enter and the list without an active entry', () => {
      set({ options: [], loading: true });
      open();

      expect(pressInSearch('Enter').defaultPrevented).toBe(true);
      expect(list()).not.toBeNull();
      expect(changed).toEqual([]);
    });

    it('closes only the list on Escape, without a change, and puts the focus on the field', () => {
      const around = vi.fn();
      fixture.nativeElement.addEventListener('keydown', around);
      open();

      const escape = pressInSearch('Escape');

      expect(escape.defaultPrevented).toBe(true);
      expect(around).not.toHaveBeenCalled();
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
      expect(changed).toEqual([]);
    });

    it('closes without a change on Tab and takes the list out of the focus order at once, so the focus moves on from the field', () => {
      open();
      pressInSearch('ArrowDown');
      const closing = panel()!;

      const tab = pressInSearch('Tab');

      expect(tab.defaultPrevented).toBe(false);
      expect(closing.inert).toBe(true);
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
      expect(changed).toEqual([]);
    });

    it('picks with a click and keeps the focus in the search input on a press inside the list', () => {
      open();
      const press = (target: Element) => {
        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        target.dispatchEvent(event);
        return event.defaultPrevented;
      };

      expect(press(entries()[1])).toBe(true);
      expect(press(fixture.nativeElement.querySelector('.select-more'))).toBe(true);
      expect(press(searchInput())).toBe(false);

      entries()[1].click();
      fixture.detectChanges();

      expect(changed).toEqual(['g2']);
      expect(list()).toBeNull();
    });

    it('reports touched when the focus leaves the select, not when it moves into the search input', () => {
      let touched = false;
      component.registerOnTouched(() => (touched = true));
      const other = document.createElement('input');
      document.body.appendChild(other);
      open();

      field().dispatchEvent(new FocusEvent('blur', { relatedTarget: searchInput() }));
      expect(touched).toBe(false);

      searchInput().dispatchEvent(new FocusEvent('blur', { relatedTarget: other }));
      fixture.detectChanges();
      other.remove();

      expect(touched).toBe(true);
      expect(list()).toBeNull();
      expect(changed).toEqual([]);
    });

    it('gives the focus to the field on a press outside, so the field reports leaving', () => {
      open();
      expect(document.activeElement).toBe(searchInput());

      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      fixture.detectChanges();

      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
    });

    it('works with a reactive form and keeps the label of the value the form sets', () => {
      @Component({
        imports: [L8cSelectComponent, ReactiveFormsModule],
        template: `<l8c-select
          searchable
          [formControl]="control"
          [options]="options"
          selectedLabel="Suppliers North"
        />`,
      })
      class SearchFormHostComponent {
        readonly control = new FormControl('g28');
        readonly options = GROUPS.slice(0, 10);
      }
      const host = TestBed.createComponent(SearchFormHostComponent);
      host.detectChanges();
      const combobox: HTMLButtonElement = host.nativeElement.querySelector('[role="combobox"]');
      expect(combobox.textContent!.trim()).toBe('Suppliers North');

      combobox.click();
      host.detectChanges();
      host.nativeElement.querySelectorAll('[role="option"]')[1].click();
      host.detectChanges();

      expect(host.componentInstance.control.value).toBe('g2');
      expect(combobox.textContent!.trim()).toBe('Group 2');
    });
  });

  describe('create entry', () => {
    const createLabel = (text: string) => `Create “${text}”`;
    let created: string[];

    const searchInput = (): HTMLInputElement =>
      fixture.nativeElement.querySelector('.search-input')!;
    const createEntry = (): HTMLElement | null =>
      fixture.nativeElement.querySelector('.select-create');
    const searchActive = (): string | null => {
      const id = searchInput().getAttribute('aria-activedescendant');
      return id ? document.getElementById(id)!.textContent!.trim() : null;
    };

    function type(term: string, options: SelectOption[] = []): void {
      searchInput().value = term;
      searchInput().dispatchEvent(new Event('input'));
      set({ options });
    }

    function pressInSearch(key: string): KeyboardEvent {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      searchInput().dispatchEvent(event);
      fixture.detectChanges();
      return event;
    }

    beforeEach(() => {
      created = [];
      component.createRequested.subscribe((text) => created.push(text));
      set({ searchable: true, placeholder: 'Select group', createLabel });
    });

    it('is the active and only entry without a match, in place of the note', () => {
      open();
      type(' Board ');

      expect(labels()).toEqual(['Create “Board”']);
      expect(searchActive()).toBe('Create “Board”');
      expect(fixture.nativeElement.querySelector('.select-note')).toBeNull();
    });

    it.each([
      { name: 'Enter', pickEntry: () => pressInSearch('Enter') },
      { name: 'a click', pickEntry: () => createEntry()!.click() },
    ])('reports the trimmed text once on $name and changes no value', ({ pickEntry }) => {
      open();
      type(' Board ');

      pickEntry();
      fixture.detectChanges();

      expect(created).toEqual(['Board']);
      expect(changed).toEqual([]);
      expect(chosen).toEqual([]);
      expect(formValues).toEqual([]);
      expect(list()).toBeNull();
      expect(document.activeElement).toBe(field());
    });

    it('keeps Enter from a form around the select', () => {
      open();
      type('Board');

      expect(pressInSearch('Enter').defaultPrevented).toBe(true);
    });

    it('follows partial matches, of which the first stays active, and is reached with the arrow keys and End', () => {
      open();
      type('Customer', OPTIONS.slice(0, 2));

      expect(labels()).toEqual(['Customer portal', 'Customer survey', 'Create “Customer”']);
      expect(searchActive()).toBe('Customer portal');

      pressInSearch('ArrowDown');
      pressInSearch('ArrowDown');
      expect(searchActive()).toBe('Create “Customer”');

      pressInSearch('ArrowDown');
      expect(searchActive()).toBe('Create “Customer”');

      pressInSearch('Home');
      expect(searchActive()).toBe('Customer portal');

      pressInSearch('End');
      pressInSearch('Enter');
      expect(created).toEqual(['Customer']);
    });

    it('is an option of the listbox that is never selected', () => {
      open();
      type('Board');

      expect(createEntry()!.parentElement).toBe(list());
      expect(createEntry()!.getAttribute('role')).toBe('option');
      expect(createEntry()!.getAttribute('aria-selected')).toBe('false');
      expect(createEntry()!.id).toBe(searchInput().getAttribute('aria-activedescendant'));
    });

    it('becomes active under the pointer', () => {
      open();
      type('Customer', OPTIONS.slice(0, 2));

      createEntry()!.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      fixture.detectChanges();

      expect(createEntry()!.classList.contains('active')).toBe(true);
      expect(searchActive()).toBe('Create “Customer”');
    });

    it.each([
      { name: 'an empty text', term: '', inputs: {} },
      { name: 'spaces only', term: '  ', inputs: {} },
      { name: 'the label of an option in another case', term: 'go-LIVE ', inputs: {} },
      { name: 'a failed request', term: 'Board', inputs: { loadError: 'Failed' } },
      { name: 'no createLabel', term: 'Board', inputs: { createLabel: null } },
    ])('is hidden with $name', ({ term, inputs }) => {
      set(inputs);
      open();
      type(term, OPTIONS);

      expect(createEntry()).toBeNull();
    });

    it('is hidden for the label of an option beyond the shown ones', () => {
      const groups = Array.from({ length: 12 }, (_, index) => ({
        value: `g${index}`,
        label: `Group ${index}`,
      }));
      open();
      type('group 11', groups);

      expect(createEntry()).toBeNull();
    });

    it('waits for the answer of a running request, which may hold the text', () => {
      open();
      set({ loading: true });
      type('Board');

      expect(createEntry()).toBeNull();
      pressInSearch('Enter');
      expect(created).toEqual([]);

      set({ loading: false });
      expect(searchActive()).toBe('Create “Board”');
    });

    it('keeps the active entry when the application passes a new function with the same label', () => {
      open();
      type('Customer', OPTIONS.slice(0, 2));
      pressInSearch('ArrowDown');

      set({ createLabel: (text: string) => `Create “${text}”` });

      expect(searchActive()).toBe('Customer survey');
    });

    it('is gone with the text once the application has added and selected the option', () => {
      const board = { value: 'bo', label: 'Board' };
      component.createRequested.subscribe(() => {
        fixture.componentRef.setInput('options', [...OPTIONS, board]);
        component.writeValue(board.value);
      });
      open();
      type('Board');
      pressInSearch('Enter');

      expect(field().textContent!.trim()).toBe('Board');

      open();

      expect(searchInput().value).toBe('');
      expect(createEntry()).toBeNull();
      expect(selected()).toEqual(['Board']);
    });

    it('works in an add picker, which keeps its placeholder', () => {
      set({ resetAfterSelect: true });
      open();
      type('Board');
      pressInSearch('Enter');

      expect(created).toEqual(['Board']);
      expect(field().textContent!.trim()).toBe('Select group');
    });

    it('needs the search mode', () => {
      set({ searchable: false });
      open();

      expect(createEntry()).toBeNull();
      expect(entries().length).toBe(OPTIONS.length + 1);
    });
  });

  describe('without search', () => {
    it('has no search input, reports no term and keeps the label of the options only', () => {
      let searched = 0;
      component.searchRequested.subscribe(() => searched++);
      set({ placeholder: 'Choose project', selectedLabel: 'Archived project' });
      component.writeValue('ar');
      open();

      expect(fixture.nativeElement.querySelector('.select-panel')).toBeNull();
      expect(list()!.getAttribute('popover')).toBe('manual');
      expect(searched).toBe(0);
      expect(field().textContent!.trim()).toBe('Choose project');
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

    it.each([
      { name: 'searchable', value: 'yes', read: false },
      { name: 'loading', value: 'yes', read: false },
      { name: 'total', value: 'many', read: undefined },
      { name: 'loadError', value: {}, read: undefined },
      { name: 'selectedLabel', value: {}, read: undefined },
      { name: 'searchPlaceholder', value: {}, read: 'Search…' },
      { name: 'searchLabel', value: {}, read: 'Search' },
      { name: 'loadingText', value: {}, read: 'Loading…' },
      { name: 'noResultsText', value: {}, read: 'No matches' },
      {
        name: 'moreText',
        value: {},
        read: '{shown} of {total} shown · type a more precise term for better matches',
      },
      { name: 'retryLabel', value: {}, read: 'Try again' },
      { name: 'createLabel', value: 'Create', read: undefined },
    ])('reads an invalid $name as its default and warns', ({ name, value, read }) => {
      fixture.componentRef.setInput(name, value);

      expect((component[name as keyof L8cSelectComponent] as () => unknown)()).toBe(read);
      expect(warn).toHaveBeenCalledTimes(1);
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
