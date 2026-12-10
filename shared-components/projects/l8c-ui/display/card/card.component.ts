import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  BooleanInput,
  booleanInput,
  oneOf,
  optionalStringInput,
  StringInput,
} from '@l8c/ui/internal';

const CARD_ELEVATIONS = ['none', 'low', 'medium', 'high'] as const;
const CARD_PADDINGS = ['none', 'small', 'medium', 'large'] as const;
const CARD_SURFACES = ['solid', 'glass'] as const;
type CardElevation = (typeof CARD_ELEVATIONS)[number];
type CardPadding = (typeof CARD_PADDINGS)[number];
type CardSurface = (typeof CARD_SURFACES)[number];

function expandedInput(value: BooleanInput): boolean | undefined {
  return value === null || value === undefined
    ? undefined
    : booleanInput('l8c-card', 'isExpanded')(value);
}

/** Surface for grouped content with an optional header, footer and collapse button */
@Component({
  selector: 'l8c-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // A static title attribute on the host would show as a browser tooltip over the whole card.
  host: { '[attr.title]': 'null' },
})
export class L8cCardComponent {
  readonly title = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-card', 'title'),
  });
  readonly subtitle = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-card', 'subtitle'),
  });
  /** Short label in capitals above the title */
  readonly eyebrow = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-card', 'eyebrow'),
  });
  /** `glass` is a translucent pane with a backdrop blur for cards over an image or gradient. Default `solid` */
  readonly surface = input<CardSurface, CardSurface | null | undefined>('solid', {
    transform: oneOf('l8c-card', 'surface', CARD_SURFACES, 'solid'),
  });
  readonly elevation = input<CardElevation, CardElevation | null | undefined>('low', {
    transform: oneOf('l8c-card', 'elevation', CARD_ELEVATIONS, 'low'),
  });
  readonly clickable = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-card', 'clickable'),
  });
  readonly padding = input<CardPadding, CardPadding | null | undefined>('medium', {
    transform: oneOf('l8c-card', 'padding', CARD_PADDINGS, 'medium'),
  });
  readonly collapsible = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-card', 'collapsible'),
  });
  /** Controls the collapsed state from outside; left unset, the card manages it itself */
  readonly isExpanded = input<boolean | undefined, BooleanInput>(undefined, {
    transform: expandedInput,
  });

  readonly cardClick = output<void>();
  readonly expandedChange = output<boolean>();

  readonly isHovered = signal(false);
  readonly collapsed = signal(false);

  readonly elevationClass = computed(() => `elevation-${this.elevation()}`);
  readonly paddingClass = computed(() => `padding-${this.padding()}`);

  constructor() {
    effect(() => {
      const value = this.isExpanded();
      if (value !== undefined && untracked(this.collapsible)) {
        this.collapsed.set(!value);
      }
    });
  }

  onClick(event: Event) {
    if (this.clickable()) {
      this.cardClick.emit();
    }
  }

  toggleCollapse(event: Event) {
    event.stopPropagation();
    const newCollapsedState = !this.collapsed();
    this.collapsed.set(newCollapsedState);
    this.expandedChange.emit(!newCollapsedState);
  }
}
