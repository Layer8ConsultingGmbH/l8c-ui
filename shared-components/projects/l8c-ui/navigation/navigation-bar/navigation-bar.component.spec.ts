import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cNavigationBarComponent } from './navigation-bar.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cNavigationBarComponent', () => {
  let component: L8cNavigationBarComponent;
  let fixture: ComponentFixture<L8cNavigationBarComponent>;
  let selected: number[];

  const navItems = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.nav-item'));
  const texts = () => navItems().map((item) => item.textContent?.trim());
  const ellipses = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.nav-ellipsis'));
  const range = (first: number, last: number) =>
    Array.from({ length: last - first + 1 }, (_, i) => String(first + i));

  function setActive(position: number): void {
    fixture.componentRef.setInput('activeItem', position);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cNavigationBarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cNavigationBarComponent);
    component = fixture.componentInstance;
    selected = [];
    component.itemSelected.subscribe((num) => selected.push(num));
    fixture.componentRef.setInput('totalItems', 5);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render one numbered button per item and mark the active one', () => {
    setActive(3);

    const items = navItems();
    expect(items.length).toBe(5);
    expect(items[2].classList.contains('active')).toBe(true);
  });

  it('should emit the clicked item number', () => {
    navItems()[3].click();

    expect(selected).toEqual([4]);
  });

  it.each([
    {
      name: 'should navigate to the previous item but not before the first',
      from: 2,
      edge: 1,
      step: () => component.onPrevious(),
      canStep: () => component.canGoPrevious(),
    },
    {
      name: 'should navigate to the next item but not past the last',
      from: 4,
      edge: 5,
      step: () => component.onNext(),
      canStep: () => component.canGoNext(),
    },
  ])('$name', ({ from, edge, step, canStep }) => {
    setActive(from);

    step();
    expect(selected).toEqual([edge]);

    setActive(edge);
    step();
    expect(selected).toEqual([edge]);
    expect(canStep()).toBe(false);
  });

  it('should jump to a valid item and clear the input', () => {
    component.jumpToValue.set('4');

    component.onJumpTo();

    expect(selected).toEqual([4]);
    expect(component.jumpToValue()).toBe('');
  });

  it('should ignore out-of-range or invalid jump values', () => {
    for (const value of ['0', '6', 'abc', '']) {
      component.jumpToValue.set(value);
      component.onJumpTo();
    }

    expect(selected).toEqual([]);
  });

  it('should mark completed positions and hide them via the toggle', () => {
    fixture.componentRef.setInput('completedPositions', [2, 4]);
    fixture.componentRef.setInput('showVisibilityToggle', true);
    fixture.componentRef.setInput('hideCompletedLabel', 'Hide answered');
    fixture.detectChanges();

    const items = navItems();
    expect(items[1].classList.contains('completed')).toBe(true);
    expect(items[3].classList.contains('completed')).toBe(true);

    component.onToggleCompleted();
    fixture.detectChanges();

    expect(texts()).toEqual(['1', '3', '5']);
  });

  it('should not render the visibility toggle by default', () => {
    const buttons = fixture.nativeElement.querySelectorAll('.jump-to l8c-button');
    expect(buttons.length).toBe(0);
  });

  it('should render info positions with an icon and the info aria label', () => {
    fixture.componentRef.setInput('infoPositions', [2]);
    fixture.componentRef.setInput('infoItemAriaLabel', 'Info');
    fixture.componentRef.setInput('itemAriaLabel', 'Question');
    fixture.detectChanges();

    const items = navItems();
    expect(items[1].querySelector('l8c-icon')).toBeTruthy();
    expect(items[1].getAttribute('aria-label')).toBe('Info 2');
    expect(items[0].getAttribute('aria-label')).toBe('Question 1');
  });

  describe('windowing', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('totalItems', 42);
      fixture.componentRef.setInput('maxVisibleItems', 10);
    });

    it.each([
      {
        name: 'should render at most maxVisibleItems numbers, starting at the beginning',
        active: 1,
        first: 1,
        last: 10,
        ellipsisCount: 1,
      },
      {
        name: 'should center the window on the active item',
        active: 20,
        first: 15,
        last: 24,
        ellipsisCount: 2,
      },
      {
        name: 'should clamp the window at the end',
        active: 42,
        first: 33,
        last: 42,
        ellipsisCount: 1,
      },
    ])('$name', ({ active, first, last, ellipsisCount }) => {
      setActive(active);

      expect(texts()).toEqual(range(first, last));
      expect(ellipses().length).toBe(ellipsisCount);
    });

    it('should page the window via the ellipsis buttons', () => {
      setActive(20);

      const [before, after] = ellipses();
      before.click();
      after.click();

      expect(selected).toEqual([5, 34]);
    });

    it('should show "active / total"', () => {
      setActive(7);

      expect(fixture.nativeElement.querySelector('.navigation-count').textContent.trim()).toBe(
        '7 / 42',
      );
    });

    it('should window the remaining items when completed ones are hidden', () => {
      fixture.componentRef.setInput('completedPositions', [1, 2, 3]);
      fixture.componentRef.setInput('activeItem', 4);
      component.onToggleCompleted();
      fixture.detectChanges();

      expect(texts()).toEqual(range(4, 13));
    });
  });

  it('should render back link and done button only when labels are set', () => {
    expect(fixture.nativeElement.querySelector('.navigation-topbar')).toBeFalsy();

    fixture.componentRef.setInput('backLabel', 'Back');
    fixture.componentRef.setInput('doneLabel', 'Done');
    fixture.detectChanges();

    let backEmitted = false;
    let doneEmitted = false;
    component.backClicked.subscribe(() => (backEmitted = true));
    component.doneClicked.subscribe(() => (doneEmitted = true));

    fixture.nativeElement.querySelector('.back-link').click();
    expect(backEmitted).toBe(true);

    fixture.nativeElement.querySelector('.navigation-topbar l8c-button button').click();
    expect(doneEmitted).toBe(true);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('falls back to 0 items for a non-numeric totalItems and warns', () => {
      fixture.componentRef.setInput('totalItems', 'lots' as unknown as number);
      fixture.detectChanges();

      expect(component.totalItems()).toBe(0);
      expect(navItems()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('clamps activeItem to 1 and maxVisibleItems to 1 and parses numeric strings', () => {
      fixture.componentRef.setInput('activeItem', 0);
      fixture.componentRef.setInput('maxVisibleItems', -4);
      fixture.componentRef.setInput('totalItems', '7');
      fixture.detectChanges();

      expect(component.activeItem()).toBe(1);
      expect(component.maxVisibleItems()).toBe(1);
      expect(component.totalItems()).toBe(7);
      expect(component.visibleNumbers()).toEqual([1]);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('keeps only integers in infoPositions and completedPositions', () => {
      fixture.componentRef.setInput('infoPositions', [2, 2.5, 'x', null] as unknown as number[]);
      fixture.componentRef.setInput('completedPositions', [3, Number.NaN] as unknown as number[]);
      fixture.detectChanges();

      expect(component.isInfo(2)).toBe(true);
      expect(component.isCompleted(3)).toBe(true);
      expect(component.isCompleted(Number.NaN)).toBe(false);
      expect(warn).toHaveBeenCalled();
    });

    it('reads the bare showCount attribute as true', () => {
      fixture.componentRef.setInput('showCount', '');
      expect(component.showCount()).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
