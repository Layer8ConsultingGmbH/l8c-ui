import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTabsComponent, TabItem, TabsSize } from './tabs.component';

const TABS: TabItem[] = [
  { key: 'personal', label: 'Personal overview' },
  { key: 'team', label: 'Team overview', icon: 'users', count: 2 },
  { key: 'archive', label: 'Archive', disabled: true },
  { key: 'reports', label: 'Reports' },
];

@Component({
  imports: [L8cTabsComponent],
  template: `
    <l8c-tabs label="Overview" [tabs]="tabs()" [size]="size()" [(active)]="active">
      @if (withPanel()) {
        <p class="content">{{ active() }}</p>
      }
    </l8c-tabs>
  `,
})
class HostComponent {
  tabs = signal<TabItem[]>(TABS);
  size = signal<TabsSize>('large');
  active = signal('personal');
  withPanel = signal(true);
}

describe('L8cTabsComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const q = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);
  const tab = (key: string): HTMLButtonElement => q<HTMLButtonElement>(`[data-tab="${key}"]`)!;
  const key = (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true });
    q('[role="tablist"]')!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('is a named tab list whose active tab controls the panel', () => {
    const list = q('[role="tablist"]')!;
    expect(list.getAttribute('aria-label')).toBe('Overview');
    expect(fixture.nativeElement.querySelectorAll('[role="tab"]').length).toBe(4);

    const panel = q('[role="tabpanel"]')!;
    expect(tab('personal').getAttribute('aria-selected')).toBe('true');
    expect(tab('team').getAttribute('aria-selected')).toBe('false');
    expect(tab('personal').getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tab('personal').id);
    expect(panel.querySelector('.content')!.textContent).toBe('personal');
  });

  it('enters at the active tab with Tab', () => {
    expect(tab('personal').getAttribute('tabindex')).toBe('0');
    expect(tab('team').getAttribute('tabindex')).toBe('-1');

    host.active.set('');
    fixture.detectChanges();
    expect(tab('personal').getAttribute('tabindex')).toBe('0');
  });

  it('shows a tab on click and reports it', () => {
    tab('team').click();
    fixture.detectChanges();
    expect(host.active()).toBe('team');
    expect(tab('team').getAttribute('aria-selected')).toBe('true');
    expect(q('.content')!.textContent).toBe('team');
    expect(q('[role="tabpanel"]')!.getAttribute('aria-labelledby')).toBe(tab('team').id);
  });

  it('moves with the arrow keys, Home and End, skips disabled tabs and wraps', () => {
    expect(key('ArrowRight').defaultPrevented).toBe(true);
    expect(host.active()).toBe('team');
    expect(document.activeElement).toBe(tab('team'));

    key('ArrowRight');
    expect(host.active()).toBe('reports');
    key('ArrowRight');
    expect(host.active()).toBe('personal');
    key('ArrowLeft');
    expect(host.active()).toBe('reports');
    key('Home');
    expect(host.active()).toBe('personal');
    key('End');
    expect(host.active()).toBe('reports');
  });

  it('cannot show a disabled tab', () => {
    expect(tab('archive').disabled).toBe(true);
    tab('archive').click();
    fixture.detectChanges();
    expect(host.active()).toBe('personal');
  });

  it('shows the icon before and the count after the label', () => {
    const team = tab('team');
    expect(team.firstElementChild!.tagName.toLowerCase()).toBe('l8c-icon');
    expect(team.querySelector('.tab-label')!.textContent).toBe('Team overview');
    expect(team.lastElementChild!.classList.contains('tab-count')).toBe(true);
    expect(team.querySelector('.tab-count')!.textContent!.trim()).toBe('2');
    expect(tab('personal').querySelector('.tab-count')).toBeNull();
  });

  it('keeps the underline inside the tab and gives the tab its own padding', () => {
    const style = getComputedStyle(tab('personal'));
    expect(style.position).toBe('relative');
    expect(style.padding).toBe('10px 14px 12px');
    expect(style.fontSize).toContain('--font-size-lg');

    host.size.set('medium');
    fixture.detectChanges();
    expect(getComputedStyle(tab('personal')).fontSize).toContain('--font-size-base');
  });

  it('leaves out the panel without content', () => {
    host.withPanel.set(false);
    fixture.detectChanges();
    expect(getComputedStyle(q('[role="tabpanel"]')!).display).toBe('none');
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => warn.mockRestore());

    it('falls back to the large size for an unknown size', () => {
      host.size.set('small' as unknown as TabsSize);
      fixture.detectChanges();
      expect(tab('personal').classList.contains('medium')).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
