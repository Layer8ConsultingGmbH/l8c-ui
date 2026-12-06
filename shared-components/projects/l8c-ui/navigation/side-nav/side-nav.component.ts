import {
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  TemplateRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { SideNavItem } from './side-nav.model';
import { L8cIconComponent } from '@l8c/ui/core';
import { IconName } from '@l8c/ui/core';
import { L8cTooltipDirective } from '@l8c/ui/core';
import {
  arrayInput,
  cssLengthInput,
  numberInput,
  optionalStringInput,
  stringInput,
  type CssLengthInput,
  type NumberInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-side-nav';

/** Default localStorage key of the open groups; localStorage is per origin, so each app keeps its own */
const SIDE_NAV_GROUPS_STORAGE_KEY = 'l8c-side-nav-open-groups';

let nextId = 0;

/** What decides which groups are open: the storage and the active entry with its group */
interface GroupSource {
  storageKey: string | undefined;
  active: string | undefined;
  activeGroup: string | undefined;
}

/**
 * Collapsible side navigation rail. An item with `children` is a group:
 * its row only opens and closes the sub-items (a chevron on the right) and
 * never emits `itemSelected`. Several groups can be open at once, the group
 * of the `active` entry opens on its own whenever `active` changes, and the
 * open groups are remembered in localStorage under `groupsStorageKey`.
 * Sub-items stand indented beside a guide line; a closed group keeps them in
 * the DOM, hidden and inert. Collapsed, a group opens a flyout next to the
 * rail instead.
 *
 * Items and sub-items with `href` render as links, so Ctrl click and
 * "Open in new tab" work; a plain click emits `itemSelected` and prevents
 * the browser navigation. Routing stays with the host app. Template slots
 * (`topTemplate`, `headerTemplate`, `footerTemplate`) take host content
 * such as a product switcher; `top` and `footer` render on both rails and
 * get the collapsed state as their implicit context (`let-collapsed`),
 * `header` only on the expanded rail.
 *
 * An item or sub-item with `helpLink` gets a help link (circle-help) next
 * to its entry that opens the page in a new tab - never inside it, so a
 * click on the link never selects the item. Its accessible name is
 * `<helpLabel>: <item label>`. Help links show on the expanded rail only.
 */
@Component({
  selector: 'l8c-side-nav',
  imports: [NgTemplateOutlet, L8cIconComponent, L8cTooltipDirective],
  templateUrl: './side-nav.component.html',
  styleUrls: ['./side-nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:mousedown)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class L8cSideNavComponent {
  items = input<SideNavItem[], readonly SideNavItem[] | null | undefined>([], {
    transform: arrayInput(C, 'items'),
  });
  active = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(C, 'active'),
  });
  itemSelected = output<string>();
  collapsedChange = output<boolean>();

  width = input<number, NumberInput>(240, {
    transform: numberInput(C, 'width', 240, { min: 0, integer: true }),
  });
  collapsedWidth = input<number, NumberInput>(68, {
    transform: numberInput(C, 'collapsedWidth', 68, { min: 0, integer: true }),
  });
  /** Distance from the top as a CSS length; a px number gets its unit */
  topOffset = input<number | string, CssLengthInput>('0px', {
    transform: cssLengthInput(C, 'topOffset', '0px'),
  });
  /** `topOffset` as the CSS value for `style.top` */
  topOffsetCss = computed<string>(() => {
    const offset = this.topOffset();
    return typeof offset === 'number' ? `${offset}px` : offset;
  });

  // Labels of the collapse toggle; pass translated values from the host app
  collapseLabel = input<string, StringInput>('Collapse', {
    transform: stringInput(C, 'collapseLabel', 'Collapse'),
  });
  expandLabel = input<string, StringInput>('Expand', {
    transform: stringInput(C, 'expandLabel', 'Expand'),
  });
  /** Tooltip of the help links; their accessible name is `<helpLabel>: <item label>` */
  helpLabel = input<string, StringInput>('Open user guide', {
    transform: stringInput(C, 'helpLabel', 'Open user guide'),
  });
  /**
   * localStorage key under which the open groups are remembered. `null` or
   * an empty string remembers nothing: then only the group of the active
   * entry is open after a reload.
   */
  groupsStorageKey = input<string | undefined, StringInput>(SIDE_NAV_GROUPS_STORAGE_KEY, {
    transform: optionalStringInput(C, 'groupsStorageKey'),
  });

  // Template inputs for slots
  topTemplate = input<TemplateRef<any> | null>(null);
  headerTemplate = input<TemplateRef<any> | null>(null);
  footerTemplate = input<TemplateRef<any> | null>(null);

  collapsed = signal<boolean>(false);
  hoverItem = signal<string | null>(null);
  flyoutItem = signal<string | null>(null);
  flyoutTop = signal<number>(0);

  private elementRef = inject(ElementRef);
  private document = inject(DOCUMENT);
  private readonly id = `l8c-side-nav-${nextId++}`;

  /** Changes only with the storage key or the active entry, not with every new `items` array */
  private readonly groupSource = computed<GroupSource>(
    () => ({
      storageKey: this.groupsStorageKey(),
      active: this.active(),
      activeGroup: this.groupOf(this.active())?.key,
    }),
    {
      equal: (a, b) =>
        a.storageKey === b.storageKey && a.active === b.active && a.activeGroup === b.activeGroup,
    },
  );

  /**
   * Keys of the open groups: the remembered ones plus the group of the
   * active entry, added again whenever the active entry changes. Closing
   * that group on the same page keeps it closed.
   */
  readonly openGroups = linkedSignal<GroupSource, readonly string[]>({
    source: this.groupSource,
    computation: (source, previous) => {
      const open =
        previous && previous.source.storageKey === source.storageKey
          ? previous.value
          : this.readOpenGroups(source.storageKey);
      return source.activeGroup && !open.includes(source.activeGroup)
        ? [...open, source.activeGroup]
        : open;
    },
  });

  constructor() {
    effect(() => this.writeOpenGroups(this.groupsStorageKey(), this.openGroups()));
  }

  toggleCollapse(): void {
    this.flyoutItem.set(null);
    this.collapsed.update((c) => {
      const newValue = !c;
      this.collapsedChange.emit(newValue);
      return newValue;
    });
  }

  handleNavigate(key: string): void {
    this.flyoutItem.set(null);
    this.itemSelected.emit(key);
  }

  handleItemClick(item: SideNavItem, event: MouseEvent): void {
    if (this.isGroup(item)) {
      // A group never navigates: expanded it opens or closes its sub-items,
      // collapsed it opens or closes the flyout next to the rail
      if (this.collapsed()) {
        if (this.flyoutItem() === item.key) {
          this.flyoutItem.set(null);
        } else {
          const target = event.currentTarget as HTMLElement;
          this.flyoutTop.set(target.getBoundingClientRect().top);
          this.flyoutItem.set(item.key);
        }
        return;
      }
      this.toggleGroup(item.key);
      return;
    }
    this.handleEntryClick(item.key, item.href, event);
  }

  /**
   * Click on a page entry. With an `href`, a click with Ctrl, Cmd, Shift or
   * Alt stays with the browser (new tab or window) and a plain click is
   * routed by the host app instead of loading the page.
   */
  handleEntryClick(key: string, href: string | undefined, event: MouseEvent): void {
    if (href) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
    }
    this.handleNavigate(key);
  }

  toggleGroup(key: string): void {
    this.openGroups.update((open) =>
      open.includes(key) ? open.filter((k) => k !== key) : [...open, key],
    );
  }

  onDocumentClick(event: MouseEvent): void {
    if (this.flyoutItem() && !this.elementRef.nativeElement.contains(event.target)) {
      this.flyoutItem.set(null);
    }
  }

  onEscapeKey(): void {
    this.flyoutItem.set(null);
  }

  setHoverItem(key: string | null): void {
    this.hoverItem.set(key);
  }

  isActive(key: string): boolean {
    return this.active() === key;
  }

  isGroup(item: SideNavItem): boolean {
    return !!item.children && item.children.length > 0;
  }

  isOpen(key: string): boolean {
    return this.openGroups().includes(key);
  }

  /** The item is the active entry or the group that holds it */
  isSectionActive(item: SideNavItem): boolean {
    const currentActive = this.active();
    if (currentActive === item.key) return true;
    if (item.children) {
      return item.children.some((child) => child.key === currentActive);
    }
    return false;
  }

  /** Id of the sub-item list of a group, for `aria-controls` */
  groupId(key: string): string {
    return `${this.id}-group-${key}`;
  }

  /** Id of the flyout of a group on the collapsed rail */
  flyoutId(key: string): string {
    return `${this.id}-flyout-${key}`;
  }

  isHovered(key: string): boolean {
    return this.hoverItem() === key;
  }

  getIconName(icon: string | undefined): IconName {
    return (icon || 'house') as IconName;
  }

  helpName(label: string): string {
    return `${this.helpLabel()}: ${label}`;
  }

  private groupOf(key: string | undefined): SideNavItem | undefined {
    if (key === undefined) return undefined;
    return this.items().find((item) => item.children?.some((child) => child.key === key));
  }

  private storage(): Storage | null {
    try {
      return this.document.defaultView?.localStorage ?? null;
    } catch {
      // Access can throw (blocked storage, sandboxed frame)
      return null;
    }
  }

  private readOpenGroups(storageKey: string | undefined): readonly string[] {
    if (!storageKey) return [];
    try {
      const keys: unknown = JSON.parse(this.storage()?.getItem(storageKey) ?? '[]');
      return Array.isArray(keys)
        ? keys.filter((key): key is string => typeof key === 'string')
        : [];
    } catch {
      // A broken value: start with no remembered groups
      return [];
    }
  }

  private writeOpenGroups(storageKey: string | undefined, keys: readonly string[]): void {
    if (!storageKey) return;
    try {
      this.storage()?.setItem(storageKey, JSON.stringify(keys));
    } catch {
      // Storage full or blocked: the open groups last for this page only
    }
  }
}
