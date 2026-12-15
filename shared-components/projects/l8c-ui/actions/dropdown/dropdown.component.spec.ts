import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cDropdownComponent } from './dropdown.component';
import { DropdownOption } from './dropdown.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cDropdownComponent', () => {
  let component: L8cDropdownComponent;
  let fixture: ComponentFixture<L8cDropdownComponent>;

  function toggleButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('.dropdown-toggle');
  }

  function menu(): HTMLElement {
    return fixture.nativeElement.querySelector('.dropdown-menu');
  }

  function topLevelItems(): Element[] {
    return Array.from(menu().querySelectorAll(':scope > li'));
  }

  function recordSelections(): string[] {
    const selections: string[] = [];
    component.selectedValue.subscribe((value) => selections.push(value));
    return selections;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cDropdownComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cDropdownComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', ['Option A', 'Option B']);
    fixture.componentRef.setInput('defaultValue', 'Pick one');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the default value when nothing is selected', () => {
    expect(toggleButton().textContent.trim()).toBe('Pick one');
  });

  it('should display the selected input value', () => {
    fixture.componentRef.setInput('selected', 'Option B');
    fixture.detectChanges();

    expect(toggleButton().textContent.trim()).toBe('Option B');
  });

  it('should always display the default value when showSelectedValue is false', () => {
    fixture.componentRef.setInput('selected', 'Option B');
    fixture.componentRef.setInput('showSelectedValue', false);
    fixture.detectChanges();

    expect(toggleButton().textContent.trim()).toBe('Pick one');
  });

  it('should open and close the menu via toggle and report it with aria-expanded', () => {
    expect(toggleButton().getAttribute('aria-expanded')).toBe('false');

    toggleButton().click();
    fixture.detectChanges();
    expect(menu().classList.contains('open')).toBe(true);
    expect(toggleButton().getAttribute('aria-expanded')).toBe('true');

    toggleButton().click();
    fixture.detectChanges();
    expect(menu().classList.contains('open')).toBe(false);
    expect(toggleButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('should render all options', () => {
    component.open.set(true);
    fixture.detectChanges();

    const items = menu().querySelectorAll('li');
    expect(items.length).toBe(2);
    expect(items[0].textContent!.trim()).toBe('Option A');
  });

  it('should select an option, emit it and close the menu', () => {
    const selections = recordSelections();
    component.open.set(true);
    fixture.detectChanges();

    menu().querySelectorAll('li')[1].dispatchEvent(new MouseEvent('mousedown'));
    fixture.detectChanges();

    expect(selections).toEqual(['Option B']);
    expect(component.open()).toBe(false);
    expect(toggleButton().textContent.trim()).toBe('Option B');
  });

  it('should mark an active selection within a selection group', () => {
    fixture.componentRef.setInput('selectionGroup', 'filter');
    fixture.detectChanges();
    expect(component.isActiveSelection()).toBe(false);

    component.select('Option A');
    fixture.detectChanges();

    expect(component.isActiveSelection()).toBe(true);
    expect(toggleButton().classList.contains('dropdown-toggle-selected')).toBe(true);
  });

  it('should open on button hover and close after the leave timeout', async () => {
    toggleButton().dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(component.open()).toBe(true);

    toggleButton().dispatchEvent(new MouseEvent('mouseleave'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    fixture.detectChanges();

    expect(component.open()).toBe(false);
  });

  it('should stay open when the pointer moves onto the menu', async () => {
    toggleButton().dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    toggleButton().dispatchEvent(new MouseEvent('mouseleave'));
    menu().dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    fixture.detectChanges();

    expect(component.open()).toBe(true);
  });

  describe('with submenus', () => {
    const optionsWithSubmenus: DropdownOption[] = [
      { label: 'Simple', value: 'simple' },
      {
        label: 'More',
        submenu: [{ label: 'Sub A', value: 'sub-a', icon: 'check' }, { label: 'Sub B' }],
      },
    ];

    beforeEach(() => {
      fixture.componentRef.setInput('optionsWithSubmenus', optionsWithSubmenus);
      component.open.set(true);
      fixture.detectChanges();
    });

    it('should render top-level items instead of the plain options', () => {
      const items = topLevelItems();
      expect(component.hasSubmenus()).toBe(true);
      expect(items.length).toBe(2);
      expect(items[1].classList.contains('has-submenu')).toBe(true);
    });

    it('should select a plain item by its value', () => {
      const selections = recordSelections();

      topLevelItems()[0]
        .querySelector('.dropdown-item-content')!
        .dispatchEvent(new MouseEvent('mousedown'));

      expect(selections).toEqual(['simple']);
    });

    it('should open the submenu on hover of its parent item', () => {
      const parent = topLevelItems()[1];
      parent.dispatchEvent(new MouseEvent('mouseenter'));
      fixture.detectChanges();

      expect(component.openSubmenu()).toBe('More');
      expect(parent.querySelector('.dropdown-submenu')!.classList.contains('open')).toBe(true);
    });

    it('should close the submenu when hovering an item without one', () => {
      component.openSubmenu.set('More');

      topLevelItems()[0].dispatchEvent(new MouseEvent('mouseenter'));

      expect(component.openSubmenu()).toBeNull();
    });

    it('should toggle the submenu on click without selecting', () => {
      const selections = recordSelections();
      const content = topLevelItems()[1].querySelector('.dropdown-item-content')!;

      content.dispatchEvent(new MouseEvent('mousedown'));
      fixture.detectChanges();
      expect(component.openSubmenu()).toBe('More');

      content.dispatchEvent(new MouseEvent('mousedown'));
      fixture.detectChanges();
      expect(component.openSubmenu()).toBeNull();
      expect(selections).toEqual([]);
    });

    it('should select from the submenu, falling back to the label without a value', () => {
      const selections = recordSelections();
      component.openSubmenu.set('More');
      fixture.detectChanges();

      const subItems = menu().querySelectorAll('.dropdown-submenu li');
      subItems[0].dispatchEvent(new MouseEvent('mousedown'));
      expect(selections).toEqual(['sub-a']);

      component.open.set(true);
      fixture.detectChanges();
      subItems[1].dispatchEvent(new MouseEvent('mousedown'));
      expect(selections).toEqual(['sub-a', 'Sub B']);
      expect(component.open()).toBe(false);
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it.each<{
      name: string;
      input: 'iconPosition' | 'options' | 'showSelectedValue';
      value: unknown;
      expected: unknown;
    }>([
      {
        name: 'falls back to left for an unknown iconPosition',
        input: 'iconPosition',
        value: 'top',
        expected: 'left',
      },
      {
        name: 'reads a non-array options value as an empty list',
        input: 'options',
        value: 'A,B',
        expected: [],
      },
      {
        name: 'keeps showSelectedValue on for other text',
        input: 'showSelectedValue',
        value: 'maybe',
        expected: true,
      },
    ])('$name and warns', ({ input, value, expected }) => {
      fixture.componentRef.setInput(input, value);
      fixture.detectChanges();

      expect(component[input]()).toEqual(expected);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('turns a px number minWidth into a CSS length and rejects text', () => {
      fixture.componentRef.setInput('minWidth', 200);
      fixture.detectChanges();
      expect(component.minWidthCss()).toBe('200px');
      expect(toggleButton().style.minWidth).toBe('200px');

      fixture.componentRef.setInput('menuMinWidth', 'wide');
      fixture.detectChanges();
      expect(component.menuMinWidthCss()).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
