import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationItem } from '@l8c/ui/notifications/notification-list';
import { L8cNotificationCenterComponent } from './notification-center.component';

const ITEMS: NotificationItem[] = [
  { id: 1, text: 'Your vacation was approved.', date: '2026-12-09T09:12:00', read: false },
  {
    id: 2,
    text: 'Your sick report change was rejected.',
    date: '2026-12-08T15:47:00',
    read: false,
  },
  { id: 3, text: 'Your cancellation was confirmed.', date: '2026-11-25T10:05:00', read: true },
];

describe('L8cNotificationCenterComponent', () => {
  let component: L8cNotificationCenterComponent;
  let fixture: ComponentFixture<L8cNotificationCenterComponent>;
  let root: HTMLElement;

  const bell = (): HTMLButtonElement => root.querySelector('button.bell')!;
  const panel = (): HTMLElement | null => root.querySelector('[role="dialog"]');

  function openPanel() {
    bell().click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cNotificationCenterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cNotificationCenterComponent);
    component = fixture.componentInstance;
    root = fixture.nativeElement;
    document.body.appendChild(root);
    fixture.componentRef.setInput('items', ITEMS);
    fixture.detectChanges();
  });

  afterEach(() => root.remove());

  it('names the bell with the unread count and shows it on the badge', () => {
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 2 unread');
    expect(bell().getAttribute('aria-haspopup')).toBe('dialog');
    expect(root.querySelector('.notification-badge')?.textContent?.trim()).toBe('2');
  });

  it('prefers unreadCount and caps the name at max', () => {
    fixture.componentRef.setInput('unreadCount', 140);
    fixture.detectChanges();
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 99+ unread');

    fixture.componentRef.setInput('unreadCount', 0);
    fixture.detectChanges();
    expect(bell().getAttribute('aria-label')).toBe('Notifications');
    expect(root.querySelector('.notification-badge')).toBeNull();
  });

  it('opens and closes the panel on a bell click and reports openChange', () => {
    const states: boolean[] = [];
    component.open.subscribe((open) => states.push(open));

    openPanel();
    expect(panel()).not.toBeNull();
    expect(bell().getAttribute('aria-expanded')).toBe('true');
    expect(bell().getAttribute('aria-controls')).toBe(panel()!.id);
    expect(panel()!.getAttribute('aria-labelledby')).toBe(root.querySelector('h2')!.id);

    bell().click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(bell().getAttribute('aria-expanded')).toBe('false');
    expect(states).toEqual([true, false]);
  });

  it('focuses the panel when it opens', async () => {
    openPanel();
    await fixture.whenStable();

    expect(document.activeElement).toBe(panel());
  });

  it('lists the items as buttons and closes after a pick', () => {
    const picked: NotificationItem[] = [];
    component.itemSelected.subscribe((item) => picked.push(item));
    openPanel();

    const rows = root.querySelectorAll<HTMLButtonElement>('button.notification-item');
    expect(rows.length).toBe(3);
    rows[2].click();
    fixture.detectChanges();

    expect(picked).toEqual([ITEMS[2]]);
    expect(panel()).toBeNull();
  });

  it('emits markAllRead and keeps the panel open', () => {
    let count = 0;
    component.markAllRead.subscribe(() => count++);
    openPanel();

    const markAll = Array.from(root.querySelectorAll<HTMLButtonElement>('.panel-head button')).find(
      (button) => button.textContent?.includes('Mark all as read'),
    )!;
    markAll.click();
    fixture.detectChanges();

    expect(count).toBe(1);
    expect(panel()).not.toBeNull();
  });

  it('hides Mark all as read without unread notifications', () => {
    fixture.componentRef.setInput('unreadCount', 0);
    openPanel();

    expect(root.querySelector('.panel-head')?.textContent).not.toContain('Mark all as read');
  });

  it('emits settings from the gear and closes the panel', () => {
    let count = 0;
    component.settings.subscribe(() => count++);
    openPanel();

    root.querySelector<HTMLButtonElement>('button[aria-label="Notification settings"]')!.click();
    fixture.detectChanges();

    expect(count).toBe(1);
    expect(panel()).toBeNull();
  });

  it('emits showAll from the footer and closes the panel', () => {
    let count = 0;
    component.showAll.subscribe(() => count++);
    openPanel();

    root.querySelector<HTMLButtonElement>('.panel-all')!.click();
    fixture.detectChanges();

    expect(count).toBe(1);
    expect(panel()).toBeNull();
  });

  it('leaves out gear and footer when switched off', () => {
    fixture.componentRef.setInput('settingsButton', false);
    fixture.componentRef.setInput('showAllButton', false);
    openPanel();

    expect(root.querySelector('button[aria-label="Notification settings"]')).toBeNull();
    expect(root.querySelector('.panel-all')).toBeNull();
  });

  it('shows a spinner while loading', () => {
    fixture.componentRef.setInput('loading', true);
    openPanel();

    expect(root.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe(
      'Loading notifications',
    );
    expect(root.querySelector('l8c-notification-list')).toBeNull();
  });

  it('closes on Escape and returns the focus to the bell', () => {
    openPanel();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(bell());
  });

  it('closes on a mousedown outside but not inside', () => {
    openPanel();

    panel()!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();

    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('closes when the focus leaves it', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    openPanel();

    panel()!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
    outside.remove();
  });

  it('opens from the open input with the given panel width', () => {
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('panelWidth', 360);
    fixture.detectChanges();

    expect(panel()?.style.width).toBe('360px');
  });

  it('uses the given labels', () => {
    fixture.componentRef.setInput('label', 'Benachrichtigungen');
    fixture.componentRef.setInput('unreadCountLabel', '{count} ungelesen');
    fixture.componentRef.setInput('showAllLabel', 'Alle anzeigen');
    openPanel();

    expect(bell().getAttribute('aria-label')).toBe('Benachrichtigungen, 2 ungelesen');
    expect(root.querySelector('h2')?.textContent).toBe('Benachrichtigungen');
    expect(root.querySelector('.panel-all')?.textContent?.trim()).toBe('Alle anzeigen');
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('clamps a negative unreadCount to 0 and falls back for panelWidth text and an unknown lang', () => {
      fixture.componentRef.setInput('unreadCount', -1);
      fixture.componentRef.setInput('panelWidth', 'wide');
      fixture.componentRef.setInput('lang', 'fr');
      fixture.detectChanges();

      expect(bell().getAttribute('aria-label')).toBe('Notifications');
      expect(component.panelWidth()).toBe(400);
      expect(component.lang()).toBe('en');
      expect(warn).toHaveBeenCalledTimes(3);
    });

    it('reads bare boolean attributes as true and null labels as the defaults', () => {
      fixture.componentRef.setInput('loading', '');
      fixture.componentRef.setInput('label', null);
      fixture.detectChanges();

      expect(component.loading()).toBe(true);
      expect(component.label()).toBe('Notifications');
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
