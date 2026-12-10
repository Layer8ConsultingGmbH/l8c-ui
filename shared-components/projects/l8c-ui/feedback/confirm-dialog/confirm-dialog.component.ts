import {
  ChangeDetectionStrategy,
  Component,
  ViewChild,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { L8cDialogComponent } from '@l8c/ui/feedback/dialog';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { BooleanInput, StringInput, booleanInput, oneOf, stringInput } from '@l8c/ui/internal';

const MODES = ['confirm', 'info'] as const;
export type ConfirmDialogMode = (typeof MODES)[number];

/**
 * Modal dialog for a decision (confirm mode: cancel and confirm button) or a
 * message (info mode: one close button), opened via `open()`. Escape and a
 * backdrop click count as dismissing: `cancelled` in confirm mode, `closed`
 * in info mode.
 */
@Component({
  selector: 'l8c-confirm-dialog',
  imports: [L8cDialogComponent, L8cButtonComponent],
  templateUrl: './confirm-dialog.component.html',
  styleUrls: ['./confirm-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cConfirmDialogComponent {
  @ViewChild(L8cDialogComponent) dialog!: L8cDialogComponent;

  /** 'confirm' (default): cancel + confirm. 'info': one close button, no decision */
  mode = input<ConfirmDialogMode, ConfirmDialogMode | null | undefined>('confirm', {
    transform: oneOf('l8c-confirm-dialog', 'mode', MODES, 'confirm'),
  });
  /** Confirm mode: label of the cancel button */
  cancelLabel = input<string, StringInput>('Cancel', {
    transform: stringInput('l8c-confirm-dialog', 'cancelLabel', 'Cancel'),
  });
  /** Confirm mode: label of the action button */
  confirmLabel = input<string, StringInput>('OK', {
    transform: stringInput('l8c-confirm-dialog', 'confirmLabel', 'OK'),
  });
  /** Info mode: label of the single button */
  closeLabel = input<string, StringInput>('Close', {
    transform: stringInput('l8c-confirm-dialog', 'closeLabel', 'Close'),
  });
  /** A click on the backdrop dismisses the dialog like Escape. Default false */
  closeOnBackdrop = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-confirm-dialog', 'closeOnBackdrop', false),
  });

  confirmed = output<void>();
  cancelled = output<void>();
  /** Info mode: the dialog was closed, by its button, Escape or the backdrop */
  closed = output<void>();

  title = signal<string>('');
  message = signal<string>('');

  private confirmLabelOverride = signal<string | null>(null);
  displayConfirmLabel = computed(() => this.confirmLabelOverride() ?? this.confirmLabel());

  private wasConfirmed = false;
  private closing = false;

  /** `confirmLabel` overrides the input of the same name for this call */
  open(title: string, message: string, confirmLabel?: string): void {
    this.title.set(title);
    this.message.set(message);
    this.confirmLabelOverride.set(confirmLabel ?? null);
    this.wasConfirmed = false;
    this.dialog.open();
  }

  close(): void {
    this.closeDialog();
    if (this.mode() === 'info') {
      this.closed.emit();
    } else if (!this.wasConfirmed) {
      this.cancelled.emit();
    }
    this.wasConfirmed = false;
  }

  onConfirm(): void {
    this.wasConfirmed = true;
    this.confirmed.emit();
    this.closeDialog();
    this.wasConfirmed = false;
  }

  protected onDialogClosed(): void {
    if (this.closing) {
      return;
    }
    if (this.mode() === 'info') {
      this.closed.emit();
    } else {
      this.cancelled.emit();
    }
  }

  private closeDialog(): void {
    this.closing = true;
    this.dialog.close();
    this.closing = false;
  }
}
