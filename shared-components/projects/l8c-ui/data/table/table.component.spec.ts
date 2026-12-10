import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTableComponent } from './table.component';
import { TableColumn, PageableData } from './table.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cTableComponent', () => {
  let component: L8cTableComponent;
  let fixture: ComponentFixture<L8cTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cTableComponent);
    component = fixture.componentInstance;
  });

  function render(inputs: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render table with columns', () => {
    const columns: TableColumn[] = [
      { key: 'name', label: 'Name' },
      { key: 'age', label: 'Age' },
    ];

    render({ columns });

    const headers = fixture.nativeElement.querySelectorAll('th');
    expect(headers.length).toBe(2);
    expect(headers[0].textContent.trim()).toBe('Name');
    expect(headers[1].textContent.trim()).toBe('Age');
  });

  it('should render table with data', () => {
    const columns: TableColumn[] = [
      { key: 'name', label: 'Name' },
      { key: 'age', label: 'Age' },
    ];
    const data = [
      { name: 'John', age: 30 },
      { name: 'Jane', age: 25 },
    ];

    render({ columns, data });

    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
  });

  it('should emit rowClicked event when row is clicked', () => {
    const columns: TableColumn[] = [{ key: 'name', label: 'Name' }];
    const data = [{ name: 'John' }];

    render({ columns, data });

    let emittedRow: any;
    component.rowClicked.subscribe((row) => {
      emittedRow = row;
    });

    const row = fixture.nativeElement.querySelector('tbody tr');
    row.click();

    expect(emittedRow).toEqual({ name: 'John' });
  });

  it('should render a no-data row when the data is empty', () => {
    render({
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'age', label: 'Age' },
      ],
    });

    const emptyRow = fixture.nativeElement.querySelector('.no-data-row td');
    expect(emptyRow).toBeTruthy();
    expect(emptyRow.getAttribute('colspan')).toBe('2');
  });

  it('should apply the column formatter', () => {
    render({
      columns: [{ key: 'price', label: 'Price', formatter: (value: number) => `${value} EUR` }],
      data: [{ price: 10 }],
    });

    const cell = fixture.nativeElement.querySelector('tbody td');
    expect(cell.textContent.trim()).toBe('10 EUR');
  });

  it('should render status cells with the mapped tone', () => {
    render({
      columns: [{ key: 'status', label: 'Status', cellType: 'status' }],
      data: [{ status: 'Completed' }, { status: 'Failed' }, { status: 'something unknown' }],
    });

    const badges = fixture.nativeElement.querySelectorAll('.status-badge');
    expect(badges[0].getAttribute('data-tone')).toBe('success');
    expect(badges[1].getAttribute('data-tone')).toBe('error');
    expect(badges[2].getAttribute('data-tone')).toBe('neutral');
  });

  it('should render a copy button for textCopy cells', () => {
    render({
      columns: [{ key: 'link', label: 'Link', cellType: 'textCopy' }],
      data: [{ link: 'https://example.com' }],
    });

    const cell = fixture.nativeElement.querySelector('.text-copy-cell');
    expect(cell.textContent).toContain('https://example.com');
    expect(cell.querySelector('l8c-button')).toBeTruthy();
  });

  describe('sorting', () => {
    const sortableColumns: TableColumn[] = [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'age', label: 'Age', sortable: true },
    ];

    beforeEach(() => {
      render({ columns: sortableColumns, data: [{ name: 'John', age: 30 }] });
    });

    it('should cycle the sort direction none -> asc -> desc -> none', () => {
      const emitted: { column: string; direction: string }[] = [];
      component.sortChanged.subscribe((event) => emitted.push(event));
      const sortButton = fixture.nativeElement.querySelector('.sort-button');

      sortButton.click();
      sortButton.click();
      sortButton.click();

      expect(emitted).toEqual([
        { column: 'name', direction: 'asc' },
        { column: 'name', direction: 'desc' },
        { column: 'name', direction: 'none' },
      ]);
    });

    it('should keep only one column sorted at a time', () => {
      component.toggleSort(sortableColumns[0]);
      expect(component.getSortState(sortableColumns[0])).toBe('asc');

      component.toggleSort(sortableColumns[1]);

      expect(component.getSortState(sortableColumns[1])).toBe('asc');
      expect(component.getSortState(sortableColumns[0])).toBe('none');
    });

    it('should ignore toggleSort on non-sortable columns', () => {
      let emitted = false;
      component.sortChanged.subscribe(() => (emitted = true));

      component.toggleSort({ key: 'other', label: 'Other' });

      expect(emitted).toBe(false);
    });
  });

  describe('filtering', () => {
    const filterableColumn: TableColumn = { key: 'name', label: 'Name', filterable: true };

    beforeEach(() => {
      render({ columns: [filterableColumn], data: [{ name: 'John' }] });
    });

    it('should emit filterChanged on filter input', () => {
      const emitted: { column: string; value: string }[] = [];
      component.filterChanged.subscribe((event) => emitted.push(event));

      const input: HTMLInputElement = fixture.nativeElement.querySelector('.filter-input');
      input.value = 'jo';
      input.dispatchEvent(new Event('input'));

      expect(emitted).toEqual([{ column: 'name', value: 'jo' }]);
      expect(component.getFilterValue(filterableColumn)).toBe('jo');
    });

    it('should clear the filter and emit an empty value', () => {
      component.onFilterInput(filterableColumn, 'jo');
      const emitted: { column: string; value: string }[] = [];
      component.filterChanged.subscribe((event) => emitted.push(event));

      fixture.nativeElement.querySelector('.filter-clear-button').click();

      expect(emitted).toEqual([{ column: 'name', value: '' }]);
      expect(component.getFilterValue(filterableColumn)).toBe('');
    });
  });

  describe('pagination', () => {
    const pageable: PageableData<{ name: string }> = {
      items: [{ name: 'John' }, { name: 'Jane' }],
      total: 12,
      page: 0,
      size: 2,
      pages: 6,
    };

    beforeEach(() => {
      render({
        columns: [{ key: 'name', label: 'Name' }],
        showPagination: true,
        pageableData: pageable,
      });
    });

    it('should display the items of the pageable data', () => {
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      expect(rows.length).toBe(2);
      expect(fixture.nativeElement.querySelector('l8c-pagination')).toBeTruthy();
    });

    it('should forward pageChange events from the pagination', () => {
      let emitted: { page: number; size: number } | undefined;
      component.pageChanged.subscribe((event) => (emitted = event));

      const nextButton = fixture.nativeElement.querySelector('[aria-label="Next page"]');
      nextButton.click();

      expect(emitted).toEqual({ page: 1, size: 2 });
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('renders no columns for a non-array columns value and warns', () => {
      render({ columns: 'name' });

      expect(fixture.nativeElement.querySelectorAll('th').length).toBe(0);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('drops empty rows from data and warns', () => {
      render({
        columns: [{ key: 'name', label: 'Name' }],
        data: [{ name: 'A' }, null, { name: 'B' }],
      });

      expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads the bare striped attribute as true and an unknown string as the default', () => {
      render({ columns: [], striped: '', hoverable: 'maybe' });

      expect(component.striped()).toBe(true);
      expect(component.hoverable()).toBe(true);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
