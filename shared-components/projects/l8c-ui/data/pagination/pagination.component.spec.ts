import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cPaginationComponent } from './pagination.component';
import { PageChangeEvent } from './pagination.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cPaginationComponent', () => {
  let component: L8cPaginationComponent;
  let fixture: ComponentFixture<L8cPaginationComponent>;
  let events: PageChangeEvent[];

  function pageButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.pagination-btn')).filter((btn) =>
      /^\d+$/.test((btn as HTMLButtonElement).textContent!.trim()),
    ) as HTMLButtonElement[];
  }

  function navButton(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`[aria-label="${label}"]`);
  }

  function setInputs(inputs: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  }

  const pageSizeField = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.page-size-select [role="combobox"]');

  function openPageSizes(): HTMLElement[] {
    pageSizeField().click();
    fixture.detectChanges();
    return Array.from(fixture.nativeElement.querySelectorAll('.page-size-select [role="option"]'));
  }

  function selectPageSize(size: string): void {
    openPageSizes()
      .find((option) => option.textContent!.trim() === size)!
      .click();
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cPaginationComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cPaginationComponent);
    component = fixture.componentInstance;
    events = [];
    component.pageChange.subscribe((event) => events.push(event));
    setInputs({ currentPage: 0, totalPages: 3, totalItems: 30, pageSize: 10 });
    await settle();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render one button per page when all pages fit', () => {
    const buttons = pageButtons();
    expect(buttons.length).toBe(3);
    expect(buttons[0].classList.contains('active')).toBe(true);
    expect(buttons[0].getAttribute('aria-current')).toBe('page');
  });

  it.each([
    {
      name: 'should window the visible pages around the current page',
      currentPage: 10,
      visible: [8, 9, 10, 11, 12],
    },
    {
      name: 'should clamp the window at the end of the page range',
      currentPage: 19,
      visible: [15, 16, 17, 18, 19],
    },
  ])('$name', ({ currentPage, visible }) => {
    setInputs({ totalPages: 20, currentPage });

    expect(component.visiblePages()).toEqual(visible);
  });

  it('should show the page info text with start, end and total', () => {
    const info = fixture.nativeElement.querySelector('.page-info');
    expect(info.textContent.trim()).toBe('Showing 1 to 10 of 30 entries');
  });

  it('should cap the end item at the total item count', () => {
    setInputs({ currentPage: 2, totalItems: 25 });

    expect(component.endItem()).toBe(25);
  });

  it.each([
    {
      name: 'should emit pageChange when another page is clicked',
      index: 2,
      emitted: [{ page: 2, size: 10 }],
    },
    { name: 'should not emit when the current page is clicked', index: 0, emitted: [] },
  ])('$name', ({ index, emitted }) => {
    pageButtons()[index].click();

    expect(events).toEqual(emitted);
  });

  it.each([
    {
      name: 'should disable previous/first on the first page and navigate next/last',
      currentPage: 0,
      disabled: ['Previous page', 'First page'],
      clicked: ['Next page', 'Last page'],
      emitted: [
        { page: 1, size: 10 },
        { page: 2, size: 10 },
      ],
    },
    {
      name: 'should disable next/last on the last page and navigate previous/first',
      currentPage: 2,
      disabled: ['Next page', 'Last page'],
      clicked: ['Previous page', 'First page'],
      emitted: [
        { page: 1, size: 10 },
        { page: 0, size: 10 },
      ],
    },
  ])('$name', ({ currentPage, disabled, clicked, emitted }) => {
    setInputs({ currentPage });

    expect(disabled.map((label) => navButton(label).disabled)).toEqual([true, true]);

    clicked.forEach((label) => navButton(label).click());

    expect(events).toEqual(emitted);
  });

  it('should hide first/last buttons when showFirstLast is false', () => {
    setInputs({ showFirstLast: false });

    expect(navButton('First page')).toBeNull();
    expect(navButton('Last page')).toBeNull();
  });

  it('should hide the page info when disabled or empty', () => {
    setInputs({ showPageInfo: false });
    expect(fixture.nativeElement.querySelector('.page-info')).toBeNull();

    setInputs({ showPageInfo: true, totalItems: 0 });
    expect(fixture.nativeElement.querySelector('.page-info')).toBeNull();
  });

  it.each([
    {
      name: 'should emit page 0 with the new size when the page size changes',
      size: '25',
      pageSize: 25,
      emitted: [{ page: 0, size: 25 }],
    },
    {
      name: 'should not emit when the same page size is re-selected',
      size: '10',
      pageSize: 10,
      emitted: [],
    },
  ])('$name', ({ size, pageSize, emitted }) => {
    selectPageSize(size);

    expect(component.pageSize()).toBe(pageSize);
    expect(events).toEqual(emitted);
  });

  it('should offer exactly the page size options and mark the current one', () => {
    setInputs({ pageSizeOptions: [10, 50] });

    const options = openPageSizes();

    expect(options.map((option) => option.textContent!.trim())).toEqual(['10', '50']);
    expect(options.map((option) => option.getAttribute('aria-selected'))).toEqual([
      'true',
      'false',
    ]);
  });

  it.each([
    { name: 'should show a page size the application sets', size: 25 },
    { name: 'should show a page size that is not among the options', size: 20 },
  ])('$name', async ({ size }) => {
    setInputs({ pageSize: size });
    await settle();

    expect(pageSizeField().textContent!.trim()).toBe(String(size));
    expect(events).toEqual([]);
  });

  it('should name the page size field after its label', () => {
    setInputs({ itemsPerPageLabel: 'Rows:' });

    expect(pageSizeField().getAttribute('aria-label')).toBe('Rows:');
    expect(fixture.nativeElement.querySelector('.page-size-label').textContent).toBe('Rows:');
  });

  it('should show the page size in a compact field', () => {
    expect(
      fixture.nativeElement.querySelector('.page-size-select').classList.contains('compact'),
    ).toBe(true);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('falls back for non-numeric totalPages and clamps a negative currentPage', () => {
      setInputs({ totalPages: 'many', currentPage: -3 });

      expect(component.totalPages()).toBe(0);
      expect(component.currentPage()).toBe(0);
      expect(pageButtons().length).toBe(0);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('parses numeric strings and rounds maxVisiblePages to at least 1', () => {
      setInputs({ totalPages: '4', maxVisiblePages: 0 });

      expect(component.totalPages()).toBe(4);
      expect(component.maxVisiblePages()).toBe(1);
      expect(component.visiblePages()).toEqual([0]);
    });

    it('drops page size options that are no positive integer', () => {
      setInputs({ pageSizeOptions: [10, 0, -5, 2.5, 'x', 25] });

      expect(openPageSizes().map((option) => option.textContent!.trim())).toEqual(['10', '25']);
      expect(warn).toHaveBeenCalled();
    });

    it('treats an invalid pageSize model value as 1 in the page info', () => {
      setInputs({ pageSize: Number.NaN, currentPage: 2 });

      expect(component.safePageSize()).toBe(1);
      expect(component.startItem()).toBe(3);
      expect(warn).toHaveBeenCalled();
    });
  });
});
