import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  L8cNotificationBadgeComponent,
  NotificationBadgeTone,
} from './notification-badge.component';

@Component({
  imports: [L8cNotificationBadgeComponent],
  template: `
    <l8c-notification-badge
      [count]="count()"
      [max]="max()"
      [tone]="tone()"
      [dot]="dot()"
      [show]="show()"
    >
      <button type="button" class="bell" (click)="clicks = clicks + 1">Notifications</button>
    </l8c-notification-badge>
  `,
})
class HostComponent {
  count = signal<number | undefined>(3);
  max = signal(99);
  tone = signal<NotificationBadgeTone>('error');
  dot = signal(false);
  show = signal<boolean | undefined>(undefined);
  clicks = 0;
}

describe('L8cNotificationBadgeComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const badge = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('.notification-badge');

  const update = (change: () => void): void => {
    change();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('projects the wrapped element and pins the count to it', () => {
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('l8c-notification-badge');
    expect(wrapper.querySelector('button.bell')).toBeTruthy();
    expect(badge()?.textContent?.trim()).toBe('3');
    expect(badge()?.classList.contains('dot')).toBe(false);
  });

  it('hides the badge at a count of 0 and without a count', () => {
    update(() => host.count.set(0));
    expect(badge()).toBeNull();

    update(() => host.count.set(undefined));
    expect(badge()).toBeNull();
  });

  it('reads counts above max as "max+"', () => {
    update(() => host.count.set(150));
    expect(badge()?.textContent?.trim()).toBe('99+');

    update(() => host.count.set(99));
    expect(badge()?.textContent?.trim()).toBe('99');

    update(() => {
      host.count.set(12);
      host.max.set(9);
    });
    expect(badge()?.textContent?.trim()).toBe('9+');
  });

  it('shows a bare dot without a number', () => {
    update(() => {
      host.count.set(0);
      host.dot.set(true);
    });
    expect(badge()).toBeTruthy();
    expect(badge()?.classList.contains('dot')).toBe(true);
    expect(badge()?.textContent?.trim()).toBe('');
  });

  it('lets show force the badge on and off', () => {
    update(() => {
      host.count.set(0);
      host.show.set(true);
    });
    expect(badge()).toBeTruthy();

    update(() => {
      host.count.set(5);
      host.show.set(false);
    });
    expect(badge()).toBeNull();
  });

  it('marks the tone, error by default', () => {
    expect(badge()?.getAttribute('data-tone')).toBe('error');

    for (const tone of ['primary', 'success', 'warning'] as const) {
      update(() => host.tone.set(tone));
      expect(badge()?.getAttribute('data-tone')).toBe(tone);
    }
  });

  it('is hidden from assistive technology and lets clicks through to the control', () => {
    expect(badge()?.getAttribute('aria-hidden')).toBe('true');
    expect(badge()?.hasAttribute('tabindex')).toBe(false);

    (fixture.nativeElement.querySelector('button.bell') as HTMLButtonElement).click();
    expect(host.clicks).toBe(1);
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    let plain: ComponentFixture<L8cNotificationBadgeComponent>;

    const plainBadge = (): HTMLElement | null =>
      plain.nativeElement.querySelector('.notification-badge');

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      plain = TestBed.createComponent(L8cNotificationBadgeComponent);
      plain.detectChanges();
    });

    afterEach(() => {
      warn.mockRestore();
    });

    it('reads numeric strings and ignores an invalid count with a warning', () => {
      plain.componentRef.setInput('count', '7');
      plain.detectChanges();
      expect(plainBadge()?.textContent?.trim()).toBe('7');
      expect(warn).not.toHaveBeenCalled();

      plain.componentRef.setInput('count', 'many');
      plain.detectChanges();
      expect(plain.componentInstance.count()).toBeUndefined();
      expect(plainBadge()).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('clamps a negative count to 0 and rounds fractions', () => {
      plain.componentRef.setInput('count', -4);
      plain.detectChanges();
      expect(plain.componentInstance.count()).toBe(0);
      expect(plainBadge()).toBeNull();

      plain.componentRef.setInput('count', 2.6);
      plain.detectChanges();
      expect(plainBadge()?.textContent?.trim()).toBe('3');
    });

    it('falls back to max 99 and tone error for invalid values', () => {
      plain.componentRef.setInput('max', 'lots');
      plain.componentRef.setInput('tone', 'purple' as unknown as NotificationBadgeTone);
      plain.componentRef.setInput('count', 120);
      plain.detectChanges();

      expect(plain.componentInstance.max()).toBe(99);
      expect(plainBadge()?.textContent?.trim()).toBe('99+');
      expect(plainBadge()?.getAttribute('data-tone')).toBe('error');
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('reads the bare attribute for dot and show, and reports other strings', () => {
      plain.componentRef.setInput('dot', '');
      plain.detectChanges();
      expect(plainBadge()?.classList.contains('dot')).toBe(true);

      plain.componentRef.setInput('dot', false);
      plain.componentRef.setInput('show', 'yes');
      plain.detectChanges();
      expect(plain.componentInstance.show()).toBe(false);
      expect(plainBadge()).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
