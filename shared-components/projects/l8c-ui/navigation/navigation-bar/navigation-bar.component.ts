import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  arrayInput,
  booleanInput,
  numberInput,
  stringInput,
  warnInvalidInput,
  type BooleanInput,
  type NumberInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-navigation-bar';

function integerPositions(name: string, positions: readonly number[]): number[] {
  const valid = positions.filter((p) => typeof p === 'number' && Number.isInteger(p));
  if (valid.length !== positions.length) {
    warnInvalidInput(C, name, positions, 'dropped entries that are no integer');
  }
  return valid;
}

/**
 * Sticky navigation bar for stepping through a list of numbered items: one
 * button per 1-based position, previous and next, a jump field, and optional
 * back link, done button and a toggle that hides completed positions.
 * Content marked `navActions` is projected next to the done button.
 */
@Component({
  selector: 'l8c-navigation-bar',
  imports: [FormsModule, L8cButtonComponent, L8cIconComponent],
  templateUrl: './navigation-bar.component.html',
  styleUrls: ['./navigation-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cNavigationBarComponent {
  totalItems = input.required<number, NumberInput>({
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

  /** 1-based positions shown with an info icon instead of their number */
  infoPositions = input<number[], readonly number[] | null | undefined>([], {
    transform: arrayInput(C, 'infoPositions'),
  });

  /** 1-based positions shown muted; the visibility toggle hides them */
  completedPositions = input<number[], readonly number[] | null | undefined>([], {
    transform: arrayInput(C, 'completedPositions'),
  });

  /** Shows the toggle that hides completed positions */
  showVisibilityToggle = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'showVisibilityToggle'),
  });

  /** Most numbered buttons shown at once, as a window that follows the active item */
  maxVisibleItems = input<number, NumberInput>(10, {
    transform: numberInput(C, 'maxVisibleItems', 10, { min: 1, integer: true }),
  });

  /** Shows "active / total" next to the numbers */
  showCount = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'showCount', true) });

  /** Text before the numbers; hidden when empty */
  label = input<string, StringInput>('', { transform: stringInput(C, 'label', '') });
  /** Text before the jump field; hidden when empty */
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

  /** Accessible name of a numbered button, followed by its number */
  itemAriaLabel = input<string, StringInput>('Item', {
    transform: stringInput(C, 'itemAriaLabel', 'Item'),
  });
  /** Accessible name of an info button, followed by its number */
  infoItemAriaLabel = input<string, StringInput>('Info', {
    transform: stringInput(C, 'infoItemAriaLabel', 'Info'),
  });

  /** Emits the 1-based position that was picked */
  itemSelected = output<number>();

  backClicked = output<void>();

  doneClicked = output<void>();

  jumpToValue = signal<string>('');

  itemNumbers = computed<number[]>(() =>
    Array.from({ length: this.totalItems() }, (_, i) => i + 1),
  );

  private infoPositionSet = computed<Set<number>>(
    () => new Set(integerPositions('infoPositions', this.infoPositions())),
  );

  isInfo(itemNumber: number): boolean {
    return this.infoPositionSet().has(itemNumber);
  }

  private completedPositionSet = computed<Set<number>>(
    () => new Set(integerPositions('completedPositions', this.completedPositions())),
  );

  isCompleted(itemNumber: number): boolean {
    return this.completedPositionSet().has(itemNumber);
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
    const max = Math.max(1, this.maxVisibleItems());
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
    const target = all[Math.max(0, firstVisibleIndex - this.maxVisibleItems())];
    this.itemSelected.emit(target);
  }

  onPageAfter(): void {
    const all = this.selectableNumbers();
    const visible = this.visibleNumbers();
    const lastVisibleIndex = all.indexOf(visible[visible.length - 1]);
    const target = all[Math.min(all.length - 1, lastVisibleIndex + this.maxVisibleItems())];
    this.itemSelected.emit(target);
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
    const value = parseInt(this.jumpToValue(), 10);
    if (!isNaN(value) && value >= 1 && value <= this.totalItems()) {
      this.itemSelected.emit(value);
      this.jumpToValue.set('');
    }
  }

  canGoPrevious = computed<boolean>(() => this.activeItem() > 1);

  canGoNext = computed<boolean>(() => this.activeItem() < this.totalItems());
}
