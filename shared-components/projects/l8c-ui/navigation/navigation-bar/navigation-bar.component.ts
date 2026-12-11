import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  arrayInput,
  booleanInput,
  numberInput,
  optionalOneOf,
  stringInput,
  warnInvalidInput,
  type BooleanInput,
  type NumberInput,
  type StringInput,
} from '@l8c/ui/internal';
import {
  ASSUMED_PART_WIDTHS,
  ASSUMED_ROW_WIDTH,
  acceptsMeasurement,
  fitNavigationBar,
  measureNavigationRow,
  type NavigationBarMetrics,
  type NavigationBarPartWidths,
} from './navigation-bar-fit';
import { NAVIGATION_BAR_TYPES, type NavigationBarType } from './navigation-bar.model';

const C = 'l8c-navigation-bar';

function integerPositions(name: string, positions: readonly number[]): number[] {
  const valid = positions.filter((p) => typeof p === 'number' && Number.isInteger(p));
  if (valid.length !== positions.length) {
    warnInvalidInput(C, name, positions, 'dropped entries that are no integer');
  }
  return valid;
}

/**
 * Slim sticky navigation bar. `item` steps through numbered positions and fits
 * itself to its width; `action` shows the back link, the done button and content
 * marked `navActions`. Without a valid type it shows a red error row. The page
 * sets the sticky offset with `--navigation-bar-top`.
 */
@Component({
  selector: 'l8c-navigation-bar',
  imports: [FormsModule, L8cButtonComponent, L8cIconComponent],
  templateUrl: './navigation-bar.component.html',
  styleUrls: ['./navigation-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cNavigationBarComponent {
  /** `action` renders the back link and done button, `item` the numbered navigation; without either the bar shows an error */
  navigationBarType = input<NavigationBarType | undefined, NavigationBarType | null | undefined>(
    undefined,
    { transform: optionalOneOf(C, 'navigationBarType', NAVIGATION_BAR_TYPES) },
  );

  totalItems = input<number, NumberInput>(0, {
    transform: numberInput(C, 'totalItems', 0, { min: 0, integer: true }),
  });

  /** 1-based position of the active item */
  activeItem = input<number, NumberInput>(1, {
    transform: numberInput(C, 'activeItem', 1, { min: 1, integer: true }),
  });

  /** Text of the back link; hidden when empty */
  backLabel = input<string, StringInput>('', { transform: stringInput(C, 'backLabel', '') });

  /** Text of the done button; hidden when empty */
  doneLabel = input<string, StringInput>('', { transform: stringInput(C, 'doneLabel', '') });

  /** Square top corners and no top border, while the bar is stuck to the edge or to a bar above it; the page sets it */
  docked = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'docked') });

  /** Square bottom corners and no bottom border, while another bar is docked under this one; the page sets it */
  hasDockedBar = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'hasDockedBar'),
  });

  /** 1-based positions shown with an info icon; the numbering, the count and the jump field skip them */
  infoPositions = input<number[], readonly number[] | null | undefined>([], {
    transform: arrayInput(C, 'infoPositions'),
  });

  /** 1-based positions shown muted; the visibility toggle hides them */
  completedPositions = input<number[], readonly number[] | null | undefined>([], {
    transform: arrayInput(C, 'completedPositions'),
  });

  /** 1-based positions with a problem, shown in red; the active one keeps its active look */
  problemPositions = input<number[], readonly number[] | null | undefined>([], {
    transform: arrayInput(C, 'problemPositions'),
  });

  /** Shows the toggle that hides completed positions */
  showVisibilityToggle = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'showVisibilityToggle'),
  });

  /** Most numbered buttons shown at once, as a window that follows the active item; a narrow bar shows fewer */
  maxVisibleItems = input<number, NumberInput>(10, {
    transform: numberInput(C, 'maxVisibleItems', 10, { min: 1, integer: true }),
  });

  /** Shows "active / total" of the numbered positions, unless the bar is too narrow; an active info position shows the number after it */
  showCount = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'showCount', true) });

  /** Text before the numbers; hidden when empty or when the bar is too narrow */
  label = input<string, StringInput>('', { transform: stringInput(C, 'label', '') });
  /** Text before the jump field; hidden when empty or when the bar is too narrow, but still its accessible name */
  jumpLabel = input<string, StringInput>('', { transform: stringInput(C, 'jumpLabel', '') });
  jumpPlaceholder = input<string, StringInput>('#', {
    transform: stringInput(C, 'jumpPlaceholder', '#'),
  });
  hideCompletedLabel = input<string, StringInput>('', {
    transform: stringInput(C, 'hideCompletedLabel', ''),
  });
  showCompletedLabel = input<string, StringInput>('', {
    transform: stringInput(C, 'showCompletedLabel', ''),
  });

  /** Accessible name and tooltip of the button to the previous item */
  previousLabel = input<string, StringInput>('Previous', {
    transform: stringInput(C, 'previousLabel', 'Previous'),
  });
  /** Accessible name and tooltip of the button to the next item */
  nextLabel = input<string, StringInput>('Next', {
    transform: stringInput(C, 'nextLabel', 'Next'),
  });
  /** Accessible name and tooltip of the button to the first item */
  firstLabel = input<string, StringInput>('First', {
    transform: stringInput(C, 'firstLabel', 'First'),
  });
  /** Accessible name and tooltip of the button to the last item */
  lastLabel = input<string, StringInput>('Last', {
    transform: stringInput(C, 'lastLabel', 'Last'),
  });

  /** Accessible name of a numbered button, followed by its number */
  itemAriaLabel = input<string, StringInput>('Item', {
    transform: stringInput(C, 'itemAriaLabel', 'Item'),
  });
  /** Accessible name of an info button, followed by its number among the info positions */
  infoItemAriaLabel = input<string, StringInput>('Info', {
    transform: stringInput(C, 'infoItemAriaLabel', 'Info'),
  });

  /** Added to the accessible name of a button whose position has a problem */
  problemItemAriaLabel = input<string, StringInput>('Problem', {
    transform: stringInput(C, 'problemItemAriaLabel', 'Problem'),
  });

  /** Emits the 1-based position that was picked */
  itemSelected = output<number>();

  backClicked = output<void>();

  doneClicked = output<void>();

  jumpToValue = signal<string>('');

  private itemRow = viewChild<ElementRef<HTMLElement>>('itemRow');

  private knownPartWidths: NavigationBarPartWidths = { ...ASSUMED_PART_WIDTHS };

  private rowMetrics = signal<NavigationBarMetrics>({
    ...ASSUMED_PART_WIDTHS,
    rowWidth: ASSUMED_ROW_WIDTH,
  });

  protected fit = computed(() => fitNavigationBar(this.rowMetrics(), this.maxVisibleItems()));

  constructor() {
    effect((onCleanup) => {
      const row = this.itemRow()?.nativeElement;
      // jsdom has no ResizeObserver; the row then keeps the fit of the assumed width
      if (!row || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.measureRow(row));
      observer.observe(row);
      onCleanup(() => observer.disconnect());
    });
  }

  private measureRow(row: HTMLElement): void {
    const measured = measureNavigationRow(row, this.knownPartWidths);
    if (measured.rowWidth <= 0) {
      return;
    }
    this.knownPartWidths = measured;
    if (acceptsMeasurement(this.fit(), measured, this.maxVisibleItems())) {
      this.rowMetrics.set(measured);
    }
  }

  itemNumbers = computed<number[]>(() =>
    Array.from({ length: this.totalItems() }, (_, i) => i + 1),
  );

  private infoPositionSet = computed<Set<number>>(
    () => new Set(integerPositions('infoPositions', this.infoPositions())),
  );

  isInfo(itemNumber: number): boolean {
    return this.infoPositionSet().has(itemNumber);
  }

  private shownNumbers = computed<number[]>(() => {
    let numbered = 0;
    let info = 0;
    return this.itemNumbers().map((position) => (this.isInfo(position) ? ++info : ++numbered));
  });

  shownNumber(position: number): number {
    return this.shownNumbers()[position - 1] ?? position;
  }

  itemLabel(position: number): string {
    const name = this.isInfo(position) ? this.infoItemAriaLabel() : this.itemAriaLabel();
    return `${name} ${this.shownNumber(position)}`;
  }

  private numberedPositions = computed<number[]>(() =>
    this.itemNumbers().filter((position) => !this.isInfo(position)),
  );

  numberedCount = computed<number>(() => this.numberedPositions().length);

  activeCount = computed<number>(() => {
    const active = this.activeItem();
    const before = this.numberedPositions().filter((position) => position < active).length;
    return this.isInfo(active) ? Math.min(before + 1, this.numberedCount()) : before + 1;
  });

  private completedPositionSet = computed<Set<number>>(
    () => new Set(integerPositions('completedPositions', this.completedPositions())),
  );

  isCompleted(itemNumber: number): boolean {
    return this.completedPositionSet().has(itemNumber);
  }

  private problemPositionSet = computed<Set<number>>(
    () => new Set(integerPositions('problemPositions', this.problemPositions())),
  );

  hasProblem(itemNumber: number): boolean {
    return this.problemPositionSet().has(itemNumber);
  }

  itemButtonLabel(position: number): string {
    const label = this.itemLabel(position);
    return this.hasProblem(position) ? `${label}, ${this.problemItemAriaLabel()}` : label;
  }

  hideCompleted = signal<boolean>(false);

  onToggleCompleted(): void {
    this.hideCompleted.update((value) => !value);
  }

  selectableNumbers = computed<number[]>(() =>
    this.hideCompleted()
      ? this.itemNumbers().filter((num) => !this.completedPositionSet().has(num))
      : this.itemNumbers(),
  );

  visibleNumbers = computed<number[]>(() => {
    const numbers = this.selectableNumbers();
    const max = this.fit().maxVisibleItems;
    if (numbers.length <= max) {
      return numbers;
    }
    const activeIndex = Math.max(
      0,
      numbers.findIndex((num) => num >= this.activeItem()),
    );
    const start = Math.min(Math.max(0, activeIndex - Math.floor(max / 2)), numbers.length - max);
    return numbers.slice(start, start + max);
  });

  hasHiddenBefore = computed<boolean>(() => {
    const visible = this.visibleNumbers();
    return visible.length > 0 && visible[0] !== this.selectableNumbers()[0];
  });

  hasHiddenAfter = computed<boolean>(() => {
    const visible = this.visibleNumbers();
    const all = this.selectableNumbers();
    return visible.length > 0 && visible[visible.length - 1] !== all[all.length - 1];
  });

  onPageBefore(): void {
    const all = this.selectableNumbers();
    const firstVisibleIndex = all.indexOf(this.visibleNumbers()[0]);
    const target = all[Math.max(0, firstVisibleIndex - this.fit().maxVisibleItems)];
    this.itemSelected.emit(target);
  }

  onPageAfter(): void {
    const all = this.selectableNumbers();
    const visible = this.visibleNumbers();
    const lastVisibleIndex = all.indexOf(visible[visible.length - 1]);
    const target = all[Math.min(all.length - 1, lastVisibleIndex + this.fit().maxVisibleItems)];
    this.itemSelected.emit(target);
  }

  showsFirstLast = computed<boolean>(
    () => this.selectableNumbers().length > this.fit().maxVisibleItems,
  );

  private firstSelectable = computed<number | undefined>(() => this.selectableNumbers()[0]);

  private lastSelectable = computed<number | undefined>(() => this.selectableNumbers().at(-1));

  canGoFirst = computed<boolean>(() => this.activeItem() !== this.firstSelectable());

  canGoLast = computed<boolean>(() => this.activeItem() !== this.lastSelectable());

  onFirst(): void {
    const first = this.firstSelectable();
    if (first !== undefined) {
      this.itemSelected.emit(first);
    }
  }

  onLast(): void {
    const last = this.lastSelectable();
    if (last !== undefined) {
      this.itemSelected.emit(last);
    }
  }

  onItemClick(itemNumber: number): void {
    this.itemSelected.emit(itemNumber);
  }

  onPrevious(): void {
    const current = this.activeItem();
    if (current > 1) {
      this.itemSelected.emit(current - 1);
    }
  }

  onNext(): void {
    const current = this.activeItem();
    if (current < this.totalItems()) {
      this.itemSelected.emit(current + 1);
    }
  }

  onJumpTo(): void {
    const position = this.numberedPositions()[parseInt(this.jumpToValue(), 10) - 1];
    if (position !== undefined) {
      this.itemSelected.emit(position);
      this.jumpToValue.set('');
    }
  }

  canGoPrevious = computed<boolean>(() => this.activeItem() > 1);

  canGoNext = computed<boolean>(() => this.activeItem() < this.totalItems());
}
