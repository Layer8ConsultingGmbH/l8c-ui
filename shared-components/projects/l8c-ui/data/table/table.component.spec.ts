import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTableComponent } from './table.component';
import { ColumnSort, TableColumn, PageableData } from './table.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

interface Booking {
  id: number;
  day: string;
  type: string;
  hours: number;
}

const BOOKINGS: Booking[] = [
  { id: 1, day: 'Mon', type: 'Project', hours: 4 },
  { id: 2, day: 'Mon', type: 'Training', hours: 3 },
  { id: 3, day: 'Tue', type: 'Vacation', hours: 8 },
  { id: 4, day: 'Wed', type: 'Project', hours: 2 },
  { id: 5, day: 'Wed', type: 'Project', hours: 5 },
  { id: 6, day: 'Wed', type: 'Training', hours: 1 },
];

const BOOKING_COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day', sortable: true },
  { key: 'type', label: 'Type', filterable: true },
  { key: 'hours', label: 'Hours', sortable: true, cellType: 'number' },
  { key: 'actions', label: 'Actions', cellType: 'action' },
];

@Component({
  imports: [L8cTableComponent],
  template: `
    <l8c-table
      [columns]="columns()"
      [data]="data()"
      groupBy="day"
      [groupValue]="groupValue()"
      [groupActionsWidth]="groupActionsWidth()"
      [columnLines]="columnLines()"
      (sortChanged)="sort($event)"
      (filterChanged)="filter($event)"
      (rowClicked)="clicked.push($event)"
    >
      <ng-template #groupActions let-rows let-value="value">
        <button type="button" class="book">Book {{ value }}: {{ rows.length }}</button>
      </ng-template>
    </l8c-table>
  `,
})
class GroupedTableHostComponent {
  readonly columns = signal(BOOKING_COLUMNS);
  readonly data = signal(BOOKINGS);
  readonly groupValue = signal<((row: Booking) => unknown) | undefined>(undefined);
  readonly groupActionsWidth = signal<number | undefined>(96);
  readonly columnLines = signal(false);
  readonly clicked: Booking[] = [];

  sort({ column, direction }: { column: string; direction: ColumnSort }): void {
    const key = column as keyof Booking;
    const sorted = [...BOOKINGS].sort((a, b) =>
      String(a[key]).localeCompare(String(b[key]), 'en', { numeric: true }),
    );
    this.data.set(
      direction === 'none' ? BOOKINGS : direction === 'asc' ? sorted : sorted.reverse(),
    );
  }

  filter({ column, value }: { column: string; value: string }): void {
    const key = column as keyof Booking;
    this.data.set(
      BOOKINGS.filter((row) => String(row[key]).toLowerCase().includes(value.toLowerCase())),
    );
  }
}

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

  it('should leave the table as before without groupBy and columnLines', () => {
    render({ columns: BOOKING_COLUMNS, data: BOOKINGS });
    const root: HTMLElement = fixture.nativeElement.querySelector('.l8c-table');

    expect(root.className).toBe('l8c-table');
    expect(fixture.nativeElement.querySelectorAll('tbody').length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('tbody th, colgroup').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('thead tr > *').length).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('.column-line').length).toBe(0);
  });

  it('should mark every column but the first for a line on its left with columnLines', () => {
    render({ columns: BOOKING_COLUMNS, data: BOOKINGS, columnLines: true });
    const root: HTMLElement = fixture.nativeElement.querySelector('.l8c-table');
    const lined = (selector: string): boolean[] =>
      Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector)).map((cell) =>
        cell.classList.contains('column-line'),
      );

    expect(root.classList).toContain('column-lines');
    expect(root.classList).toContain('grid-lines');
    expect(lined('thead tr > *')).toEqual([false, true, true, true]);
    expect(lined('tbody tr:first-child > *')).toEqual([false, true, true, true]);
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

  describe('sticky header', () => {
    let resize: (tableWidth: number, containerWidth: number) => void;
    const root = (): HTMLElement => fixture.nativeElement.querySelector('.l8c-table');
    const headerTops = (): string[] =>
      Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('thead tr > *')).map(
        (cell) => cell.style.top,
      );

    beforeEach(() => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(private readonly callback: () => void) {}
          observe(): void {
            resize = (tableWidth, containerWidth) => {
              const table = fixture.nativeElement.querySelector('table');
              const container = fixture.nativeElement.querySelector('.table-container');
              Object.defineProperty(table, 'offsetWidth', {
                configurable: true,
                value: tableWidth,
              });
              Object.defineProperty(container, 'clientWidth', {
                configurable: true,
                value: containerWidth,
              });
              this.callback();
              fixture.detectChanges();
            };
          }
          disconnect(): void {}
        },
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    it.each([
      { name: '0 by default', stickyTop: undefined, top: '0px' },
      { name: 'a px number', stickyTop: 48, top: '48px' },
      { name: 'a CSS length', stickyTop: '4rem', top: '4rem' },
    ])('should let the header stick at stickyTop as $name', ({ stickyTop, top }) => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyHeader: true, stickyTop });
      resize(800, 800);

      expect(root().classList).toContain('sticky-header');
      expect(headerTops()).toEqual([top, top, top, top]);
    });

    it('should scroll sideways without a stuck header while the table is wider than its container', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyHeader: true, stickyTop: 48 });

      resize(1200, 800);
      expect(root().classList).not.toContain('sticky-header');
      expect(headerTops()).toEqual(['', '', '', '']);

      resize(800, 800);
      expect(root().classList).toContain('sticky-header');
      expect(headerTops()).toEqual(['48px', '48px', '48px', '48px']);
    });

    it('should leave the header as before without stickyHeader', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyTop: 48 });

      expect(root().classList).not.toContain('sticky-header');
      expect(headerTops()).toEqual(['', '', '', '']);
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

    it('renders no row groups for a groupBy that is not a string and warns', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, groupBy: { key: 'day' } });

      expect(fixture.nativeElement.querySelectorAll('tbody').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('groups by the groupBy column when groupValue is not a function and warns', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, groupBy: 'day', groupValue: 'type' });

      expect(component.groupValue()).toBeUndefined();
      expect(fixture.nativeElement.querySelectorAll('tbody').length).toBe(3);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads an unknown columnLines value as off and warns', () => {
      render({ columns: [], columnLines: 'maybe' });

      expect(component.columnLines()).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads an unknown stickyHeader value as off and an invalid stickyTop as 0, and warns', () => {
      render({ columns: [], stickyHeader: 'maybe', stickyTop: 'high' });

      expect(component.stickyHeader()).toBe(false);
      expect(component.stickyTop()).toBe(0);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('ignores an invalid groupActionsWidth and warns', () => {
      render({ columns: [], groupActionsWidth: 'wide' });

      expect(component.groupActionsWidth()).toBeUndefined();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});

describe('L8cTableComponent row groups', () => {
  let host: ComponentFixture<GroupedTableHostComponent>;

  const all = (selector: string): HTMLElement[] =>
    Array.from(host.nativeElement.querySelectorAll(selector));
  const groupCells = (): { day: string; rowspan: string | null }[] =>
    all('tbody th[scope="rowgroup"]').map((cell) => ({
      day: cell.textContent!.trim(),
      rowspan: cell.getAttribute('rowspan'),
    }));
  const rowsPerGroup = (): number[] =>
    all('tbody').map((tbody) => tbody.querySelectorAll('tr').length);
  const clickSort = (label: string): void => {
    host.nativeElement.querySelector(`[aria-label="Sort by ${label}"]`).click();
    host.detectChanges();
  };

  beforeEach(() => {
    host = TestBed.createComponent(GroupedTableHostComponent);
    host.detectChanges();
  });

  it('should render the group cell once per group as the header of its rows, spanning them', () => {
    expect(rowsPerGroup()).toEqual([2, 1, 3]);
    expect(all('tbody').every((tbody) => tbody.classList.contains('row-group'))).toBe(true);
    expect(groupCells()).toEqual([
      { day: 'Mon', rowspan: '2' },
      { day: 'Tue', rowspan: null },
      { day: 'Wed', rowspan: '3' },
    ]);
  });

  it('should render the group action once per group, spanning its rows, with its rows and value', () => {
    const cells = all('tbody .group-actions-cell');

    expect(cells.map((cell) => cell.getAttribute('rowspan'))).toEqual(['2', null, '3']);
    expect(cells.map((cell) => cell.textContent!.trim())).toEqual([
      'Book Mon: 2',
      'Book Tue: 1',
      'Book Wed: 3',
    ]);
  });

  it('should dissolve the groups when the table is sorted by another column', () => {
    clickSort('Hours');

    expect(rowsPerGroup()).toEqual([1, 1, 1, 1, 1, 1]);
    expect(groupCells()).toEqual(
      ['Wed', 'Wed', 'Mon', 'Mon', 'Wed', 'Tue'].map((day) => ({ day, rowspan: null })),
    );
  });

  it('should keep one group action per group while dissolved, in the first row of the group', () => {
    clickSort('Hours');

    expect(all('tbody .group-actions-cell').map((cell) => cell.textContent!.trim())).toEqual([
      'Book Wed: 3',
      '',
      'Book Mon: 2',
      '',
      '',
      'Book Tue: 1',
    ]);
  });

  it.each([
    { name: 'sorted by the group column', sortClicks: ['Hours', 'Day'] },
    { name: 'no longer sorted', sortClicks: ['Hours', 'Hours', 'Hours'] },
  ])('should bring the groups back when the table is $name', ({ sortClicks }) => {
    sortClicks.forEach(clickSort);

    expect(rowsPerGroup()).toEqual([2, 1, 3]);
    expect(groupCells().map((cell) => cell.rowspan)).toEqual(['2', null, '3']);
  });

  it('should keep the remaining rows of a group merged when a filter removes some', () => {
    const input: HTMLInputElement = host.nativeElement.querySelector('.filter-input');
    input.value = 'project';
    input.dispatchEvent(new Event('input'));
    host.detectChanges();

    expect(groupCells()).toEqual([
      { day: 'Mon', rowspan: null },
      { day: 'Wed', rowspan: '2' },
    ]);
  });

  it('should mark the cell of the first column for the hover bar, which is the group cell when the group column comes first', () => {
    expect(all('tbody .group-edge')).toEqual(all('tbody th[scope="rowgroup"]'));
    expect(host.nativeElement.querySelector('table').classList).toContain('hoverable');
  });

  it('should group by the value of groupValue and show the cell value of the first row', () => {
    host.componentInstance.groupValue.set((row) => row.type);
    host.detectChanges();

    expect(rowsPerGroup()).toEqual([1, 1, 1, 2, 1]);
    expect(groupCells().map((cell) => cell.day)).toEqual(['Mon', 'Mon', 'Tue', 'Wed', 'Wed']);
  });

  it('should join the group action to a last action column: one header cell, no line between them', () => {
    const headers = all('thead tr > *');

    expect(headers.length).toBe(4);
    expect(headers[3].getAttribute('colspan')).toBe('2');
    expect(all('tbody .joins-group-actions').length).toBe(6);
    expect(all('tbody .joins-row-actions').length).toBe(3);
  });

  it('should give the group action an empty header cell of its own when the last column is no action column', () => {
    host.componentInstance.columns.set(BOOKING_COLUMNS.slice(0, 3));
    host.detectChanges();

    const headers = all('thead tr > *');
    expect(headers.map((cell) => cell.getAttribute('colspan'))).toEqual([null, null, null, null]);
    expect(headers[3].matches('td.group-actions-heading')).toBe(true);
    expect(headers[3].textContent!.trim()).toBe('');
    expect(all('tbody .joins-row-actions').length).toBe(0);
  });

  it.each([
    { name: 'groupActionsWidth', width: 96, expected: '96px' },
    { name: 'the content width without groupActionsWidth', width: undefined, expected: '1px' },
  ])('should size the group action column to $name', ({ width, expected }) => {
    host.componentInstance.groupActionsWidth.set(width);
    host.detectChanges();

    const cols = all('colgroup col');
    expect(cols.length).toBe(5);
    expect(cols[4].style.width).toBe(expected);
  });

  it('should span the empty row over the group action column', () => {
    host.componentInstance.data.set([]);
    host.detectChanges();

    expect(host.nativeElement.querySelector('.no-data-row td').getAttribute('colspan')).toBe('5');
  });

  it('should not report a row click for a click on the group action', () => {
    host.nativeElement.querySelector('.book').click();

    expect(host.componentInstance.clicked).toEqual([]);
  });

  it('should report a click on the group cell as a click on the first row of the group', () => {
    all('tbody th[scope="rowgroup"]')[2].click();

    expect(host.componentInstance.clicked).toEqual([BOOKINGS[3]]);
  });

  it('should draw the column lines next to a merged group cell but not between the row actions and the group action', () => {
    host.componentInstance.columnLines.set(true);
    host.detectChanges();
    const lined = (row: Element): boolean[] =>
      Array.from(row.children).map((cell) => cell.classList.contains('column-line'));
    const mondayRows = host.nativeElement.querySelectorAll('tbody')[0].querySelectorAll('tr');

    expect(lined(host.nativeElement.querySelector('thead tr'))).toEqual([false, true, true, true]);
    expect(lined(mondayRows[0])).toEqual([false, true, true, true, false]);
    expect(lined(mondayRows[1])).toEqual([true, true, true]);
  });

  it('should draw a column line before a group action with a header cell of its own', () => {
    host.componentInstance.columns.set(BOOKING_COLUMNS.slice(0, 3));
    host.componentInstance.columnLines.set(true);
    host.detectChanges();

    expect(host.nativeElement.querySelector('.group-actions-heading').classList).toContain(
      'column-line',
    );
    expect(all('tbody .group-actions-cell.column-line').length).toBe(3);
  });

  it('should mark a grouped table for the lines of groups: solid between groups, dashed inside', () => {
    const root: HTMLElement = host.nativeElement.querySelector('.l8c-table');

    expect(root.classList).toContain('grouped');
    expect(root.classList).toContain('grid-lines');
    expect(all('tbody .spans-group').length).toBe(6);
  });
});
