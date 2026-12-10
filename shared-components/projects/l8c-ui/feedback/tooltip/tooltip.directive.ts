import {
  DestroyRef,
  Directive,
  ElementRef,
  HostListener,
  Renderer2,
  inject,
  input,
} from '@angular/core';

import {
  NumberInput,
  StringInput,
  numberInput,
  oneOf,
  optionalStringInput,
} from '@l8c/ui/internal';

const TOOLTIP_PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const;
export type TooltipPlacement = (typeof TOOLTIP_PLACEMENTS)[number];

let nextId = 0;

const GAP_PX = 6;

/**
 * Short text hint on hover and keyboard focus, for icon buttons and
 * truncated labels. It describes the element (`aria-describedby`) and does
 * not name it, and is rendered into `<body>`, so no container clips it.
 */
@Directive({
  selector: '[l8cTooltip]',
})
export class L8cTooltipDirective {
  /** The hint; nothing shows while it is empty */
  text = input<string | undefined, StringInput>('', {
    alias: 'l8cTooltip',
    transform: optionalStringInput('l8cTooltip', 'l8cTooltip'),
  });
  /** Side of the element the tooltip sits on; no automatic flipping */
  placement = input<TooltipPlacement, TooltipPlacement | null | undefined>('top', {
    alias: 'tooltipPlacement',
    transform: oneOf('l8cTooltip', 'tooltipPlacement', TOOLTIP_PLACEMENTS, 'top'),
  });
  /** Delay before showing, in milliseconds */
  delay = input<number, NumberInput>(300, {
    alias: 'tooltipDelay',
    transform: numberInput('l8cTooltip', 'tooltipDelay', 300, { min: 0 }),
  });

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private readonly id = `l8c-tooltip-${nextId++}`;

  private tooltip: HTMLElement | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private describing = false;
  private describedByBefore: string | null = null;
  private stopListeningToScroll?: () => void;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  get isOpen(): boolean {
    return this.tooltip !== null;
  }

  @HostListener('mouseenter')
  @HostListener('focusin')
  protected onEnter(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(), Math.max(0, this.delay()));
  }

  @HostListener('mouseleave')
  @HostListener('focusout')
  @HostListener('mousedown')
  protected onLeave(): void {
    this.hide();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.hide();
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  protected onViewportChange(): void {
    if (this.tooltip) {
      this.position(this.tooltip);
    }
  }

  private show(): void {
    const text = (this.text() ?? '').trim();
    if (this.tooltip || !text || typeof document === 'undefined') {
      return;
    }
    const element = this.host.nativeElement;
    const tooltip = this.renderer.createElement('span') as HTMLElement;
    this.renderer.setAttribute(tooltip, 'role', 'tooltip');
    this.renderer.setAttribute(tooltip, 'id', this.id);
    this.renderer.addClass(tooltip, 'l8c-tooltip');
    this.renderer.setAttribute(tooltip, 'data-placement', this.placement());
    this.renderer.appendChild(tooltip, this.renderer.createText(text));
    for (const [name, value] of Object.entries(TOOLTIP_STYLE)) {
      this.renderer.setStyle(tooltip, name, value);
    }
    this.renderer.appendChild(document.body, tooltip);
    this.tooltip = tooltip;
    this.position(tooltip);
    this.stopListeningToScroll = this.renderer.listen(
      'document',
      'scroll',
      (event: Event) => this.hideWhenAncestorScrolls(event),
      { capture: true, passive: true },
    );

    if (element.getAttribute('aria-label')?.trim() !== text) {
      this.describing = true;
      this.describedByBefore = element.getAttribute('aria-describedby');
      const described = [this.describedByBefore, this.id].filter(Boolean).join(' ');
      this.renderer.setAttribute(element, 'aria-describedby', described);
    }
  }

  private hideWhenAncestorScrolls(event: Event): void {
    const scrolled = event.target;
    const element = this.host.nativeElement;
    if (scrolled instanceof Element && scrolled !== element && scrolled.contains(element)) {
      this.hide();
    }
  }

  private hide(): void {
    clearTimeout(this.timer);
    if (!this.tooltip) {
      return;
    }
    this.renderer.removeChild(document.body, this.tooltip);
    this.tooltip = null;
    this.stopListeningToScroll?.();
    this.stopListeningToScroll = undefined;
    if (!this.describing) {
      return;
    }
    const element = this.host.nativeElement;
    if (this.describedByBefore) {
      this.renderer.setAttribute(element, 'aria-describedby', this.describedByBefore);
    } else {
      this.renderer.removeAttribute(element, 'aria-describedby');
    }
    this.describing = false;
    this.describedByBefore = null;
  }

  private position(tooltip: HTMLElement): void {
    const anchor = this.host.nativeElement.getBoundingClientRect();
    const size = tooltip.getBoundingClientRect();
    let top: number;
    let left: number;
    switch (this.placement()) {
      case 'bottom':
        top = anchor.bottom + GAP_PX;
        left = anchor.left + anchor.width / 2 - size.width / 2;
        break;
      case 'left':
        top = anchor.top + anchor.height / 2 - size.height / 2;
        left = anchor.left - GAP_PX - size.width;
        break;
      case 'right':
        top = anchor.top + anchor.height / 2 - size.height / 2;
        left = anchor.right + GAP_PX;
        break;
      default:
        top = anchor.top - GAP_PX - size.height;
        left = anchor.left + anchor.width / 2 - size.width / 2;
    }
    const maxLeft = Math.max(GAP_PX, window.innerWidth - size.width - GAP_PX);
    const maxTop = Math.max(GAP_PX, window.innerHeight - size.height - GAP_PX);
    this.renderer.setStyle(tooltip, 'top', `${Math.min(Math.max(GAP_PX, top), maxTop)}px`);
    this.renderer.setStyle(tooltip, 'left', `${Math.min(Math.max(GAP_PX, left), maxLeft)}px`);
  }
}

// Set inline because the tooltip lives in the body, outside any component view
const TOOLTIP_STYLE: Record<string, string> = {
  position: 'fixed',
  'z-index': '1200',
  'box-sizing': 'border-box',
  width: 'max-content',
  'max-width': '260px',
  padding: '0.35rem 0.6rem',
  background: 'var(--surface-3, #1a2436)',
  color: 'var(--text, #e6e9f2)',
  border: '1px solid var(--border-strong, rgba(255, 255, 255, 0.16))',
  'border-radius': 'var(--radius-sm, 4px)',
  'box-shadow': 'var(--shadow-medium, 0 4px 12px rgba(0, 0, 0, 0.3))',
  'font-family': 'var(--font-family, system-ui, sans-serif)',
  'font-size': 'var(--font-size-xs, 0.75rem)',
  'font-weight': 'var(--font-weight-medium, 500)',
  'line-height': 'var(--line-height-normal, 1.4)',
  'white-space': 'normal',
  'overflow-wrap': 'anywhere',
  'pointer-events': 'none',
};
