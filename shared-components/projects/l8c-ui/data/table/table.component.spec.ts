import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cTableComponent } from './table.component';
import {
  ColumnSort,
  TableColumn,
  TableColumnMenuLabels,
  TableColumnState,
  PageableData,
} from './table.model';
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

interface TimesheetRow {
  id: number;
  day: string;
  project: string;
  time: string;
  hours: number;
  role: string;
  note: string;
}

const TIMESHEET: TimesheetRow[] = [
  { id: 1, day: 'Mon', project: 'Alpha', time: '09:00', hours: 4, role: 'Lead', note: 'Review' },
  { id: 2, day: 'Mon', project: 'Beta', time: '13:00', hours: 3, role: 'Dev', note: 'Planning' },
  { id: 3, day: 'Tue', project: 'Alpha', time: '09:00', hours: 8, role: 'Dev', note: 'Review' },
];

const TIMESHEET_COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day', fixed: true },
  { key: 'project', label: 'Project' },
  { key: 'time', label: 'Time' },
  { key: 'hours', label: 'Hours', cellType: 'number' },
  { key: 'role', label: 'Role' },
  { key: 'note', label: 'Note', sortable: true, filterable: true },
  { key: 'actions', label: '', cellType: 'action' },
];

const REQUEST_COLUMN: TableColumn = { key: 'request', label: 'Request', cellType: 'action' };

const withRequestColumn = (changes: Partial<TableColumn> = {}): TableColumn[] => [
  ...TIMESHEET_COLUMNS.slice(0, 2),
  { ...REQUEST_COLUMN, ...changes },
  ...TIMESHEET_COLUMNS.slice(2),
];

@Component({
  imports: [L8cTableComponent],
  template: `
    <div (keydown)="keysAroundTable.push($event.key)">
      <l8c-table
        [columns]="columns()"
        [data]="data()"
        [groupBy]="groupBy()"
        [columnLines]="columnLines()"
        columnMenu
        [(columnState)]="columnState"
        [columnMenuLabels]="labels()"
        (sortChanged)="sort($event)"
        (filterChanged)="filter($event)"
      >
        <ng-template #cellTemplate let-row="row" let-column="column">
          @if (column.key === 'actions') {
            <button type="button" class="edit">Edit</button>
          } @else {
            {{ row.project }} at {{ row.time }}
          }
        </ng-template>
        @if (groupActions()) {
          <ng-template #groupActions let-rows let-value="value">
            <button type="button" class="book">Book {{ value }}: {{ rows.length }}</button>
          </ng-template>
        }
      </l8c-table>
    </div>
  `,
})
class ColumnMenuHostComponent {
  readonly columns = signal(TIMESHEET_COLUMNS);
  readonly data = signal(TIMESHEET);
  readonly groupBy = signal<string | undefined>(undefined);
  readonly groupActions = signal(false);
  readonly columnLines = signal(false);
  readonly columnState = signal<TableColumnState | null>(null);
  readonly labels = signal<Partial<TableColumnMenuLabels> | null>(null);
  readonly keysAroundTable: string[] = [];
  private filters: Record<string, string> = {};
  private sorting: { column: string; direction: ColumnSort } = { column: '', direction: 'none' };

  sort(sorting: { column: string; direction: ColumnSort }): void {
    this.sorting = sorting;
    this.show();
  }

  filter({ column, value }: { column: string; value: string }): void {
    this.filters = { ...this.filters, [column]: value };
    this.show();
  }

  private show(): void {
    const { column, direction } = this.sorting;
    const key = column as keyof TimesheetRow;
    const rows = TIMESHEET.filter((row) =>
      Object.entries(this.filters).every(([name, value]) =>
        String(row[name as keyof TimesheetRow])
          .toLowerCase()
          .includes(value.toLowerCase()),
      ),
    );
    if (direction !== 'none') {
      rows.sort((a, b) => String(a[key]).localeCompare(String(b[key])));
    }
    this.data.set(direction === 'desc' ? rows.reverse() : rows);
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

  it('should render no column menu without columnMenu and show every column, whatever columnState and defaultHidden say', () => {
    render({
      columns: TIMESHEET_COLUMNS.map((column) => ({ ...column, defaultHidden: true })),
      data: TIMESHEET,
      columnState: { order: ['note', 'role'], hidden: ['project'] },
    });

    expect(fixture.nativeElement.querySelector('.column-menu-button')).toBeNull();
    expect(
      Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('thead th')).map((cell) =>
        cell.textContent!.trim(),
      ),
    ).toEqual(['Day', 'Project', 'Time', 'Hours', 'Role', 'Note', '']);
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
    const root = (): HTMLElement => fixture.nativeElement.querySelector('.l8c-table');
    const container = (): HTMLElement => fixture.nativeElement.querySelector('.table-container');
    const headerCells = (): HTMLElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('thead tr > *'));

    it.each([
      { name: '0 by default', stickyTop: undefined, top: '0px' },
      { name: 'a px number', stickyTop: 48, top: '48px' },
      { name: 'a CSS length', stickyTop: '4rem', top: '4rem' },
    ])('should let the header stick at stickyTop as $name', ({ stickyTop, top }) => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyHeader: true, stickyTop });

      expect(root().classList).toContain('l8c-table-sticky-header');
      expect(headerCells().map((cell) => cell.style.top)).toEqual([top, top, top, top]);
    });

    it('should let a wider table grow past its container with its border, without a scroll container', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyHeader: true });

      expect(getComputedStyle(root())).toMatchObject({
        width: 'fit-content',
        minWidth: '100%',
        overflow: 'clip',
      });
      expect(getComputedStyle(container()).overflowX).toBe('visible');
      expect(headerCells().map((cell) => getComputedStyle(cell).position)).toEqual([
        'sticky',
        'sticky',
        'sticky',
        'sticky',
      ]);
    });

    it('should scroll a wider table sideways inside its border without stickyHeader', () => {
      render({ columns: BOOKING_COLUMNS, data: BOOKINGS, stickyTop: 48 });

      expect(root().classList).not.toContain('l8c-table-sticky-header');
      expect(getComputedStyle(root())).toMatchObject({ width: '100%', overflow: 'hidden' });
      expect(getComputedStyle(container()).overflowX).toBe('auto');
      expect(headerCells().map((cell) => cell.style.top)).toEqual(['', '', '', '']);
      expect(headerCells().map((cell) => getComputedStyle(cell).position)).not.toContain('sticky');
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

    it('reads an unknown columnMenu value as off and warns', () => {
      render({ columns: TIMESHEET_COLUMNS, columnMenu: 'maybe' });

      expect(component.columnMenu()).toBe(false);
      expect(fixture.nativeElement.querySelector('.column-menu-button')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      { name: 'a list of keys', columnState: ['role'] },
      { name: 'a state without hidden', columnState: { order: ['role'] } },
    ])('shows the default columns for $name as columnState and warns', ({ columnState }) => {
      render({ columns: TIMESHEET_COLUMNS, columnMenu: true, columnState });

      expect(component.columnState()).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(7);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('keeps the English texts for columnMenuLabels that are no object and warns', () => {
      render({ columns: TIMESHEET_COLUMNS, columnMenu: true, columnMenuLabels: 'Spalten' });

      expect(
        fixture.nativeElement.querySelector('.column-menu-button').getAttribute('aria-label'),
      ).toBe('Table settings');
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

describe('L8cTableComponent column menu', () => {
  let host: ComponentFixture<ColumnMenuHostComponent>;

  const query = <E extends Element = HTMLElement>(selector: string): E =>
    host.nativeElement.querySelector(selector);
  const all = (selector: string): HTMLElement[] =>
    Array.from(host.nativeElement.querySelectorAll(selector));
  const texts = (selector: string): string[] =>
    all(selector).map((cell) => cell.textContent!.trim());
  const trigger = (): HTMLButtonElement => query('.column-menu-button');
  const tooltip = (): HTMLElement | null => document.body.querySelector('.l8c-tooltip');
  const panel = (): HTMLElement | null => query('.column-menu-panel');
  const item = (label: string): HTMLElement =>
    all('.column-menu-item').find((row) => row.textContent!.includes(label))!;
  const moveButton = (key: string, direction: 'up' | 'down'): HTMLButtonElement =>
    query(`[data-move="${direction}"][data-column="${key}"] button`);
  const press = (key: string): void => {
    panel()!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    host.detectChanges();
  };
  const click = (element: HTMLElement): void => {
    element.click();
    host.detectChanges();
  };
  const dispatch = (type: string, target: Element): void => {
    target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    host.detectChanges();
  };
  const openMenu = (): void => click(trigger());
  const observeTableResizes = () => {
    const observer = {
      resize: (): void => undefined,
      observed: [] as Element[],
      disconnect: vi.fn(),
    };
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observer.resize = callback;
        }
        observe(target: Element): void {
          observer.observed.push(target);
        }
        disconnect(): void {
          observer.disconnect();
        }
      },
    );
    return observer;
  };

  beforeEach(() => {
    host = TestBed.createComponent(ColumnMenuHostComponent);
    document.body.appendChild(host.nativeElement);
    host.detectChanges();
  });

  afterEach(() => {
    host.nativeElement.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should show the default columns without a column state, with the gear in the header field of the row actions', () => {
    expect(texts('thead th')).toEqual(['Day', 'Project', 'Time', 'Hours', 'Role', 'Note', '']);
    expect(query('thead th:last-child .heading-label').classList).toContain('visually-hidden');
    expect(query('thead th:last-child').classList).toContain('column-menu-heading');
  });

  it('should keep the hidden title of the row actions inside the box that scrolls the table, so it cannot widen the page', () => {
    const label = query('thead th:last-child .heading-label');
    const positioned = ['relative', 'absolute', 'fixed', 'sticky'];
    let containingBlock = label.parentElement;
    while (containingBlock && !positioned.includes(getComputedStyle(containingBlock).position)) {
      containingBlock = containingBlock.parentElement;
    }

    expect(getComputedStyle(label).position).toBe('absolute');
    expect(query('.table-container').contains(containingBlock)).toBe(true);
  });

  it('should show a small gear without text in the top right corner, named "Table settings"', () => {
    expect(trigger().getAttribute('aria-label')).toBe('Table settings');
    expect(trigger().textContent!.trim()).toBe('');
    expect(trigger().hasAttribute('title')).toBe(false);
    expect(trigger().querySelector('l8c-icon')!.getAttribute('name')).toBe('settings');
    expect(getComputedStyle(trigger())).toMatchObject({ width: '28px', height: '28px' });
    expect(getComputedStyle(query('thead th:last-child .heading-row-content')).justifyContent).toBe(
      'flex-end',
    );
  });

  it.each([
    { name: 'hover', enter: (): Event => new MouseEvent('mouseenter') },
    { name: 'keyboard focus', enter: (): Event => new FocusEvent('focusin', { bubbles: true }) },
  ])('should show the name of the gear as its tooltip on $name', ({ enter }) => {
    vi.useFakeTimers();

    trigger().dispatchEvent(enter());
    vi.advanceTimersByTime(300);

    expect(tooltip()!.textContent).toBe('Table settings');
    expect(trigger().hasAttribute('aria-describedby')).toBe(false);
  });

  it('should show no tooltip over the gear while the panel is open', () => {
    openMenu();
    vi.useFakeTimers();

    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(300);

    expect(tooltip()).toBeNull();
  });

  it('should take the gear into the tab order with the focus ring of the icon-only buttons', () => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    trigger().focus();

    expect(trigger().type).toBe('button');
    expect(trigger().tabIndex).toBe(0);
    expect(getComputedStyle(trigger()).boxShadow).toBe(
      'var(--shadow-focus, 0 0 0 3px rgba(var(--primary-rgb, 42, 122, 184), 0.25))',
    );
  });

  it('should open a labelled dialog from a button that says whether it is open', () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');

    openMenu();

    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(trigger().getAttribute('aria-controls')).toBe(panel()!.id);
    expect(query(`#${panel()!.getAttribute('aria-labelledby')}`).textContent!.trim()).toBe(
      'Columns',
    );
    expect(document.activeElement).toBe(panel());
    expect(texts('.column-menu-item')).toEqual(['Day', 'Project', 'Time', 'Hours', 'Role', 'Note']);
  });

  it('should close on Escape, put the focus back on the button and keep the key from the page around the table', () => {
    openMenu();

    press('Escape');

    expect(panel()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
    expect(host.componentInstance.keysAroundTable).toEqual([]);
  });

  it.each([
    {
      name: 'a press outside it',
      leave: () => dispatch('mousedown', document.body),
    },
    {
      name: 'the focus leaving it',
      leave: () =>
        panel()!.dispatchEvent(
          new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }),
        ),
    },
  ])('should close on $name', ({ leave }) => {
    openMenu();

    leave();
    host.detectChanges();

    expect(panel()).toBeNull();
  });

  it.each<{ name: string; move: (tableResizes: { resize: () => void }) => void }>([
    {
      name: 'an area around the table scrolls',
      move: () => host.nativeElement.dispatchEvent(new Event('scroll')),
    },
    { name: 'the window changes its size', move: () => window.dispatchEvent(new Event('resize')) },
    {
      name: 'the table changes its size',
      move: (tableResizes) => tableResizes.resize(),
    },
  ])('should keep the panel below the button when $name', ({ move }) => {
    const tableResizes = observeTableResizes();
    openMenu();
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue({
      top: 200,
      bottom: 232,
      right: 400,
    } as DOMRect);

    move(tableResizes);

    expect(tableResizes.observed).toEqual([query('table')]);
    expect(panel()!.style.top).toBe('238px');
  });

  it('should stop following the button when the panel closes', () => {
    const tableResizes = observeTableResizes();
    const documentListens = vi.spyOn(document, 'addEventListener');
    const documentUnlistens = vi.spyOn(document, 'removeEventListener');
    const windowListens = vi.spyOn(window, 'addEventListener');
    const windowUnlistens = vi.spyOn(window, 'removeEventListener');
    openMenu();
    const onScroll = documentListens.mock.calls.find(([type]) => type === 'scroll')![1];
    const onResize = windowListens.mock.calls.find(([type]) => type === 'resize')![1];

    press('Escape');

    expect(documentUnlistens).toHaveBeenCalledWith('scroll', onScroll, true);
    expect(windowUnlistens).toHaveBeenCalledWith('resize', onResize);
    expect(tableResizes.disconnect).toHaveBeenCalledTimes(1);
  });

  it('should hide a column whose checkbox is unticked and show it unticked in the panel', () => {
    openMenu();

    click(item('Role').querySelector('input')!);

    expect(host.componentInstance.columnState()).toEqual({
      order: ['day', 'project', 'time', 'hours', 'role', 'note'],
      hidden: ['role'],
    });
    expect(texts('thead th')).not.toContain('Role');
    expect(all('tbody tr:first-child td').length).toBe(6);
    expect(item('Role').querySelector('input')!.checked).toBe(false);
  });

  it('should move a column one place up per click on Move up, name the button with the column and keep the focus on it', () => {
    openMenu();
    const moveUp = moveButton('hours', 'up');

    expect(moveUp.getAttribute('aria-label')).toBe('Move Hours up');
    click(moveUp);
    click(moveButton('hours', 'up'));

    expect(texts('thead th').slice(0, 4)).toEqual(['Day', 'Hours', 'Project', 'Time']);
    expect(texts('tbody tr:first-child td').slice(0, 4)).toEqual(['Mon', '4', 'Alpha', '09:00']);
    expect(document.activeElement).toBe(moveButton('hours', 'down'));
    expect(query('.column-menu-panel [role="status"]').textContent!.trim()).toBe(
      'Hours: place 2 of 6',
    );
  });

  it('should let a column dragged onto another row take its place', () => {
    openMenu();

    dispatch('dragstart', item('Time').querySelector('.column-menu-handle')!);
    dispatch('dragover', item('Project'));
    expect(item('Project').dataset['drop']).toBe('top');
    dispatch('drop', item('Project'));

    expect(texts('thead th').slice(0, 4)).toEqual(['Day', 'Time', 'Project', 'Hours']);
  });

  it.each<{ name: string; columns: TableColumn[]; groupBy?: string; label: string }>([
    { name: 'a fixed column', columns: TIMESHEET_COLUMNS, label: 'Day' },
    {
      name: 'a fixed column with a title that the app draws with a template',
      columns: withRequestColumn({ fixed: true }),
      label: 'Request',
    },
    {
      name: 'a group column with a title that the app draws with a template',
      columns: TIMESHEET_COLUMNS.map((column): TableColumn =>
        column.key === 'day' ? { ...column, cellType: 'action', fixed: false } : column,
      ),
      groupBy: 'day',
      label: 'Day',
    },
  ])(
    'should list $name with a ticked, disabled checkbox and a lock instead of a handle and move buttons',
    ({ columns, groupBy, label }) => {
      host.componentInstance.columns.set(columns);
      host.componentInstance.groupBy.set(groupBy);
      host.detectChanges();
      openMenu();
      const fixed = item(label);

      expect(fixed.querySelector('input')!.checked).toBe(true);
      expect(fixed.querySelector('input')!.disabled).toBe(true);
      expect(fixed.querySelector('.column-menu-lock')!.getAttribute('aria-label')).toBe(
        'Always shown',
      );
      expect(fixed.querySelector('.column-menu-handle')!.getAttribute('draggable')).toBeNull();
      expect(fixed.querySelector('[data-move]')).toBeNull();
      expect(moveButton('project', 'up').disabled).toBe(true);
    },
  );

  it('should list a column with a title that the app draws with a template and move and hide it like any other column', () => {
    host.componentInstance.columns.set(withRequestColumn());
    host.detectChanges();
    openMenu();

    expect(texts('.column-menu-item')).toEqual([
      'Day',
      'Project',
      'Request',
      'Time',
      'Hours',
      'Role',
      'Note',
    ]);
    click(moveButton('request', 'up'));
    expect(texts('thead th').slice(0, 3)).toEqual(['Day', 'Request', 'Project']);
    expect(texts('tbody tr:first-child td').slice(0, 3)).toEqual([
      'Mon',
      'Alpha at 09:00',
      'Alpha',
    ]);

    click(item('Request').querySelector('input')!);

    expect(host.componentInstance.columnState()).toEqual({
      order: ['day', 'request', 'project', 'time', 'hours', 'role', 'note'],
      hidden: ['request'],
    });
    expect(texts('thead th')).not.toContain('Request');
    expect(texts('tbody tr:first-child td')).not.toContain('Alpha at 09:00');
  });

  it('should keep the row actions out of the panel, shown and at the right, whatever the state says', () => {
    host.componentInstance.columns.set(withRequestColumn());
    host.componentInstance.columnState.set({
      order: ['actions', 'project', 'time', 'hours', 'role', 'note', 'request'],
      hidden: ['actions'],
    });
    host.detectChanges();

    expect(texts('thead th').slice(-2)).toEqual(['Request', '']);
    expect(query('thead tr > :last-child').matches('th.column-menu-heading')).toBe(true);
    expect(all('tbody tr').every((row) => row.lastElementChild!.querySelector('.edit'))).toBe(true);
    openMenu();
    expect(texts('.column-menu-item')).toEqual([
      'Day',
      'Project',
      'Time',
      'Hours',
      'Role',
      'Note',
      'Request',
    ]);
  });

  it('should clear the filter and the sorting of a column it hides and show the rows the filter hid', () => {
    const note: HTMLInputElement = query('.filter-input');
    note.value = 'review';
    note.dispatchEvent(new Event('input'));
    click(query('[aria-label="Sort by Note"]'));
    expect(all('tbody tr').length).toBe(2);

    host.componentInstance.columnState.set({
      order: ['day', 'project', 'time', 'hours', 'role', 'note'],
      hidden: ['note'],
    });
    host.detectChanges();
    host.componentInstance.columnState.set(null);
    host.detectChanges();

    expect(all('tbody tr').length).toBe(3);
    expect(query<HTMLInputElement>('.filter-input').value).toBe('');
    expect(query('[aria-label="Sort by Note"] l8c-icon').getAttribute('name')).toBe(
      'chevrons-up-down',
    );
  });

  it('should show the columns of the state from the app and reset them to the default with null', () => {
    host.componentInstance.columnState.set({
      order: ['note', 'project', 'day', 'time', 'role', 'hours'],
      hidden: ['time'],
    });
    host.detectChanges();
    openMenu();

    expect(texts('thead th').slice(0, 5)).toEqual(['Day', 'Note', 'Project', 'Role', 'Hours']);
    const reset = query<HTMLButtonElement>('.column-menu-footer button');
    expect(reset.textContent!.trim()).toBe('Reset columns');
    click(reset);

    expect(host.componentInstance.columnState()).toBeNull();
    expect(texts('thead th').slice(0, 6)).toEqual([
      'Day',
      'Project',
      'Time',
      'Hours',
      'Role',
      'Note',
    ]);
    expect(query<HTMLButtonElement>('.column-menu-footer button').disabled).toBe(true);
    expect(document.activeElement).toBe(panel());
  });

  it('should keep the only column shown besides the fixed ones, its checkbox off with the reason', () => {
    host.componentInstance.columnState.set({
      order: ['day', 'project', 'time', 'hours', 'role', 'note'],
      hidden: ['project', 'time', 'hours', 'role'],
    });
    host.detectChanges();
    openMenu();

    const note = item('Note');
    expect(note.querySelector('input')!.disabled).toBe(true);
    expect(note.querySelector('.column-menu-check')!.getAttribute('title')).toBe(
      'At least one column stays visible',
    );
    expect(note.querySelector('.visually-hidden')!.textContent).toContain(
      'At least one column stays visible',
    );
    expect(moveButton('note', 'up').disabled).toBe(false);
  });

  it('should write nothing to the storage of the browser', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    openMenu();

    click(item('Role').querySelector('input')!);
    click(moveButton('hours', 'up'));
    click(query('.column-menu-footer button'));

    expect(setItem).not.toHaveBeenCalled();
  });

  it('should show the texts the app passes and name the gear and the move buttons with them', () => {
    host.componentInstance.labels.set({
      button: 'Tabelleneinstellungen',
      title: 'Spalten anpassen',
      moveUp: '{column} nach oben',
      reset: 'Spalten zurücksetzen',
    });
    host.detectChanges();

    expect(trigger().getAttribute('aria-label')).toBe('Tabelleneinstellungen');
    expect(trigger().textContent!.trim()).toBe('');
    openMenu();
    expect(query('.column-menu-title').textContent!.trim()).toBe('Spalten anpassen');
    expect(moveButton('hours', 'up').getAttribute('aria-label')).toBe('Hours nach oben');
    expect(moveButton('hours', 'down').getAttribute('aria-label')).toBe('Move Hours down');
    expect(query('.column-menu-footer button').textContent!.trim()).toBe('Spalten zurücksetzen');
  });

  it.each([
    {
      name: 'which it shares with the row actions',
      columns: TIMESHEET_COLUMNS,
      heading: 'th.column-menu-heading[colspan="2"]',
    },
    {
      name: 'of its own when there are no row actions',
      columns: TIMESHEET_COLUMNS.slice(0, 6),
      heading: 'td.group-actions-heading.column-menu-heading',
    },
    {
      name: 'of its own when the last column has a title and a template',
      columns: [...TIMESHEET_COLUMNS.slice(0, 6), REQUEST_COLUMN],
      heading: 'td.group-actions-heading.column-menu-heading',
    },
  ])(
    'should put the button in the header field of the group action $name',
    ({ columns, heading }) => {
      host.componentInstance.groupBy.set('day');
      host.componentInstance.groupActions.set(true);
      host.componentInstance.columns.set(columns);
      host.detectChanges();

      expect(texts('tbody .book')).toEqual(['Book Mon: 2', 'Book Tue: 1']);
      expect(query('thead tr > :last-child').matches(heading)).toBe(true);
      expect(query('thead tr > :last-child .column-menu-button')).not.toBeNull();
      expect(all('.column-menu-button').length).toBe(1);
      expect(all('.column-menu-cell').length).toBe(0);
    },
  );

  it('should put the button in an empty last column without row actions and without a group action', () => {
    host.componentInstance.columns.set(TIMESHEET_COLUMNS.slice(0, 6));
    host.detectChanges();

    expect(query('thead tr > :last-child').matches('td.column-menu-heading')).toBe(true);
    expect(query('thead tr > :last-child .column-menu-button')).not.toBeNull();
    expect(
      all('tbody tr').every((row) => row.lastElementChild!.matches('td.column-menu-cell')),
    ).toBe(true);

    host.componentInstance.data.set([]);
    host.detectChanges();
    expect(query('.no-data-row td').getAttribute('colspan')).toBe('7');
  });

  it('should keep the group column fixed and draw the column lines between the columns shown', () => {
    host.componentInstance.groupBy.set('day');
    host.componentInstance.columnLines.set(true);
    host.componentInstance.columns.set(
      TIMESHEET_COLUMNS.map((column) => ({ ...column, fixed: false })),
    );
    host.componentInstance.columnState.set({
      order: ['project', 'day', 'time', 'hours', 'role', 'note'],
      hidden: ['project'],
    });
    host.detectChanges();
    const lined = (row: Element): boolean[] =>
      Array.from(row.children).map((cell) => cell.classList.contains('column-line'));

    expect(texts('thead th').slice(0, 2)).toEqual(['Day', 'Time']);
    expect(lined(query('thead tr'))).toEqual([false, true, true, true, true, true]);
    expect(query('tbody th[scope="rowgroup"]').classList).toContain('group-edge');
  });
});
