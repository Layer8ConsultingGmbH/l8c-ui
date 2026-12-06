import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { IconName, L8cIconComponent } from '@l8c/ui/core';
import { StringInput, arrayInput, oneOf, optionalStringInput } from '@l8c/ui/internal';

const SELECTOR = 'l8c-tabs';
const SIZES = ['large', 'medium'] as const;

/** `large` (default) for page sections, `medium` inside cards */
export type TabsSize = (typeof SIZES)[number];

/** One tab: `key` identifies it in `active`, `icon` stands before the label, `count` after it */
export interface TabItem {
  key: string;
  label: string;
  icon?: IconName;
  count?: number | string | null;
  disabled?: boolean;
}

let nextId = 0;

/**
 * Section tabs that switch between views of one page (Helper Overview:
 * Personal overview · Team overview). The tabs sit on a rail, a hairline
 * across the full width that is the top edge of the content below; the
 * active tab carries a 3px brand underline on the rail. Hover and focus fill
 * the whole tab, so label and underline are always inside them.
 *
 * Project the content of the active tab: it is rendered as the tab panel
 * below the rail. On narrow screens the row scrolls sideways and keeps the
 * active tab in view.
 *
 * Keyboard (automatic activation): Tab enters at the active tab, ArrowLeft /
 * ArrowRight move to the previous / next tab and show it, Home / End to the
 * first / last. Disabled tabs are skipped. Works with `[(active)]`.
 *
 * Not for navigation between pages (that is `l8c-side-nav`).
 */
@Component({
  selector: 'l8c-tabs',
  imports: [L8cIconComponent],
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cTabsComponent {
  readonly tabs = input<TabItem[], readonly TabItem[] | null | undefined>([], {
    transform: arrayInput(SELECTOR, 'tabs'),
  });
  /** Key of the shown tab */
  readonly active = model<string>('');
  readonly size = input<TabsSize, TabsSize | null | undefined>('large', {
    transform: oneOf(SELECTOR, 'size', SIZES, 'large'),
  });
  /** Accessible name of the tab list, e.g. the page title */
  readonly label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'label'),
  });

  protected readonly base = `l8c-tabs-${nextId++}`;
  protected readonly panelId = `${this.base}-panel`;
  protected readonly iconSize = computed(() => (this.size() === 'large' ? 18 : 16));
  private readonly enabled = computed(() => this.tabs().filter((tab) => !tab.disabled));
  /** The tab that Tab enters at: the active one, or the first enabled one without an active tab */
  protected readonly focusKey = computed(() => {
    const active = this.enabled().find((tab) => tab.key === this.active());
    return (active ?? this.enabled()[0])?.key ?? null;
  });

  private readonly row = viewChild<ElementRef<HTMLElement>>('row');
  private readonly injector = inject(Injector);

  constructor() {
    // Keep the active tab in view when the row scrolls on narrow screens
    effect(() => {
      this.active();
      afterNextRender(
        () => {
          const tab =
            this.row()?.nativeElement.querySelector<HTMLElement>('[aria-selected="true"]');
          tab?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        },
        { injector: this.injector },
      );
    });
  }

  protected tabId(key: string): string {
    return `${this.base}-tab-${key}`;
  }

  protected select(tab: TabItem, focus = false): void {
    if (tab.disabled) {
      return;
    }
    this.active.set(tab.key);
    if (focus) {
      const buttons = this.row()?.nativeElement.querySelectorAll<HTMLElement>('[role="tab"]');
      Array.from(buttons ?? [])
        .find((button) => button.dataset['tab'] === tab.key)
        ?.focus();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const enabled = this.enabled();
    if (enabled.length === 0) {
      return;
    }
    const current = enabled.findIndex((tab) => tab.key === this.active());
    let to: number;
    switch (event.key) {
      case 'ArrowLeft':
        to = current - 1;
        break;
      case 'ArrowRight':
        to = current + 1;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = enabled.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.select(enabled[(to + enabled.length) % enabled.length], true);
  }
}
