import {
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  Signal,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { PanelHeightLimits, showPanel } from './picker-popover';

export interface PickerPanelElements {
  /** The element the panel sits at and is as wide as */
  anchor: () => HTMLElement | undefined;
  panel: () => HTMLElement | undefined;
  /** Takes the focus back when the panel closes with `refocus` */
  trigger: () => HTMLElement | undefined;
  /** Runs after every closing, also after a click outside */
  closed?: () => void;
  /** For a panel whose content scrolls, see `positionPanel`; read on every opening */
  heightLimits?: () => PanelHeightLimits | undefined;
  /** The part of the panel whose content scrolls, the panel itself by default */
  scroller?: () => HTMLElement | undefined;
  /** Space in px to the left and right edges of the window, PANEL_GAP by default */
  edgeGap?: number;
}

export interface PickerPanel {
  readonly isOpen: Signal<boolean>;
  open(): void;
  close(refocus: boolean): void;
}

/** The panel of a picker: shown at its anchor once rendered, closed by a press outside the component. Call it where `inject` works. */
export function pickerPanel(elements: PickerPanelElements): PickerPanel {
  const host: HTMLElement = inject(ElementRef).nativeElement;
  const injector = inject(Injector);
  const document = inject(DOCUMENT);
  const isOpen = signal(false);
  let stopFollowing: (() => void) | null = null;

  const hide = (): void => {
    stopFollowing?.();
    stopFollowing = null;
    isOpen.set(false);
  };
  const closeOnPressOutside = (event: MouseEvent): void => {
    if (isOpen() && !host.contains(event.target as Node)) {
      hide();
      elements.closed?.();
    }
  };

  document.addEventListener('mousedown', closeOnPressOutside);
  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener('mousedown', closeOnPressOutside);
    hide();
  });

  return {
    isOpen: isOpen.asReadonly(),
    open(): void {
      isOpen.set(true);
      afterNextRender(
        () => {
          const anchor = elements.anchor();
          const panel = elements.panel();
          if (anchor && panel && isOpen()) {
            stopFollowing = showPanel(
              anchor,
              panel,
              elements.heightLimits?.(),
              elements.edgeGap,
              elements.scroller?.(),
            );
          }
        },
        { injector },
      );
    },
    close(refocus: boolean): void {
      hide();
      elements.closed?.();
      if (refocus) {
        elements.trigger()?.focus();
      }
    },
  };
}
