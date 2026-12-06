import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  BooleanInput,
  NumberInput,
  booleanInput,
  numberInput,
  oneOf,
  optionalNumberInput,
} from '@l8c/ui/internal';

/** Background of the badge */
export type NotificationBadgeTone = 'primary' | 'error' | 'success' | 'warning';

const TONES: readonly NotificationBadgeTone[] = ['primary', 'error', 'success', 'warning'];
const showTransform = booleanInput('l8c-notification-badge', 'show');

/**
 * Unread count or bare dot pinned to the top right corner of the projected
 * element: an icon-only button, an avatar or a navigation entry (Design
 * System NotificationBadge). Hidden at a count of 0 unless `dot` or `show`
 * is set; counts above `max` read "99+".
 *
 * The badge is decorative for assistive technology (`aria-hidden`): the
 * wrapped control carries the count in its own name, for example
 * `ariaLabel="Notifications, 3 unread"`. It takes no pointer events, so a
 * click on it reaches the control below.
 *
 * ```html
 * <l8c-notification-badge [count]="unread()">
 *   <l8c-button icon="bell" [ariaLabel]="bellLabel()" />
 * </l8c-notification-badge>
 * ```
 */
@Component({
  selector: 'l8c-notification-badge',
  template: `
    <ng-content />
    @if (visible()) {
      <span
        class="notification-badge"
        [class.dot]="dot()"
        [attr.data-tone]="tone()"
        aria-hidden="true"
      >
        @if (!dot()) {
          {{ text() }}
        }
      </span>
    }
  `,
  styleUrls: ['./notification-badge.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cNotificationBadgeComponent {
  /** Unread count; hidden at 0 unless `dot` or `show` is set */
  count = input<number | undefined, NumberInput>(undefined, {
    transform: optionalNumberInput('l8c-notification-badge', 'count', { min: 0, integer: true }),
  });
  /** Counts above this read "max+" */
  max = input<number, NumberInput>(99, {
    transform: numberInput('l8c-notification-badge', 'max', 99, { min: 1, integer: true }),
  });
  tone = input<NotificationBadgeTone, NotificationBadgeTone | null | undefined>('error', {
    transform: oneOf('l8c-notification-badge', 'tone', TONES, 'error'),
  });
  /** A bare dot instead of the number */
  dot = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-notification-badge', 'dot'),
  });
  /** Forces the badge on (`true`) or off (`false`); unset, count and `dot` decide */
  show = input<boolean | undefined, BooleanInput>(undefined, {
    transform: (value) =>
      value === null || value === undefined ? undefined : showTransform(value),
  });

  protected visible = computed(() => this.show() ?? (this.dot() || (this.count() ?? 0) > 0));

  protected text = computed(() => {
    const count = this.count();
    if (count === undefined) {
      return '';
    }
    return count > this.max() ? `${this.max()}+` : String(count);
  });
}
