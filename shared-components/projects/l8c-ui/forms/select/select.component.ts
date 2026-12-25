import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  arrayInput,
  BooleanInput,
  booleanInput,
  NumberInput,
  optionalFunctionInput,
  optionalNumberInput,
  optionalStringInput,
  stringInput,
  StringInput,
  injectCompactField,
} from '@l8c/ui/internal';
import { PanelHeightLimits, pickerPanel } from '@l8c/ui/internal/picker';

import { SelectOption } from './select.model';
import {
  SELECT_SEARCH_LIMIT,
  SELECT_TYPE_AHEAD_MS,
  SelectTypedText,
  creatableText,
  nextEnabledEntry,
  scrollTopToReveal,
  searchEntries,
  searchMoreText,
  selectEntries,
  typeAhead,
  typedEntry,
} from './select-list';

const LIST_HEIGHT: PanelHeightLimits = { max: 320, min: 120 };
const SEARCH_HEIGHT: PanelHeightLimits = { min: 120 };
const LIST_EDGE_GAP = 4;
const REVEAL_MARGIN = 4;
const SEARCH_LIST_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Escape'];
let nextId = 0;

/**
 * Select with label, placeholder and error line, usable as a form control. The field is a combobox button
 * that opens the list of the design system in the top layer; the keys and typed letters drive the list while
 * the focus stays on the field. With `searchable` the list has a search input, and the application loads the
 * options for the term the select reports; with `createLabel` it also offers to create the term.
 */
@Component({
  selector: 'l8c-select',
  imports: [L8cIconComponent, NgTemplateOutlet],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cSelectComponent),
      multi: true,
    },
  ],
})
export class L8cSelectComponent implements ControlValueAccessor {
  protected readonly compact = injectCompactField();
  label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'label'),
  });
  /** Text of the empty field; a field that is not `required` also offers it as the first entry of the list, which clears the value */
  placeholder = input<string | undefined, StringInput>('', {
    transform: stringInput('l8c-select', 'placeholder', ''),
  });
  options = input<SelectOption[], readonly SelectOption[] | null | undefined>([], {
    transform: arrayInput('l8c-select', 'options'),
  });
  disabled = model<boolean>(false);
  /** Marks the label and keeps the placeholder out of the list */
  required = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'required'),
  });
  error = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'error'),
  });
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'ariaLabel'),
  });
  /** Returns to the placeholder after `valueChosen`; no effect without a placeholder */
  resetAfterSelect = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'resetAfterSelect'),
  });
  /** Search mode: a search input in the list, `searchRequested` with the term, at most 10 options shown */
  searchable = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'searchable'),
  });
  /** Search mode: the number of all matches; a larger number than the options shown adds `moreText` below them */
  total = input<number | undefined, NumberInput>(undefined, {
    transform: optionalNumberInput('l8c-select', 'total', { min: 0, integer: true }),
  });
  /** Search mode: dims the entries and shows a spinner in the search input; `loadingText` while there are none */
  loading = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'loading'),
  });
  /** Search mode: the message of a failed request, shown with `retryLabel` instead of the entries */
  loadError = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'loadError'),
  });
  /** Search mode: the label of the value while it is not among the options */
  selectedLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'selectedLabel'),
  });
  searchPlaceholder = input<string, StringInput>('Search…', {
    transform: stringInput('l8c-select', 'searchPlaceholder', 'Search…'),
  });
  /** Accessible name of the search input */
  searchLabel = input<string, StringInput>('Search', {
    transform: stringInput('l8c-select', 'searchLabel', 'Search'),
  });
  /** Shown with a spinner while the first request runs */
  loadingText = input<string, StringInput>('Loading…', {
    transform: stringInput('l8c-select', 'loadingText', 'Loading…'),
  });
  /** Shown when the application passes no options for a term */
  noResultsText = input<string, StringInput>('No matches', {
    transform: stringInput('l8c-select', 'noResultsText', 'No matches'),
  });
  /** Shown below the options while `total` is larger; `{shown}` and `{total}` are replaced by the numbers */
  moreText = input<string, StringInput>(
    '{shown} of {total} shown · type a more precise term for better matches',
    {
      transform: stringInput(
        'l8c-select',
        'moreText',
        '{shown} of {total} shown · type a more precise term for better matches',
      ),
    },
  );
  /** The button next to `loadError`, which emits `retryRequested` */
  retryLabel = input<string, StringInput>('Try again', {
    transform: stringInput('l8c-select', 'retryLabel', 'Try again'),
  });
  /** Search mode: the label of an entry at the end of the list that creates the typed text; no entry without it, for an empty text or for the label of an option, ignoring case */
  createLabel = input<
    ((text: string) => string) | undefined,
    ((text: string) => string) | null | undefined
  >(undefined, {
    transform: optionalFunctionInput('l8c-select', 'createLabel'),
  });
  /** Every new value from the list, also `""` of the placeholder entry; not for a pick of the current value */
  valueChange = output<string>();
  /** Every pick in the list, also of the current value; never the placeholder */
  valueChosen = output<string>();
  /** Search mode: the term to load options for, `""` when the list opens, then after every change */
  searchRequested = output<string>();
  /** Search mode: the term of a failed request after a press on `retryLabel` */
  retryRequested = output<string>();
  /** Search mode: the trimmed text of a pick of the `createLabel` entry; the value stays until the application sets it */
  createRequested = output<string>();

  value = signal<string>('');
  isFocused = signal<boolean>(false);

  private readonly id = `l8c-select-${++nextId}`;
  protected readonly labelId = `${this.id}-label`;
  protected readonly listId = `${this.id}-list`;
  protected readonly errorId = `${this.id}-error`;
  protected readonly term = signal('');
  private readonly shownOptionCount = computed(() =>
    this.searchable()
      ? Math.min(this.options().length, SELECT_SEARCH_LIMIT)
      : this.options().length,
  );
  protected readonly entries = computed(() => {
    const placeholder = this.placeholder() ?? '';
    if (!this.searchable()) {
      return selectEntries(this.options(), placeholder, this.required());
    }
    return this.loadError()
      ? []
      : searchEntries(this.options(), placeholder, this.required(), this.term());
  });
  private readonly newText = computed(() =>
    this.searchable() && this.createLabel() && !this.loading() && !this.loadError()
      ? creatableText(this.options(), this.term())
      : '',
  );
  private readonly newLabel = computed(() => {
    const text = this.newText();
    return text && this.createLabel()?.(text);
  });
  protected readonly createEntry = computed<SelectOption | null>(() => {
    const label = this.newLabel();
    return label ? { value: '', label } : null;
  });
  private readonly reachableEntries = computed(() => {
    const create = this.createEntry();
    return create ? [...this.entries(), create] : this.entries();
  });
  protected readonly offersPlaceholder = computed(
    () => this.entries().length > this.shownOptionCount(),
  );
  protected readonly selectedOption = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  private readonly knownLabel = linkedSignal<
    { value: string; label: string | undefined },
    string | undefined
  >({
    source: () => ({ value: this.value(), label: this.selectedOption()?.label }),
    computation: (now, before) =>
      now.label ?? (before?.source.value === now.value ? before.value : undefined),
  });
  protected readonly fieldLabel = computed(() => {
    const option = this.selectedOption();
    const known = this.knownLabel();
    if (option || !this.searchable() || this.value() === '') {
      return option?.label;
    }
    return this.selectedLabel() || known || this.value();
  });
  protected readonly firstLoad = computed(() => this.loading() && this.options().length === 0);
  protected readonly dimmed = computed(
    () => this.searchable() && this.loading() && !this.firstLoad(),
  );
  protected readonly noMatches = computed(
    () => !this.loading() && !this.loadError() && this.reachableEntries().length === 0,
  );
  protected readonly moreShown = computed(() => {
    const shown = this.shownOptionCount();
    const total = this.total() ?? this.options().length;
    const more = total > shown && !this.loading() && !this.loadError();
    return more ? searchMoreText(this.moreText(), shown, total) : null;
  });
  protected readonly activeIndex = linkedSignal<SelectOption[] | null, number>({
    source: () => (this.searchable() ? this.reachableEntries() : null),
    computation: (entries) => (entries ? untracked(() => this.startIndex()) : -1),
  });

  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly searchPanel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly popover = pickerPanel({
    anchor: () => this.field()?.nativeElement,
    panel: () => (this.searchable() ? this.searchPanel() : this.list())?.nativeElement,
    scroller: () => this.list()?.nativeElement,
    trigger: () => this.trigger()?.nativeElement,
    closed: () => this.onClosed(),
    heightLimits: () => (this.searchable() ? SEARCH_HEIGHT : LIST_HEIGHT),
    edgeGap: LIST_EDGE_GAP,
  });
  protected readonly open = this.popover.isOpen;
  protected readonly activeId = computed(() =>
    this.open() && this.activeIndex() >= 0 ? this.optionId(this.activeIndex()) : null,
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private typed: SelectTypedText = { text: '', at: 0 };

  constructor() {
    effect(() => {
      if (this.disabled() && this.open()) {
        this.popover.close(false);
      }
    });
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected optionId(index: number): string {
    return `${this.id}-option-${index}`;
  }

  protected toggle(): void {
    if (this.open()) {
      this.popover.close(true);
      return;
    }
    // Safari does not focus a clicked button, and the keys of the open list need the focus on the field
    this.trigger()?.nativeElement.focus();
    this.openList();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled() || event.defaultPrevented) {
      return;
    }
    if (this.open()) {
      if (!this.searchable()) {
        this.onListKeydown(event);
      }
      return;
    }
    const plain = !event.ctrlKey && !event.metaKey;
    if ((event.key === 'ArrowDown' && plain) || (event.key === ' ' && plain && !event.altKey)) {
      event.preventDefault();
      this.openList();
    }
  }

  protected onKeyup(event: KeyboardEvent): void {
    // Some browsers click a button on the keyup of Space, after its keydown has opened the list or picked
    if (event.key === ' ') {
      event.preventDefault();
    }
  }

  protected onFocus(): void {
    this.isFocused.set(true);
  }

  protected onBlur(event: FocusEvent): void {
    this.isFocused.set(false);
    this.onFocusLeaving(event);
  }

  protected onSearchInput(event: Event): void {
    const term = (event.target as HTMLInputElement).value;
    this.term.set(term);
    this.searchRequested.emit(term);
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.closeBeforeTab();
    } else if (event.key === 'Enter' && this.activeIndex() < 0) {
      event.preventDefault();
    } else if (SEARCH_LIST_KEYS.includes(event.key)) {
      this.onListKeydown(event);
    }
  }

  protected onSearchBlur(event: FocusEvent): void {
    this.onFocusLeaving(event);
  }

  protected keepSearchFocus(event: MouseEvent): void {
    if (event.target !== this.searchInput()?.nativeElement) {
      event.preventDefault();
    }
  }

  protected retry(): void {
    this.retryRequested.emit(this.term());
    this.searchInput()?.nativeElement.focus();
  }

  protected hover(index: number): void {
    if (!this.reachableEntries()[index]?.disabled) {
      this.activeIndex.set(index);
    }
  }

  protected pick(entry: SelectOption): void {
    if (entry.disabled) {
      return;
    }
    if (entry === this.createEntry()) {
      this.requestCreate();
      return;
    }
    this.popover.close(true);
    if (entry.value !== this.value()) {
      this.value.set(entry.value);
      this.onChange(entry.value);
      this.valueChange.emit(entry.value);
    }
    if (entry.value === '' && this.placeholder()) {
      return;
    }
    this.valueChosen.emit(entry.value);
    if (this.resetAfterSelect() && this.placeholder()) {
      setTimeout(() => this.backToPlaceholder(), 0);
    }
  }

  private requestCreate(): void {
    const text = this.newText();
    this.popover.close(true);
    this.term.set('');
    this.createRequested.emit(text);
  }

  private openList(): void {
    if (this.disabled()) {
      return;
    }
    this.typed = { text: '', at: 0 };
    if (this.searchable()) {
      this.term.set('');
      this.searchRequested.emit('');
    }
    this.activeIndex.set(this.startIndex());
    this.popover.open();
    afterNextRender(
      () => {
        this.searchInput()?.nativeElement.focus();
        this.revealActive();
      },
      { injector: this.injector },
    );
  }

  private startIndex(): number {
    const selected = this.entries().findIndex((entry) => entry.value === this.value());
    return selected >= 0 || !this.searchable()
      ? selected
      : nextEnabledEntry(this.reachableEntries(), -1, 1);
  }

  private onFocusLeaving(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.host.contains(next)) {
      return;
    }
    if (this.open() && next) {
      this.popover.close(false);
    }
    this.onTouched();
  }

  private onClosed(): void {
    this.activeIndex.set(-1);
    const search = this.searchInput()?.nativeElement;
    if (search && search === search.ownerDocument.activeElement) {
      // Angular removes the search input without a blur, so the field takes the focus to report it
      this.trigger()?.nativeElement.focus();
    }
  }

  private closeBeforeTab(): void {
    const panel = this.searchPanel()?.nativeElement;
    this.popover.close(true);
    if (panel) {
      // Angular removes the list only after this key, and Tab has to move on from the field, not into the list
      panel.inert = true;
    }
  }

  private onListKeydown(event: KeyboardEvent): void {
    const entries = this.reachableEntries();
    const active = this.activeIndex();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const step = event.key === 'ArrowDown' || active < 0 ? 1 : -1;
        this.moveTo(nextEnabledEntry(entries, active, step));
        return;
      }
      case 'Home':
      case 'End':
        if (entries.length) {
          event.preventDefault();
          const home = event.key === 'Home';
          this.moveTo(nextEnabledEntry(entries, home ? -1 : entries.length, home ? 1 : -1));
        }
        return;
      case 'Enter':
        event.preventDefault();
        if (active >= 0) {
          this.pick(entries[active]);
        } else {
          this.popover.close(true);
        }
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.popover.close(true);
        return;
      case 'Tab':
        this.popover.close(false);
        return;
      case ' ':
        event.preventDefault();
        if (this.typed.text && Date.now() - this.typed.at < SELECT_TYPE_AHEAD_MS) {
          this.typeLetter(' ');
        } else if (active >= 0) {
          this.pick(entries[active]);
        }
        return;
    }
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      this.typeLetter(event.key);
    }
  }

  private typeLetter(key: string): void {
    this.typed = typeAhead(this.typed, key, Date.now());
    this.moveTo(typedEntry(this.entries(), this.activeIndex(), this.typed.text));
  }

  private moveTo(index: number): void {
    if (index < 0) {
      return;
    }
    this.activeIndex.set(index);
    this.revealActive();
  }

  private revealActive(): void {
    const list = this.list()?.nativeElement;
    const item = list?.children.item(this.activeIndex());
    if (list && item) {
      list.scrollTop = scrollTopToReveal(
        list.getBoundingClientRect(),
        item.getBoundingClientRect(),
        list.scrollTop,
        REVEAL_MARGIN,
      );
    }
  }

  private backToPlaceholder(): void {
    this.value.set('');
    this.onChange('');
  }
}
