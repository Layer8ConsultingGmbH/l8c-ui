import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  computed,
  input,
  output,
} from '@angular/core';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  BooleanInput,
  CssLengthInput,
  StringInput,
  booleanInput,
  cssLengthInput,
  oneOf,
  stringInput,
} from '@l8c/ui/internal';

const CONTENT_LAYOUTS = ['scroll', 'flex'] as const;
type ContentLayout = (typeof CONTENT_LAYOUTS)[number];

/**
 * Modal dialog with a blurred backdrop, a header (title and close button) and
 * a scrollable content area, opened and closed via `open()` and `close()`.
 * `closed` is emitted once per closing, whatever closed the dialog.
 */
@Component({
  selector: 'l8c-dialog',
  imports: [L8cIconComponent],
  templateUrl: './dialog.component.html',
  styleUrls: ['./dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // A static title attribute on the host would show as a native tooltip over the whole dialog
  host: { '[attr.title]': 'null' },
})
export class L8cDialogComponent {
  @ViewChild('dialog') dialogElement!: ElementRef<HTMLDialogElement>;

  title = input<string, StringInput>('', { transform: stringInput('l8c-dialog', 'title', '') });
  showCloseButton = input<boolean, BooleanInput>(true, {
    transform: booleanInput('l8c-dialog', 'showCloseButton', true),
  });
  /** Width as px number or CSS length; unset: `--dialog-width` of an ancestor, else 520px */
  width = input<number | string | undefined, CssLengthInput>(undefined, {
    transform: cssLengthInput('l8c-dialog', 'width', undefined),
  });
  /** 'flex': the content area does not scroll, so its content can pin a footer. Default 'scroll' */
  contentLayout = input<ContentLayout, ContentLayout | null | undefined>('scroll', {
    transform: oneOf('l8c-dialog', 'contentLayout', CONTENT_LAYOUTS, 'scroll'),
  });
  /** A click on the backdrop closes the dialog; the press must start and end there. Default false */
  closeOnBackdrop = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-dialog', 'closeOnBackdrop', false),
  });
  closed = output<void>();

  protected readonly cssWidth = computed<string | null>(() => {
    const width = this.width();
    if (width === undefined || width === null || width === '') {
      return null;
    }
    return typeof width === 'number' ? `${width}px` : width;
  });

  private closeReported = false;
  private pressOnBackdrop = false;

  open(): void {
    this.closeReported = false;
    this.dialogElement.nativeElement.showModal();
  }

  close(): void {
    this.closeReported = true;
    this.dialogElement.nativeElement.close();
    this.closed.emit();
  }

  protected onMouseDown(event: MouseEvent): void {
    this.pressOnBackdrop = this.isOnBackdrop(event);
  }

  protected onClick(event: MouseEvent): void {
    const onBackdrop = this.pressOnBackdrop && this.isOnBackdrop(event);
    this.pressOnBackdrop = false;
    if (onBackdrop && this.closeOnBackdrop()) {
      this.close();
    }
  }

  protected onNativeClose(): void {
    if (this.closeReported) {
      this.closeReported = false;
      return;
    }
    this.closed.emit();
  }

  private isOnBackdrop(event: MouseEvent): boolean {
    const dialog = this.dialogElement.nativeElement;
    if (event.target !== dialog) {
      return false;
    }
    const box = dialog.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  }
}
