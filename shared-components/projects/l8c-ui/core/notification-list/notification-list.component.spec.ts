import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  L8cNotificationListComponent,
  NotificationItem,
  formatNotificationDate,
} from './notification-list.component';

const ITEMS: NotificationItem[] = [
  {
    id: 1,
    text: 'Your vacation was approved.',
    date: '2026-12-09T14:05:00',
    read: false,
    icon: 'check',
    tone: 'success',
  },
  { id: 2, text: 'A leave request waits for approval.', date: '2026-12-08', read: true },
];

describe('L8cNotificationListComponent', () => {
  let component: L8cNotificationListComponent;
  let fixture: ComponentFixture<L8cNotificationListComponent>;

  const rows = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.notification-item'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cNotificationListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cNotificationListComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', ITEMS);
    fixture.detectChanges();
  });

  it('renders one row per notification with text and date', () => {
    expect(rows().length).toBe(2);
    expect(rows()[0].querySelector('.notification-date')?.textContent).toBe('09 Dec 2026, 14:05');
    expect(rows()[1].querySelector('.notification-date')?.textContent).toBe('08 Dec 2026');
    expect(rows()[1].querySelector('.notification-text')?.textContent?.trim()).toBe(
      'A leave request waits for approval.',
    );
  });

  it('marks unread rows and announces them to screen readers', () => {
    expect(rows()[0].classList).toContain('unread');
    expect(rows()[1].classList).not.toContain('unread');
    expect(rows()[0].querySelector('.visually-hidden')?.textContent).toBe('Unread: ');
    expect(rows()[1].querySelector('.visually-hidden')).toBeNull();
  });

  it('colors the icon chip by tone and falls back to neutral', () => {
    const chips = fixture.nativeElement.querySelectorAll('.notification-icon');
    expect(chips[0].getAttribute('data-tone')).toBe('success');
    expect(chips[1].getAttribute('data-tone')).toBe('neutral');
  });

  it('renders plain rows unless selectable', () => {
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('emits itemSelected when a selectable row is clicked', () => {
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    const picked: NotificationItem[] = [];
    component.itemSelected.subscribe((item) => picked.push(item));

    (rows()[1] as HTMLButtonElement).click();

    expect(rows()[1].tagName).toBe('BUTTON');
    expect(picked).toEqual([ITEMS[1]]);
  });

  it('shows the empty label without notifications', () => {
    fixture.componentRef.setInput('items', []);
    fixture.componentRef.setInput('emptyLabel', 'Keine Benachrichtigungen.');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ul')).toBeNull();
    expect(fixture.nativeElement.querySelector('.notification-empty').textContent.trim()).toBe(
      'Keine Benachrichtigungen.',
    );
  });

  it('uses German month names with lang de', () => {
    fixture.componentRef.setInput('items', [{ id: 3, text: 'x', date: '2026-03-02' }]);
    fixture.componentRef.setInput('lang', 'de');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.notification-date').textContent).toBe(
      '02 Mär 2026',
    );
  });

  describe('formatNotificationDate', () => {
    it('returns an empty text without a date and the raw text for an invalid one', () => {
      expect(formatNotificationDate(null)).toBe('');
      expect(formatNotificationDate('')).toBe('');
      expect(formatNotificationDate('yesterday')).toBe('yesterday');
    });

    it('formats a Date object in local time', () => {
      expect(formatNotificationDate(new Date(2027, 0, 4, 8, 3))).toBe('04 Jan 2027, 08:03');
    });
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('falls back for items that are no array, an unknown lang and other selectable text', () => {
      fixture.componentRef.setInput('items', 'none' as unknown as NotificationItem[]);
      fixture.componentRef.setInput('lang', 'fr');
      fixture.componentRef.setInput('selectable', 'maybe');
      fixture.detectChanges();

      expect(component.items()).toEqual([]);
      expect(component.lang()).toBe('en');
      expect(component.selectable()).toBe(false);
      expect(warn).toHaveBeenCalledTimes(3);
    });

    it('reads null labels as the defaults without a warning', () => {
      fixture.componentRef.setInput('emptyLabel', null);
      fixture.componentRef.setInput('unreadLabel', null);
      fixture.detectChanges();

      expect(component.emptyLabel()).toBe('No notifications.');
      expect(component.unreadLabel()).toBe('Unread');
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
