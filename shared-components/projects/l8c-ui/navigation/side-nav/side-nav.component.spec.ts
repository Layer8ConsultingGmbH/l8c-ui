import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cSideNavComponent } from './side-nav.component';
import { SideNavItem } from './side-nav.model';

@Component({
  imports: [L8cSideNavComponent],
  template: `
    <l8c-side-nav [items]="[]" [footerTemplate]="footer" />
    <ng-template #footer let-collapsed>
      <a class="guide" href="guide">{{ collapsed ? 'icon' : 'User guide' }}</a>
    </ng-template>
  `,
})
class FooterHostComponent {}

/**
 * localStorage for the tests: Node 26 brings its own global localStorage,
 * which is undefined without --localstorage-file and hides the one of jsdom
 */
class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length(): number {
    return this.values.size;
  }
  clear(): void {
    this.values.clear();
  }
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.values.delete(key);
  }
  setItem(key: string, value: string): void {
    this.values.set(key, String(value));
  }
}

let memory: MemoryStorage;

/** The storage the side nav remembers its open groups in */
function storage(): Storage {
  return memory;
}

beforeEach(() => {
  memory = new MemoryStorage();
  vi.stubGlobal('localStorage', memory);
});

afterEach(() => vi.unstubAllGlobals());

describe('L8cSideNavComponent footer slot', () => {
  it('renders the footer on both rails and hands it the collapsed state', async () => {
    await TestBed.configureTestingModule({ imports: [FooterHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FooterHostComponent);
    fixture.detectChanges();
    const footer = () => fixture.nativeElement.querySelector('.nav-footer');

    expect(footer().textContent.trim()).toBe('User guide');
    expect(footer().classList.contains('collapsed')).toBe(false);

    fixture.nativeElement.querySelector('.collapse-toggle').click();
    fixture.detectChanges();

    expect(footer().textContent.trim()).toBe('icon');
    expect(footer().classList.contains('collapsed')).toBe(true);
  });
});

describe('L8cSideNavComponent', () => {
  let component: L8cSideNavComponent;
  let fixture: ComponentFixture<L8cSideNavComponent>;
  let navigated: string[];
  let collapsedChanges: boolean[];

  const items: SideNavItem[] = [
    { key: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    {
      key: 'manage',
      label: 'Manage',
      icon: 'settings',
      children: [
        { key: 'manage-users', label: 'Users' },
        { key: 'manage-groups', label: 'Groups' },
      ],
    },
  ];

  function navItems(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.nav-item'));
  }

  function subItems(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.nav-sub-item'));
  }

  /** The sub-item panel of the group button */
  function panelOf(group: HTMLElement): HTMLElement {
    return fixture.nativeElement.querySelector(`#${group.getAttribute('aria-controls')}`);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cSideNavComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cSideNavComponent);
    component = fixture.componentInstance;
    navigated = [];
    collapsedChanges = [];
    component.itemSelected.subscribe((key) => navigated.push(key));
    component.collapsedChange.subscribe((value) => collapsedChanges.push(value));
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render all top-level items with their labels', () => {
    const buttons = navItems();
    expect(buttons.length).toBe(2);
    expect(buttons[0].textContent).toContain('Overview');
    expect(buttons[1].textContent).toContain('Manage');
  });

  it('should emit itemSelected when a leaf item is clicked', () => {
    navItems()[0].click();

    expect(navigated).toEqual(['overview']);
  });

  it('should mark the active leaf item as the current page', () => {
    fixture.componentRef.setInput('active', 'overview');
    fixture.detectChanges();

    expect(navItems()[0].classList.contains('active')).toBe(true);
    expect(navItems()[0].getAttribute('aria-current')).toBe('page');
    expect(navItems()[1].classList.contains('active')).toBe(false);
  });

  describe('groups', () => {
    it('opens and closes a group on click without selecting anything', () => {
      const group = navItems()[1];
      expect(group.tagName).toBe('BUTTON');
      expect(group.getAttribute('aria-expanded')).toBe('false');
      expect(panelOf(group).hasAttribute('inert')).toBe(true);

      group.click();
      fixture.detectChanges();

      expect(navigated).toEqual([]);
      expect(group.getAttribute('aria-expanded')).toBe('true');
      expect(group.classList.contains('open')).toBe(true);
      expect(panelOf(group).classList.contains('open')).toBe(true);
      expect(panelOf(group).hasAttribute('inert')).toBe(false);

      group.click();
      fixture.detectChanges();

      expect(navigated).toEqual([]);
      expect(group.getAttribute('aria-expanded')).toBe('false');
      expect(panelOf(group).hasAttribute('inert')).toBe(true);
    });

    it('keeps the sub-items of a closed group in the DOM', () => {
      expect(subItems().map((item) => item.textContent?.trim())).toEqual(['Users', 'Groups']);
    });

    it('opens the group of the active entry and marks only the entry as current', () => {
      fixture.componentRef.setInput('active', 'manage-groups');
      fixture.detectChanges();

      const group = navItems()[1];
      expect(group.getAttribute('aria-expanded')).toBe('true');
      // The group shows that it holds the page, the box belongs to the page
      expect(group.classList.contains('holds-active')).toBe(true);
      expect(group.classList.contains('active')).toBe(false);
      expect(group.hasAttribute('aria-current')).toBe(false);
      expect(group.querySelector('.nav-item-icon')?.classList.contains('active')).toBe(true);

      expect(subItems()[1].classList.contains('active')).toBe(true);
      expect(subItems()[1].getAttribute('aria-current')).toBe('page');
      // Its piece of the guide line
      expect(subItems()[1].closest('.nav-child')?.classList.contains('active')).toBe(true);
      expect(subItems()[0].hasAttribute('aria-current')).toBe(false);
    });

    it('lets the user close the group of the active entry, and opens it again on the next page in it', () => {
      fixture.componentRef.setInput('active', 'manage-users');
      fixture.detectChanges();
      const group = navItems()[1];

      group.click();
      fixture.detectChanges();
      expect(group.getAttribute('aria-expanded')).toBe('false');

      // A new items array alone (e.g. new labels) keeps it closed
      fixture.componentRef.setInput(
        'items',
        items.map((item) => ({ ...item })),
      );
      fixture.detectChanges();
      expect(navItems()[1].getAttribute('aria-expanded')).toBe('false');

      fixture.componentRef.setInput('active', 'manage-groups');
      fixture.detectChanges();
      expect(navItems()[1].getAttribute('aria-expanded')).toBe('true');
    });

    it('selects a sub-item on click', () => {
      navItems()[1].click();
      fixture.detectChanges();

      subItems()[1].click();

      expect(navigated).toEqual(['manage-groups']);
    });

    it('keeps several groups open at once', () => {
      fixture.componentRef.setInput('items', [
        ...items,
        {
          key: 'settings',
          label: 'Settings',
          icon: 'settings',
          children: [{ key: 'brand', label: 'Brand' }],
        },
      ]);
      fixture.detectChanges();
      const [, manage, settings] = navItems();

      manage.click();
      settings.click();
      fixture.detectChanges();

      expect(manage.getAttribute('aria-expanded')).toBe('true');
      expect(settings.getAttribute('aria-expanded')).toBe('true');
    });

    it('points aria-controls at the sub-item list of the group', () => {
      const group = navItems()[1];
      const panel = panelOf(group);

      expect(panel).toBeTruthy();
      expect(panel.querySelectorAll('.nav-sub-item').length).toBe(2);
    });

    it('turns the chevron with the open state and shows no marker on the expanded rail', () => {
      const group = navItems()[1];
      expect(group.querySelector('.nav-group-chevron')).toBeTruthy();
      expect(group.querySelector('.nav-group-marker')).toBeNull();
      expect(navItems()[0].querySelector('.nav-group-chevron')).toBeNull();
    });
  });

  describe('remembered groups', () => {
    function create(storageKey?: string | null): ComponentFixture<L8cSideNavComponent> {
      const next = TestBed.createComponent(L8cSideNavComponent);
      if (storageKey !== undefined) next.componentRef.setInput('groupsStorageKey', storageKey);
      next.componentRef.setInput('items', items);
      next.detectChanges();
      return next;
    }

    const isOpen = (f: ComponentFixture<L8cSideNavComponent>) =>
      f.nativeElement.querySelector('.nav-group').getAttribute('aria-expanded');

    it('opens the remembered groups again, e.g. after a reload', () => {
      navItems()[1].click();
      fixture.detectChanges();

      expect(JSON.parse(storage().getItem('l8c-side-nav-open-groups')!)).toEqual(['manage']);
      expect(isOpen(create())).toBe('true');
    });

    it('forgets a group the user closed', () => {
      navItems()[1].click();
      fixture.detectChanges();
      navItems()[1].click();
      fixture.detectChanges();

      expect(isOpen(create())).toBe('false');
    });

    it('uses its own key and remembers nothing without one', () => {
      const own = create('survey-nav');
      own.nativeElement.querySelector('.nav-group').click();
      own.detectChanges();
      expect(JSON.parse(storage().getItem('survey-nav')!)).toEqual(['manage']);

      const none = create(null);
      none.nativeElement.querySelector('.nav-group').click();
      none.detectChanges();
      expect(isOpen(none)).toBe('true');
      // Only the side nav of the setup (default key, nothing open) and the one with its own key wrote
      expect(JSON.parse(storage().getItem('l8c-side-nav-open-groups')!)).toEqual([]);
      expect(storage().length).toBe(2);
    });

    it('ignores a broken remembered value', () => {
      storage().setItem('l8c-side-nav-open-groups', '{broken');

      expect(isOpen(create())).toBe('false');
    });
  });

  describe('links', () => {
    const linked: SideNavItem[] = [
      { key: 'overview', label: 'Overview', icon: 'list-checks', href: '/overview' },
      {
        key: 'manage',
        label: 'Manage',
        icon: 'table',
        href: '/ignored',
        children: [
          { key: 'templates', label: 'Templates', href: '/templates' },
          { key: 'users', label: 'Users' },
        ],
      },
    ];

    beforeEach(() => {
      fixture.componentRef.setInput('items', linked);
      fixture.componentRef.setInput('active', 'templates');
      fixture.detectChanges();
    });

    /**
     * Clicks the element and tells whether the side nav kept the browser from
     * loading the page. jsdom cannot load another document, so the click is
     * cancelled after the side nav had its turn.
     */
    function click(element: Element, init: MouseEventInit = {}): { defaultPrevented: boolean } {
      let defaultPrevented = false;
      const record = (event: Event) => {
        defaultPrevented = event.defaultPrevented;
        event.preventDefault();
      };
      document.addEventListener('click', record);
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
      document.removeEventListener('click', record);
      return { defaultPrevented };
    }

    it('renders items and sub-items with an href as links, the others as buttons', () => {
      const [overview, manage] = navItems();
      expect(overview.tagName).toBe('A');
      expect(overview.getAttribute('href')).toBe('/overview');
      // A group only opens and closes, its href is ignored
      expect(manage.tagName).toBe('BUTTON');
      expect(subItems().map((item) => [item.tagName, item.getAttribute('href')])).toEqual([
        ['A', '/templates'],
        ['BUTTON', null],
      ]);
    });

    it('selects the entry on a plain click and keeps the browser from loading the page', () => {
      const event = click(navItems()[0]);
      const subEvent = click(subItems()[0]);

      expect(navigated).toEqual(['overview', 'templates']);
      expect(event.defaultPrevented).toBe(true);
      expect(subEvent.defaultPrevented).toBe(true);
    });

    it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])(
      'leaves a click with %o to the browser',
      (modifier) => {
        const event = click(navItems()[0], modifier);
        const subEvent = click(subItems()[0], modifier);

        expect(navigated).toEqual([]);
        expect(event.defaultPrevented).toBe(false);
        expect(subEvent.defaultPrevented).toBe(false);
      },
    );

    it('shows the label as the title of a link only on the collapsed rail', () => {
      expect(navItems()[0].hasAttribute('title')).toBe(false);

      component.collapsed.set(true);
      fixture.detectChanges();

      expect(navItems()[0].getAttribute('title')).toBe('Overview');
    });

    it('renders the flyout entries with an href as links', () => {
      component.collapsed.set(true);
      fixture.detectChanges();
      navItems()[1].click();
      fixture.detectChanges();

      const entries = Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll('.nav-flyout-item'),
      );
      expect(entries.map((entry) => entry.tagName)).toEqual(['A', 'BUTTON']);
      expect(entries[0].getAttribute('aria-current')).toBe('page');

      const event = click(entries[0]);
      expect(navigated).toEqual(['templates']);
      expect(event.defaultPrevented).toBe(true);
    });
  });

  it('should toggle collapse, emit the change and shrink the rail', () => {
    const aside = fixture.nativeElement.querySelector('.side-nav');
    expect(aside.style.width).toBe('240px');

    fixture.nativeElement.querySelector('.collapse-toggle').click();
    fixture.detectChanges();

    expect(collapsedChanges).toEqual([true]);
    expect(aside.style.width).toBe('68px');
    expect(fixture.nativeElement.querySelector('.nav-item-label')).toBeNull();

    fixture.nativeElement.querySelector('.collapse-toggle').click();
    fixture.detectChanges();

    expect(collapsedChanges).toEqual([true, false]);
    expect(aside.style.width).toBe('240px');
  });

  it('should respect custom width inputs', () => {
    fixture.componentRef.setInput('width', 300);
    fixture.componentRef.setInput('collapsedWidth', 50);
    fixture.detectChanges();

    const aside = fixture.nativeElement.querySelector('.side-nav');
    expect(aside.style.width).toBe('300px');

    component.collapsed.set(true);
    fixture.detectChanges();
    expect(aside.style.width).toBe('50px');
  });

  it('should use the collapse and expand labels', () => {
    fixture.componentRef.setInput('collapseLabel', 'Einklappen');
    fixture.componentRef.setInput('expandLabel', 'Ausklappen');
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector('.collapse-toggle');
    expect(toggle.title).toBe('Einklappen');
    expect(toggle.textContent).toContain('Einklappen');

    component.collapsed.set(true);
    fixture.detectChanges();
    expect(toggle.title).toBe('Ausklappen');
  });

  describe('collapsed flyout', () => {
    beforeEach(() => {
      component.collapsed.set(true);
      fixture.detectChanges();
    });

    it('should open a flyout with the children instead of navigating', () => {
      navItems()[1].click();
      fixture.detectChanges();

      const flyout = fixture.nativeElement.querySelector('.nav-flyout');
      expect(navigated).toEqual([]);
      expect(flyout).toBeTruthy();
      expect(flyout.querySelectorAll('.nav-flyout-item').length).toBe(2);
      expect(navItems()[1].getAttribute('aria-expanded')).toBe('true');
      expect(navItems()[1].getAttribute('aria-controls')).toBe(flyout.id);
    });

    it('marks a group with a chevron on the icon and announces its menu', () => {
      const group = navItems()[1];

      expect(group.querySelector('.nav-group-marker')).toBeTruthy();
      expect(group.querySelector('.nav-group-chevron')).toBeNull();
      expect(group.getAttribute('aria-haspopup')).toBe('menu');
      expect(group.getAttribute('aria-expanded')).toBe('false');
      expect(group.getAttribute('title')).toBe('Manage');
      expect(navItems()[0].querySelector('.nav-group-marker')).toBeNull();
    });

    it('keeps the box on the group icon while it holds the active entry', () => {
      fixture.componentRef.setInput('active', 'manage-users');
      fixture.detectChanges();

      expect(navItems()[1].classList.contains('active')).toBe(true);
      expect(fixture.nativeElement.querySelector('.nav-sub-item')).toBeNull();
    });

    it('should navigate and close the flyout when a flyout item is clicked', () => {
      navItems()[1].click();
      fixture.detectChanges();

      fixture.nativeElement.querySelectorAll('.nav-flyout-item')[1].click();
      fixture.detectChanges();

      expect(navigated).toEqual(['manage-groups']);
      expect(fixture.nativeElement.querySelector('.nav-flyout')).toBeNull();
    });

    it('should toggle the flyout closed when the section is clicked again', () => {
      navItems()[1].click();
      fixture.detectChanges();
      navItems()[1].click();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.nav-flyout')).toBeNull();
    });

    it('should close the flyout on escape', () => {
      navItems()[1].click();
      fixture.detectChanges();

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.nav-flyout')).toBeNull();
    });

    it('should close the flyout when clicking outside the nav', () => {
      navItems()[1].click();
      fixture.detectChanges();

      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.nav-flyout')).toBeNull();
    });

    it('should still navigate directly for leaf items', () => {
      navItems()[0].click();

      expect(navigated).toEqual(['overview']);
    });
  });

  it('should track the hovered item', () => {
    const button = navItems()[0];

    button.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(button.classList.contains('hover')).toBe(true);

    button.dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(button.classList.contains('hover')).toBe(false);
  });

  describe('help links', () => {
    const withHelp: SideNavItem[] = [
      { key: 'overview', label: 'Overview', icon: 'list-checks', helpLink: 'guide/questionnaires' },
      {
        key: 'manage',
        label: 'Manage',
        icon: 'table',
        children: [
          { key: 'templates', label: 'Templates', helpLink: 'guide/templates' },
          { key: 'users', label: 'Users' },
        ],
      },
    ];

    const helpLinks = (): HTMLAnchorElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('.nav-help-link'));

    beforeEach(() => {
      fixture.componentRef.setInput('items', withHelp);
      fixture.componentRef.setInput('helpLabel', 'Open help');
      fixture.componentRef.setInput('active', 'templates');
      fixture.detectChanges();
    });

    it('renders a help link next to items and sub-items that have one, opening a new tab', () => {
      const links = helpLinks();
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        'guide/questionnaires',
        'guide/templates',
      ]);
      expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
        'Open help: Overview',
        'Open help: Templates',
      ]);
      expect(links[0].target).toBe('_blank');
      expect(links[0].rel).toBe('noopener');
      // Next to the button, never inside it
      expect(links[0].closest('button')).toBeNull();
      expect(links[0].parentElement?.classList.contains('nav-item-row')).toBe(true);
    });

    it('does not select the item when its help link is clicked', () => {
      helpLinks()[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

      expect(navigated).toEqual([]);
    });

    it('hides the help links on the collapsed rail', () => {
      component.collapsed.set(true);
      fixture.detectChanges();

      expect(helpLinks()).toEqual([]);
    });
  });

  it('should fall back to the house icon without an item icon', () => {
    expect(component.getIconName(undefined)).toBe('house');
    expect(component.getIconName('settings')).toBe('settings');
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
      warn.mockRestore();
    });

    it('renders no items for a non-array items value and warns', () => {
      fixture.componentRef.setInput('items', 'home' as unknown as SideNavItem[]);
      fixture.detectChanges();

      expect(component.items()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('falls back for a non-numeric width and clamps a negative collapsedWidth', () => {
      fixture.componentRef.setInput('width', 'wide' as unknown as number);
      fixture.componentRef.setInput('collapsedWidth', -10);
      fixture.detectChanges();

      expect(component.width()).toBe(240);
      expect(component.collapsedWidth()).toBe(0);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('gives a px number topOffset its unit and rejects text', () => {
      fixture.componentRef.setInput('topOffset', 56);
      fixture.detectChanges();
      expect(component.topOffsetCss()).toBe('56px');
      expect(fixture.nativeElement.querySelector('.side-nav').style.top).toBe('56px');

      fixture.componentRef.setInput('topOffset', 'top');
      fixture.detectChanges();
      expect(component.topOffsetCss()).toBe('0px');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
