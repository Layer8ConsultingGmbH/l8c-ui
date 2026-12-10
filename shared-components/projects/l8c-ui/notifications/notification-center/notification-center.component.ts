import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OutputEmitterRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cIconComponent } from '@l8c/ui/data/icon';
import { L8cNotificationBadgeComponent } from '@l8c/ui/notifications/notification-badge';
import {
  L8cNotificationListComponent,
  NotificationItem,
  NotificationListLang,
} from '@l8c/ui/notifications/notification-list';
import { L8cSpinnerComponent } from '@l8c/ui/feedback/spinner';
import {
  BooleanInput,
  NumberInput,
  StringInput,
  arrayInput,
  booleanInput,
  numberInput,
  oneOf,
  optionalNumberInput,
  stringInput,
} from '@l8c/ui/internal';

const SELECTOR = 'l8c-notification-center';
const LANGS: readonly NotificationListLang[] = ['en', 'de'];

let nextId = 0;

/**
 * The bell of the top bar, left of the account menu (Design System NotificationCenter). A badge
 * on the bell shows the unread count; a click opens a panel under the bell with the newest
 * notifications. Its header holds "Mark all as read" and a gear for the notification settings,
 * its footer "Show all notifications". A pick, the gear and the footer close the panel; Escape
 * closes it and returns the focus to the bell, a click outside or Tab out of it closes it too.
 * The app owns the data; bind `[(open)]` to load the list when the panel opens.
 */
@Component({
  selector: 'l8c-notification-center',
  imports: [
    L8cButtonComponent,
    L8cIconComponent,
    L8cNotificationBadgeComponent,
    L8cNotificationListComponent,
    L8cSpinnerComponent,
  ],
  templateUrl: './notification-center.component.html',
  styleUrls: ['./notification-center.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:mousedown)': 'onDocumentMousedown($event)',
    '(document:keydown.escape)': 'onEscape()',
    '(focusout)': 'onFocusout($event)',
  },
})
export class L8cNotificationCenterComponent {
  /** Newest first; the panel shows all of them, so pass only the newest few */
  items = input<NotificationItem[], readonly NotificationItem[] | null | undefined>([], {
    transform: arrayInput(SELECTOR, 'items'),
  });
  /** Unread count on the bell; unset, the unread entries of `items` */
  unreadCount = input<number | undefined, NumberInput>(undefined, {
    transform: optionalNumberInput(SELECTOR, 'unreadCount', { min: 0, integer: true }),
  });
  /** Counts above this read "max+" */
  max = input<number, NumberInput>(99, {
    transform: numberInput(SELECTOR, 'max', 99, { min: 1, integer: true }),
  });
  open = model<boolean>(false);
  /** Shows a spinner in place of the list */
  loading = input<boolean, BooleanInput>(false, { transform: booleanInput(SELECTOR, 'loading') });
  /** Shows the gear that emits `settings` */
  settingsButton = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'settingsButton', true),
  });
  /** Shows the footer button that emits `showAll` */
  showAllButton = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'showAllButton', true),
  });
  lang = input<NotificationListLang, NotificationListLang | null | undefined>('en', {
    transform: oneOf(SELECTOR, 'lang', LANGS, 'en'),
  });
  label = input<string, StringInput>('Notifications', {
    transform: stringInput(SELECTOR, 'label', 'Notifications'),
  });
  /** Added to the name of the bell; `{count}` is replaced by the unread count */
  unreadCountLabel = input<string, StringInput>('{count} unread', {
    transform: stringInput(SELECTOR, 'unreadCountLabel', '{count} unread'),
  });
  markAllReadLabel = input<string, StringInput>('Mark all as read', {
    transform: stringInput(SELECTOR, 'markAllReadLabel', 'Mark all as read'),
  });
  settingsLabel = input<string, StringInput>('Notification settings', {
    transform: stringInput(SELECTOR, 'settingsLabel', 'Notification settings'),
  });
  showAllLabel = input<string, StringInput>('Show all notifications', {
    transform: stringInput(SELECTOR, 'showAllLabel', 'Show all notifications'),
  });
  emptyLabel = input<string, StringInput>('No notifications.', {
    transform: stringInput(SELECTOR, 'emptyLabel', 'No notifications.'),
  });
  unreadLabel = input<string, StringInput>('Unread', {
    transform: stringInput(SELECTOR, 'unreadLabel', 'Unread'),
  });
  loadingLabel = input<string, StringInput>('Loading notifications', {
    transform: stringInput(SELECTOR, 'loadingLabel', 'Loading notifications'),
  });
  /** Width of the panel in px; never wider than the viewport minus 24px */
  panelWidth = input<number, NumberInput>(400, {
    transform: numberInput(SELECTOR, 'panelWidth', 400, { min: 240, integer: true }),
  });

  itemSelected = output<NotificationItem>();
  markAllRead = output<void>();
  settings = output<void>();
  showAll = output<void>();

  protected readonly panelId = `l8c-notification-center-${nextId++}`;
  protected readonly titleId = `${this.panelId}-title`;

  protected unread = computed(
    () => this.unreadCount() ?? this.items().filter((item) => !item.read).length,
  );
  protected bellLabel = computed(() => {
    const unread = this.unread();
    if (unread === 0) {
      return this.label();
    }
    const count = unread > this.max() ? `${this.max()}+` : String(unread);
    return `${this.label()}, ${this.unreadCountLabel().replace('{count}', count)}`;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly bell = viewChild.required<ElementRef<HTMLButtonElement>>('bell');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  constructor() {
    effect(() => {
      if (this.open()) {
        afterNextRender(() => this.panel()?.nativeElement.focus({ preventScroll: true }), {
          injector: this.injector,
        });
      }
    });
  }

  protected toggle(): void {
    this.open.set(!this.open());
  }

  protected select(item: NotificationItem): void {
    this.open.set(false);
    this.itemSelected.emit(item);
  }

  protected closeThen(action: OutputEmitterRef<void>): void {
    this.open.set(false);
    action.emit();
  }

  protected onDocumentMousedown(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  protected onEscape(): void {
    if (this.open()) {
      this.open.set(false);
      this.bell().nativeElement.focus();
    }
  }

  protected onFocusout(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.open() && next && !this.host.nativeElement.contains(next)) {
      this.open.set(false);
    }
  }
}
