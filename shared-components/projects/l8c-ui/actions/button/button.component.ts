import {
  Component,
  input,
  output,
  signal,
  computed,
  ChangeDetectionStrategy,
  AfterViewChecked,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { L8cIconComponent, IconName, isIconName } from '@l8c/ui/display/icon';
import {
  BooleanInput,
  booleanInput,
  oneOf,
  optionalOneOf,
  optionalStringInput,
  StringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';

import {
  BUTTON_ACTIONS,
  BUTTON_POPUPS,
  BUTTON_SIZES,
  BUTTON_TONES,
  ButtonAction,
  ButtonIconType,
  ButtonPopup,
  ButtonSize,
  ButtonTone,
} from './button.model';
const BUTTON_TYPES = ['button', 'submit'] as const;

function buttonIcon(value: ButtonIconType | null | undefined): ButtonIconType {
  if (value === null || value === undefined || value === 'none' || isIconName(value)) {
    return value ?? 'none';
  }
  warnInvalidInput('l8c-button', 'icon', value, 'unknown icon name, using "none"');
  return 'none';
}

/**
 * Button with action variants, sizes and an optional icon. Without projected
 * text it becomes a square icon-only button.
 */
@Component({
  selector: 'l8c-button',
  imports: [CommonModule, L8cIconComponent],
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.button-hovered]': 'isHovered()',
    '(mouseenter)': 'isHovered.set(true)',
    '(mouseleave)': 'isHovered.set(false)',
  },
})
export class L8cButtonComponent implements AfterViewChecked {
  action = input<ButtonAction, ButtonAction | null | undefined>('nav', {
    transform: oneOf('l8c-button', 'action', BUTTON_ACTIONS, 'nav'),
  });
  icon = input<ButtonIconType, ButtonIconType | null | undefined>('none', {
    transform: buttonIcon,
  });
  size = input<ButtonSize, ButtonSize | null | undefined>('default', {
    transform: oneOf('l8c-button', 'size', BUTTON_SIZES, 'default'),
  });
  /** Icon-only buttons: semantic color of the icon and the hover border */
  tone = input<ButtonTone, ButtonTone | null | undefined>('default', {
    transform: oneOf('l8c-button', 'tone', BUTTON_TONES, 'default'),
  });
  type = input<'button' | 'submit', 'button' | 'submit' | null | undefined>('button', {
    transform: oneOf('l8c-button', 'type', BUTTON_TYPES, 'button'),
  });
  disabled = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-button', 'disabled'),
  });
  active = input<boolean, BooleanInput>(false, { transform: booleanInput('l8c-button', 'active') });
  /** Fully rounded ends; an icon-only button becomes round. Only the shape changes */
  pill = input<boolean, BooleanInput>(false, { transform: booleanInput('l8c-button', 'pill') });
  /** Soft shadow in the accent color under the button, kept on hover; none while disabled */
  raised = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-button', 'raised'),
  });
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-button', 'ariaLabel'),
  });
  /** `aria-haspopup` of the button, the kind of popup it opens; without it the button has none */
  ariaHaspopup = input<ButtonPopup | undefined, ButtonPopup | null | undefined>(undefined, {
    transform: optionalOneOf('l8c-button', 'ariaHaspopup', BUTTON_POPUPS),
  });

  clicked = output<void>();

  protected isHovered = signal(false);

  private label = viewChild.required<ElementRef<HTMLElement>>('label');
  protected hasText = signal(false);

  ngAfterViewChecked(): void {
    this.hasText.set((this.label().nativeElement.textContent ?? '').trim().length > 0);
  }

  protected iconName = computed<IconName | null>(() => {
    const iconValue = this.icon();
    return iconValue !== 'none' ? iconValue : null;
  });

  protected iconSize = computed(() =>
    this.size() === 'mini' ? 16 : this.size() === 'large' ? 22 : 18,
  );

  onClick(event: Event) {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
