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
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  arrayInput,
  BooleanInput,
  booleanInput,
  optionalStringInput,
  stringInput,
  StringInput,
  injectCompactField,
} from '@l8c/ui/internal';
import { pickerPanel } from '@l8c/ui/internal/picker';

import { SelectOption } from './select.model';
import {
  SELECT_TYPE_AHEAD_MS,
  SelectTypedText,
  nextEnabledEntry,
  scrollTopToReveal,
  selectEntries,
  typeAhead,
  typedEntry,
} from './select-list';

const LIST_HEIGHT = { max: 320, min: 120 };
const LIST_EDGE_GAP = 4;
const REVEAL_MARGIN = 4;
let nextId = 0;

/**
 * Select with label, placeholder and error line, usable as a form control. The field is a combobox button
 * that opens the list of the design system in the top layer, in every browser and on touch devices; the keys
 * and typed letters drive the list while the focus stays on the field.
 */
@Component({
  selector: 'l8c-select',
  imports: [L8cIconComponent],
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
  /** Every new value from the list, also `""` of the placeholder entry; not for a pick of the current value */
  valueChange = output<string>();
  /** Every pick in the list, also of the current value; never the placeholder */
  valueChosen = output<string>();

  value = signal<string>('');
  isFocused = signal<boolean>(false);

  private readonly id = `l8c-select-${++nextId}`;
  protected readonly labelId = `${this.id}-label`;
  protected readonly listId = `${this.id}-list`;
  protected readonly errorId = `${this.id}-error`;
  protected readonly entries = computed(() =>
    selectEntries(this.options(), this.placeholder() ?? '', this.required()),
  );
  protected readonly offersPlaceholder = computed(
    () => this.entries().length > this.options().length,
  );
  protected readonly selectedOption = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly activeIndex = signal(-1);

  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly popover = pickerPanel({
    anchor: () => this.field()?.nativeElement,
    panel: () => this.list()?.nativeElement,
    trigger: () => this.trigger()?.nativeElement,
    closed: () => this.activeIndex.set(-1),
    heightLimits: LIST_HEIGHT,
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
      this.onListKeydown(event);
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
    const next = event.relatedTarget as Node | null;
    if (this.open() && next && !this.host.contains(next)) {
      this.popover.close(false);
    }
    this.onTouched();
  }

  protected hover(index: number): void {
    if (!this.entries()[index]?.disabled) {
      this.activeIndex.set(index);
    }
  }

  protected pick(entry: SelectOption): void {
    if (entry.disabled) {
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

  private openList(): void {
    if (this.disabled()) {
      return;
    }
    this.typed = { text: '', at: 0 };
    this.activeIndex.set(this.entries().findIndex((entry) => entry.value === this.value()));
    this.popover.open();
    afterNextRender(() => this.revealActive(), { injector: this.injector });
  }

  private onListKeydown(event: KeyboardEvent): void {
    const entries = this.entries();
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
        event.preventDefault();
        this.moveTo(nextEnabledEntry(entries, -1, 1));
        return;
      case 'End':
        event.preventDefault();
        this.moveTo(nextEnabledEntry(entries, entries.length, -1));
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
