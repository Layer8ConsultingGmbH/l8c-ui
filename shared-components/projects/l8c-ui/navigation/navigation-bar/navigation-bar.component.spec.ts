import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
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
    fixture.componentRef.setInput('navigationBarType', 'item');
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
    const buttons = fixture.nativeElement.querySelectorAll('.jump-to .step-button');
    expect(buttons.length).toBe(0);
  });

  it('should step to the previous and next item via the arrow buttons', () => {
    setActive(3);

    const [previous, next] = fixture.nativeElement.querySelectorAll('.step-button');
    previous.click();
    next.click();

    expect(selected).toEqual([2, 4]);
  });

  describe('without items', () => {
    const count = (): HTMLElement | null =>
      fixture.nativeElement.querySelector('.navigation-count');
    const step = (name: string): HTMLButtonElement =>
      fixture.nativeElement.querySelector(`.${name}-item`);

    beforeEach(() => {
      fixture.componentRef.setInput('totalItems', 0);
      fixture.detectChanges();
    });

    it('should show the count 0 / 0 once, between the arrows', () => {
      expect(fixture.nativeElement.querySelectorAll('.navigation-count').length).toBe(1);
      expect(count()!.textContent).toBe('0 / 0');
      expect(step('previous').nextElementSibling!.contains(count())).toBe(true);
      expect(step('next').previousElementSibling!.contains(count())).toBe(true);
    });

    it.each([1, 3])('should disable both arrows with activeItem %i', (active) => {
      setActive(active);

      expect([step('previous').disabled, step('next').disabled]).toEqual([true, true]);
    });

    it('should show no count when showCount is off', () => {
      fixture.componentRef.setInput('showCount', false);
      fixture.detectChanges();

      expect(count()).toBeNull();
    });

    it('should move the count next to the jump field with the first item', () => {
      fixture.componentRef.setInput('totalItems', 1);
      fixture.detectChanges();

      expect(count()!.textContent).toBe('1 / 1');
      expect(count()!.parentElement!.classList.contains('jump-to')).toBe(true);
    });
  });

  describe('problem positions', () => {
    const marked = (): boolean[] => navItems().map((item) => item.classList.contains('problem'));

    beforeEach(() => {
      fixture.componentRef.setInput('totalItems', 8);
      fixture.componentRef.setInput('problemPositions', [3, 7]);
      fixture.componentRef.setInput('itemAriaLabel', 'Question');
      fixture.detectChanges();
    });

    it('should mark only the positions with a problem', () => {
      expect(marked()).toEqual([false, false, true, false, false, false, true, false]);
    });

    it.each([
      { problemLabel: undefined, expected: 'Question 3, Problem' },
      { problemLabel: 'Error', expected: 'Question 3, Error' },
    ])('should name a problem position "$expected"', ({ problemLabel, expected }) => {
      if (problemLabel) {
        fixture.componentRef.setInput('problemItemAriaLabel', problemLabel);
        fixture.detectChanges();
      }

      expect(navItems()[2].getAttribute('aria-label')).toBe(expected);
      expect(navItems()[1].getAttribute('aria-label')).toBe('Question 2');
    });

    it('should keep the active look on an active position with a problem', () => {
      setActive(3);

      expect(navItems()[2].classList).toContain('active');
      expect(navItems()[2].classList).toContain('problem');
    });
  });

  describe('info positions', () => {
    const count = (): string =>
      fixture.nativeElement.querySelector('.navigation-count').textContent.trim();

    beforeEach(() => {
      fixture.componentRef.setInput('infoPositions', [1, 3]);
      fixture.componentRef.setInput('infoItemAriaLabel', 'Info');
      fixture.componentRef.setInput('itemAriaLabel', 'Question');
      fixture.detectChanges();
    });

    it('should render info positions with an icon and number only the other positions', () => {
      expect(navItems().map((item) => item.querySelector('l8c-icon') !== null)).toEqual([
        true,
        false,
        true,
        false,
        false,
      ]);
      expect(texts()).toEqual(['', '1', '', '2', '3']);
    });

    it('should number info and other positions separately in their aria labels', () => {
      expect(navItems().map((item) => item.getAttribute('aria-label'))).toEqual([
        'Info 1',
        'Question 1',
        'Info 2',
        'Question 2',
        'Question 3',
      ]);
    });

    it.each([
      { active: 4, expected: '2 / 3' },
      { active: 1, expected: '1 / 3' },
      { active: 3, expected: '2 / 3' },
    ])(
      'should count only numbered positions with position $active active',
      ({ active, expected }) => {
        setActive(active);

        expect(count()).toBe(expected);
      },
    );

    it('should count a last info position as the last number', () => {
      fixture.componentRef.setInput('infoPositions', [5]);
      setActive(5);

      expect(count()).toBe('4 / 4');
    });

    it('should jump to the position of the entered number', () => {
      component.jumpToValue.set('2');
      component.onJumpTo();
      component.jumpToValue.set('4');
      component.onJumpTo();

      expect(selected).toEqual([4]);
    });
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

    describe('first and last', () => {
      const first = (): HTMLButtonElement => fixture.nativeElement.querySelector('.first-item');
      const last = (): HTMLButtonElement => fixture.nativeElement.querySelector('.last-item');

      it('should go to the first and the last item', () => {
        setActive(20);

        first().click();
        last().click();

        expect(selected).toEqual([1, 42]);
      });

      it.each([
        { active: 1, disabled: [true, false] },
        { active: 20, disabled: [false, false] },
        { active: 42, disabled: [false, true] },
      ])(
        'should disable the button whose item is active, with $active active',
        ({ active, disabled }) => {
          setActive(active);

          expect([first().disabled, last().disabled]).toEqual(disabled);
        },
      );

      it('should go to the first open item when completed ones are hidden', () => {
        fixture.componentRef.setInput('completedPositions', [1, 2, 3]);
        setActive(20);
        component.onToggleCompleted();
        fixture.detectChanges();

        first().click();

        expect(selected).toEqual([4]);
      });
    });

    it.each([
      { input: 'firstLabel', selector: '.first-item', fallback: 'First' },
      { input: 'previousLabel', selector: '.previous-item', fallback: 'Previous' },
      { input: 'nextLabel', selector: '.next-item', fallback: 'Next' },
      { input: 'lastLabel', selector: '.last-item', fallback: 'Last' },
    ])(
      'should name $selector by $input, "$fallback" by default',
      ({ input, selector, fallback }) => {
        const name = (): string[] => {
          const button: HTMLButtonElement = fixture.nativeElement.querySelector(selector);
          return [button.getAttribute('aria-label') ?? '', button.title];
        };
        setActive(20);
        expect(name()).toEqual([fallback, fallback]);

        fixture.componentRef.setInput(input, 'Custom');
        fixture.detectChanges();

        expect(name()).toEqual(['Custom', 'Custom']);
      },
    );
  });

  it('should not render first and last while all numbers fit', () => {
    expect(fixture.nativeElement.querySelector('.first-item, .last-item')).toBeNull();
  });

  it.each([
    { input: 'docked', className: 'docked' },
    { input: 'hasDockedBar', className: 'has-docked-bar' },
  ])('should take the $className look only while $input is set', ({ input, className }) => {
    const bar = (): HTMLElement => fixture.nativeElement.querySelector('.navigation-bar');
    expect(bar().classList).not.toContain(className);

    fixture.componentRef.setInput(input, true);
    fixture.detectChanges();
    expect(bar().classList).toContain(className);

    fixture.componentRef.setInput(input, false);
    fixture.detectChanges();
    expect(bar().classList).not.toContain(className);
  });

  it('should show a red error row instead of a navigation without a type', () => {
    fixture.componentRef.setInput('navigationBarType', undefined);
    fixture.detectChanges();

    const bar: HTMLElement = fixture.nativeElement.querySelector('.navigation-bar');
    expect(bar.classList).toContain('invalid');
    expect(bar.querySelector('.invalid-navigator')?.textContent?.trim()).toBe(
      'l8c-navigation-bar: set navigationBarType to item or action',
    );
    expect(bar.querySelector('.item-navigator, .action-navigator')).toBeNull();
  });

  it.each([
    { type: 'item', shown: '.item-navigator', hidden: '.action-navigator' },
    { type: 'action', shown: '.action-navigator', hidden: '.item-navigator' },
  ])('should render only the $type navigator for the $type type', ({ type, shown, hidden }) => {
    fixture.componentRef.setInput('navigationBarType', type);
    fixture.componentRef.setInput('backLabel', 'Back');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector(shown)).toBeTruthy();
    expect(fixture.nativeElement.querySelector(hidden)).toBeFalsy();
  });

  it('should render back link and done button only when labels are set', () => {
    fixture.componentRef.setInput('navigationBarType', 'action');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.action-navigator')).toBeFalsy();

    fixture.componentRef.setInput('backLabel', 'Back');
    fixture.componentRef.setInput('doneLabel', 'Done');
    fixture.detectChanges();

    let backEmitted = false;
    let doneEmitted = false;
    component.backClicked.subscribe(() => (backEmitted = true));
    component.doneClicked.subscribe(() => (doneEmitted = true));

    fixture.nativeElement.querySelector('.back-link button').click();
    expect(backEmitted).toBe(true);

    fixture.nativeElement.querySelector('.topbar-actions l8c-button button').click();
    expect(doneEmitted).toBe(true);
  });

  it('should render back link and done button as mini buttons', () => {
    fixture.componentRef.setInput('navigationBarType', 'action');
    fixture.componentRef.setInput('backLabel', 'Back');
    fixture.componentRef.setInput('doneLabel', 'Done');
    fixture.detectChanges();

    const buttons = fixture.debugElement
      .queryAll(By.directive(L8cButtonComponent))
      .map((button) => button.componentInstance as L8cButtonComponent);

    expect(buttons.map((button) => [button.action(), button.size()])).toEqual([
      ['ghost', 'mini'],
      ['primary', 'mini'],
    ]);
  });

  describe('fitting to its width', () => {
    let resize: (width: number) => void;
    const shown = (selector: string): boolean =>
      fixture.nativeElement.querySelector(selector) !== null;

    beforeEach(() => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(private readonly callback: () => void) {}
          observe(row: HTMLElement): void {
            resize = (width) => {
              Object.defineProperty(row, 'clientWidth', { configurable: true, value: width });
              this.callback();
              fixture.detectChanges();
            };
          }
          disconnect(): void {}
        },
      );
      fixture = TestBed.createComponent(L8cNavigationBarComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput('navigationBarType', 'item');
      fixture.componentRef.setInput('totalItems', 42);
      fixture.componentRef.setInput('label', 'Questions');
      fixture.componentRef.setInput('jumpLabel', 'Go to');
      fixture.detectChanges();
    });

    afterEach(() => vi.unstubAllGlobals());

    it.each([
      {
        name: 'should show everything up to maxVisibleItems on a wide bar',
        width: 1600,
        items: 10,
        labels: true,
      },
      {
        name: 'should drop the jump label, the count and the label on a narrow bar but keep three numbers',
        width: 430,
        items: 3,
        labels: false,
      },
    ])('$name', ({ width, items, labels }) => {
      resize(width);

      expect(navItems().length).toBe(items);
      expect([
        shown('.navigation-label'),
        shown('.navigation-count'),
        shown('.jump-label'),
      ]).toEqual([labels, labels, labels]);
    });

    it('should keep the jump label as the accessible name of the jump field', () => {
      resize(430);

      expect(fixture.nativeElement.querySelector('.jump-input').getAttribute('aria-label')).toBe(
        'Go to',
      );
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('shows the error row for an unknown navigationBarType and warns', () => {
      fixture.componentRef.setInput('navigationBarType', 'actoin');
      fixture.detectChanges();

      expect(component.navigationBarType()).toBeUndefined();
      expect(fixture.nativeElement.querySelector('.invalid-navigator')).toBeTruthy();
      expect(navItems()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
    });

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

    it('keeps only integers in problemPositions and warns', () => {
      fixture.componentRef.setInput('problemPositions', [3, 3.5, 'x'] as unknown as number[]);
      fixture.detectChanges();

      expect(component.hasProblem(3)).toBe(true);
      expect(navItems().filter((item) => item.classList.contains('problem')).length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      { input: 'problemItemAriaLabel', fallback: 'Problem' },
      { input: 'previousLabel', fallback: 'Previous' },
      { input: 'nextLabel', fallback: 'Next' },
      { input: 'firstLabel', fallback: 'First' },
      { input: 'lastLabel', fallback: 'Last' },
    ] as const)(
      'falls back to "$fallback" for an invalid $input and warns',
      ({ input, fallback }) => {
        fixture.componentRef.setInput(input, {} as unknown as string);
        fixture.detectChanges();

        expect(component[input]()).toBe(fallback);
        expect(warn).toHaveBeenCalledTimes(1);
      },
    );

    it.each(['docked', 'hasDockedBar'] as const)(
      'falls back to false for an invalid %s and warns',
      (input) => {
        fixture.componentRef.setInput(input, 'yes');
        fixture.detectChanges();

        expect(component[input]()).toBe(false);
        expect(warn).toHaveBeenCalledTimes(1);
      },
    );

    it('reads the bare showCount attribute as true', () => {
      fixture.componentRef.setInput('showCount', '');
      expect(component.showCount()).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
