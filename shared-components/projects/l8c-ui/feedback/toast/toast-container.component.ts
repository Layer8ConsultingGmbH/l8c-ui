import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { L8cToastComponent } from './toast.component';
import { L8cToastService } from './toast.service';
import { StringInput, oneOf, stringInput } from '@l8c/ui/internal';
import { TOAST_POSITIONS, ToastPosition } from './toast.model';

/**
 * Shows the toasts of `L8cToastService` fixed below the top navigation, top
 * right or centred, oldest first. Place it once in the app shell, so toasts
 * show on every page and survive navigation.
 */
@Component({
  selector: 'l8c-toast-container',
  imports: [L8cToastComponent],
  host: {
    '[attr.data-position]': 'position()',
  },
  template: `
    @for (toast of toasts.toasts(); track toast.id) {
      <l8c-toast
        [tone]="toast.tone"
        [message]="toast.message"
        [dismissLabel]="dismissLabel()"
        (dismissed)="toasts.dismiss(toast.id)"
      />
    }
  `,
  styles: `
    :host {
      position: fixed;
      top: calc(var(--top-nav-min-height, 64px) + 12px);
      right: var(--spacing-lg, 20px);
      z-index: 2000;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
      /* Keeps every toast inside narrow viewports */
      max-width: calc(100vw - 2 * var(--spacing-lg, 20px));
      pointer-events: none;
    }

    /* Centred under the top navigation, as wide as at the top right */
    :host([data-position='top-center']) {
      left: 0;
      right: 0;
      margin-inline: auto;
      width: fit-content;
      align-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cToastContainerComponent {
  protected readonly toasts = inject(L8cToastService);

  /** Accessible name and tooltip of the dismiss button of error toasts */
  dismissLabel = input<string, StringInput>('Close', {
    transform: stringInput('l8c-toast-container', 'dismissLabel', 'Close'),
  });
  /** `top-center` centres the toasts below the top navigation; default `top-right` */
  position = input<ToastPosition, ToastPosition | null | undefined>('top-right', {
    transform: oneOf('l8c-toast-container', 'position', TOAST_POSITIONS, 'top-right'),
  });
}
