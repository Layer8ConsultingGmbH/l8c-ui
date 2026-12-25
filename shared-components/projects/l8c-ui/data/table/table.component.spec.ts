import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { L8cInputComponent } from '@l8c/ui/forms/input';
import { L8cNumberInputComponent } from '@l8c/ui/forms/number-input';
import { L8cSelectComponent } from '@l8c/ui/forms/select';
import { L8cTimePickerComponent } from '@l8c/ui/forms/time-picker';
import { L8cTableComponent } from './table.component';
import { L8cTableEditDirective } from './table-edit.directive';
import {
  ColumnSort,
  TableAddRowRequest,
  TableColumn,
  TableColumnMenuLabels,
  TableColumnState,
  TableEditLabels,
  TableEditMessage,
  TableEditRowRequest,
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

interface Entry {
  id: number;
  day: string;
  type: string;
  start: string;
  end: string;
  hours: number;
  note: string;
  status: string;
}

const WEEK: Entry[] = [
  {
    id: 1,
    day: 'Mon',
    type: 'Project',
    start: '09:00',
    end: '13:00',
    hours: 4,
    note: 'Review',
    status: 'Open',
  },
  {
    id: 2,
    day: 'Mon',
    type: 'Training',
    start: '14:00',
    end: '17:00',
    hours: 3,
    note: '',
    status: 'Open',
  },
  {
    id: 3,
    day: 'Tue',
    type: 'Project',
    start: '08:00',
    end: '16:00',
    hours: 8,
    note: 'Planning',
    status: 'Done',
  },
];

const EMPTY_ENTRY: Entry = {
  id: 9,
  day: '',
  type: '',
  start: '',
  end: '',
  hours: 0,
  note: '',
  status: '',
};

const WEEK_COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day', width: '96px' },
  { key: 'type', label: 'Type', width: '120px' },
  { key: 'start', label: 'Time', width: '104px' },
  { key: 'hours', label: 'Hours', width: '64px', cellType: 'number', sortable: true },
  { key: 'note', label: 'Note' },
  { key: 'status', label: 'Status', width: '104px' },
  { key: 'actions', label: '', cellType: 'action', width: '68px' },
];

const SPAN_COLUMN: TableColumn = { key: 'span', label: 'Span', cellType: 'action' };

const NOTE_TEMPLATE_COLUMN: TableColumn = { key: 'note', label: 'Note', cellType: 'action' };

const UNTITLED_ACTION_COLUMN: TableColumn = { key: 'more', label: '', cellType: 'action' };

@Component({
  imports: [
    FormsModule,
    L8cTableComponent,
    L8cTableEditDirective,
    L8cSelectComponent,
    L8cTimePickerComponent,
    L8cInputComponent,
  ],
  template: `
    <l8c-table
      [columns]="columns()"
      [data]="data()"
      [groupBy]="groupBy()"
      [canEditRow]="canEditRow()"
      [canAddRow]="canAddRow()"
      [placeholderRow]="placeholderRow()"
      [editRow]="draft()"
      [editMessage]="message()"
      [confirmColumn]="confirmColumn()"
      [rowName]="rowName"
      [editLabels]="labels()"
      [editMinWidth]="minWidth()"
      [stickyHeader]="stickyHeader()"
      [columnMenu]="columnMenu()"
      [columnState]="columnState()"
      [actionsLabel]="actionsLabel()"
      (editRowRequested)="edit($event)"
      (addRowRequested)="add($event)"
      (editDialogChange)="dialogModes.push($event)"
      (editConfirmed)="confirm($event)"
      (editDiscarded)="discard($event)"
      (rowClicked)="events.push('click ' + $event.id)"
      (sortChanged)="sort($event)"
    >
      <ng-template #cellTemplate let-row="row" let-column="column">
        @switch (column.key) {
          @case ('span') {
            {{ row.start }} to {{ row.end }}
          }
          @case ('note') {
            <em class="note">{{ row.note }}</em>
          }
          @case ('type') {
            @if (row.type) {
              {{ row.type }}
            } @else {
              <select
                class="start-type"
                [attr.aria-label]="'Type on ' + row.day"
                (change)="startOn(row.day, $any($event.target))"
              >
                <option value="">Choose type</option>
                @for (type of newTypes; track type.value) {
                  <option [value]="type.value">{{ type.label }}</option>
                }
              </select>
            }
          }
          @default {
            <button type="button" class="delete">Delete {{ row.id }}</button>
          }
        }
      </ng-template>
      <ng-template #groupActions let-value="value">
        <input class="book-hours" [attr.aria-label]="'Hours to book on ' + value" />
        <button type="button" class="book">Book {{ value }}</button>
      </ng-template>
      <ng-template l8cTableEdit="type" let-row let-isNew="isNew">
        <l8c-select
          #typeField
          [ariaLabel]="'Type on ' + row.day"
          [options]="isNew ? newTypes : types"
          [ngModel]="row.type"
          (ngModelChange)="pickType($event, isNew, typeField)"
        />
      </ng-template>
      <ng-template l8cTableEdit="start" let-row>
        <l8c-time-picker
          [value]="row.start"
          hourLabel="Start hours"
          (valueChange)="set({ start: $event })"
        />
        <l8c-time-picker
          [value]="row.end"
          hourLabel="End hours"
          (valueChange)="set({ end: $event })"
        />
      </ng-template>
      <ng-template l8cTableEdit="note" let-row>
        <l8c-input
          [ariaLabel]="'Note on ' + row.day"
          [ngModel]="row.note"
          (ngModelChange)="set({ note: $event })"
        />
      </ng-template>
    </l8c-table>
  `,
})
class RowEditingHostComponent {
  readonly columns = signal(WEEK_COLUMNS);
  readonly data = signal(WEEK);
  readonly groupBy = signal<string | undefined>('day');
  readonly canEditRow = signal<boolean | ((row: Entry) => boolean)>(true);
  readonly canAddRow = signal<boolean | ((rows: Entry[], value: unknown) => boolean)>(true);
  readonly placeholderRow = signal<((row: Entry) => boolean) | undefined>(undefined);
  readonly draft = signal<Entry | null>(null);
  readonly message = signal<TableEditMessage | null>(null);
  readonly confirmColumn = signal<string | undefined>('status');
  readonly labels = signal<Partial<TableEditLabels> | null>(null);
  readonly minWidth = signal(0);
  readonly stickyHeader = signal(false);
  readonly columnMenu = signal(false);
  readonly columnState = signal<TableColumnState | null>(null);
  readonly actionsLabel = signal<string | undefined>(undefined);
  readonly types = [
    { value: 'Project', label: 'Project' },
    { value: 'Training', label: 'Training' },
  ];
  readonly newTypes = [...this.types, { value: 'Vacation', label: 'Vacation' }];
  readonly events: string[] = [];
  readonly dialogModes: boolean[] = [];
  readonly rowName = (row: Entry): string => `booking ${row.start} on ${row.day}`;
  private readonly table = viewChild.required<L8cTableComponent<Entry>>(L8cTableComponent);
  readonly widthNeeded = computed(() => this.table().editWidthNeeded());
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private nextId = 10;

  edit({ row, dialog }: TableEditRowRequest<Entry>): void {
    this.events.push(`edit ${row.id}${dialog ? ' in a dialog' : ''}`);
    if (!dialog) {
      this.draft.set({ ...row });
    }
  }

  add({ rows, value, dialog }: TableAddRowRequest<Entry>): void {
    this.events.push(`add to ${value} with ${rows.length} rows${dialog ? ' in a dialog' : ''}`);
    if (!dialog) {
      this.draft.set({ ...EMPTY_ENTRY, day: String(value) });
    }
  }

  confirm(row: Entry): void {
    this.events.push(`confirm ${row.id}`);
    this.draft.set(null);
  }

  discard(row: Entry): void {
    this.events.push(`discard ${row.id}`);
    this.draft.set(null);
  }

  set(patch: Partial<Entry>): void {
    this.draft.update((row) => ({ ...row!, ...patch }));
  }

  pickType(type: string, isNew: boolean, field: L8cSelectComponent): void {
    const row = this.draft()!;
    if (type === 'Vacation') {
      this.table().startEditing(
        () => this.events.push(`dialog for ${row.day}`),
        () => field.writeValue(row.type),
      );
    } else if (isNew) {
      this.draft.set({ ...row, id: this.nextId++, type });
    } else {
      this.set({ type });
    }
  }

  startOn(day: string, field: HTMLSelectElement): void {
    const type = field.value;
    this.table().startEditing(
      () => {
        this.draft.set({ ...EMPTY_ENTRY, id: this.nextId++, day, type });
        afterNextRender(
          () => this.element.nativeElement.querySelector<HTMLElement>('tr.editing input')?.focus(),
          { injector: this.injector },
        );
      },
      () => (field.value = ''),
    );
  }

  requestStart(name: string): void {
    this.table().startEditing(
      () => this.events.push(`start ${name}`),
      () => this.events.push(`keep ${name}`),
    );
  }

  sort({ column, direction }: { column: string; direction: ColumnSort }): void {
    const key = column as keyof Entry;
    const sorted = [...WEEK].sort((a, b) => Number(a[key]) - Number(b[key]));
    this.data.set(direction === 'none' ? WEEK : direction === 'asc' ? sorted : sorted.reverse());
  }
}

const FIELD_COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day' },
  { key: 'type', label: 'Type', cellType: 'action' },
  { key: 'time', label: 'Time', cellType: 'action' },
  { key: 'hours', label: 'Hours', cellType: 'action' },
  { key: 'note', label: 'Note', cellType: 'action' },
  { key: 'actions', label: '', cellType: 'action' },
];

@Component({
  imports: [
    L8cTableComponent,
    L8cSelectComponent,
    L8cTimePickerComponent,
    L8cNumberInputComponent,
    L8cInputComponent,
  ],
  template: `
    <l8c-table
      [columns]="columns"
      [data]="days"
      groupBy="day"
      [compact]="compact()"
      [canEditRow]="canEditRow()"
      [editRow]="editRow()"
    >
      <ng-template #cellTemplate let-row="row" let-column="column">
        @switch (column.key) {
          @case ('type') {
            <l8c-select
              [ariaLabel]="'Type on ' + row.day"
              placeholder="Choose type"
              [options]="types"
            />
          }
          @case ('time') {
            <l8c-time-picker hourLabel="Start hours" />
            <l8c-time-picker hourLabel="End hours" />
          }
          @case ('hours') {
            <l8c-number-input [ariaLabel]="'Hours on ' + row.day" />
          }
          @case ('note') {
            <span class="note"><l8c-input [ariaLabel]="'Note on ' + row.day" /></span>
          }
        }
      </ng-template>
      <ng-template #groupActions let-value="value">
        <l8c-select [ariaLabel]="'Book on ' + value" [options]="types" />
      </ng-template>
    </l8c-table>
  `,
})
class FieldCellsHostComponent {
  readonly columns = FIELD_COLUMNS;
  readonly days = [
    { id: 1, day: 'Mon' },
    { id: 2, day: 'Tue' },
  ];
  readonly compact = signal(false);
  readonly canEditRow = signal(false);
  readonly editRow = signal<{ id: number; day: string } | null>(null);
  readonly types = [{ value: 'Project', label: 'Project' }];
}

@Component({
  imports: [L8cTableComponent],
  styles: ['.scroll-area { overflow: auto; padding-right: 24px; }'],
  template: `
    <div class="scroll-area">
      <l8c-table
        [columns]="columns()"
        [data]="data()"
        [groupBy]="groupBy()"
        [columnMenu]="columnMenu()"
        [canEditRow]="canEditRow()"
        [stickyHeader]="stickyHeader()"
      >
        <ng-template #cellTemplate>
          <button type="button" class="delete">Delete</button>
        </ng-template>
        @if (groupActions()) {
          <ng-template #groupActions let-value="value">
            <button type="button" class="book">Book {{ value }}</button>
          </ng-template>
        }
      </l8c-table>
    </div>
  `,
})
class ActionsEdgeHostComponent {
  readonly columns = signal(BOOKING_COLUMNS);
  readonly data = signal(BOOKINGS);
  readonly groupBy = signal<string | undefined>(undefined);
  readonly groupActions = signal(false);
  readonly columnMenu = signal(false);
  readonly canEditRow = signal(false);
  readonly stickyHeader = signal(false);
}

const BLOCK_COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day', width: '96px' },
  { key: 'type', label: 'Type', width: '120px' },
  { key: 'status', label: 'Status', filterable: true },
  { key: 'actions', label: '', cellType: 'action' },
];

const isOpen = (row: Entry): boolean => row.status === 'Open';

@Component({
  imports: [L8cTableComponent],
  template: `
    <l8c-table
      [columns]="columns()"
      [data]="data()"
      [groupBy]="groupBy()"
      [canEditRow]="canEditRow()"
      [canAddRow]="canAddRow()"
      [columnLines]="columnLines()"
      columnMenu
      [editRow]="draft()"
      (addRowRequested)="add($event)"
      (editDiscarded)="draft.set(null)"
      (filterChanged)="statusFilter.set($event.value)"
    >
      <ng-template #cellTemplate let-row="row">
        <button type="button" class="delete">Delete {{ row.id }}</button>
      </ng-template>
    </l8c-table>
  `,
})
class ActionBlockHostComponent {
  readonly columns = signal(BLOCK_COLUMNS);
  readonly rows = signal(WEEK);
  readonly statusFilter = signal('');
  readonly data = computed(() =>
    this.rows().filter((row) => row.status.includes(this.statusFilter())),
  );
  readonly groupBy = signal<string | undefined>('day');
  readonly canEditRow = signal<boolean | ((row: Entry) => boolean)>(isOpen);
  readonly canAddRow = signal(true);
  readonly columnLines = signal(true);
  readonly draft = signal<Entry | null>(null);
  private readonly table = viewChild.required<L8cTableComponent<Entry>>(L8cTableComponent);
  readonly widthNeeded = computed(() => this.table().editWidthNeeded());

  add({ value }: TableAddRowRequest<Entry>): void {
    this.draft.set({ ...EMPTY_ENTRY, day: String(value), status: 'Open' });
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

  it('should keep the text of every badge in a label of its own, which the stylesheet centres', () => {
    render({
      columns: [
        { key: 'name', label: 'Name', badge: () => ({ label: 'Hidden', icon: 'eye-off' }) },
        { key: 'role', label: 'Role', valueTone: () => 'primary' },
        { key: 'status', label: 'Status', cellType: 'status' },
      ],
      data: [{ name: 'Alex', role: 'Editor', status: 'Draft' }],
    });

    const labels = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('.badge > .badge-label'),
    );
    expect(labels.map((label) => label.textContent)).toEqual(['Hidden', 'Editor', 'Draft']);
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

  it('should render as before without canEditRow, and without groupBy for canAddRow, whatever editRow says', () => {
    render({ columns: WEEK_COLUMNS, data: WEEK, canAddRow: true, editRow: WEEK[0] });
    const table: HTMLElement = fixture.nativeElement.querySelector('table');

    expect(table.className).toBe('hoverable bordered');
    expect(table.style.minWidth).toBe('');
    expect(fixture.nativeElement.querySelectorAll('colgroup, .edit-slot, tr.editing').length).toBe(
      0,
    );
    expect(fixture.nativeElement.querySelector('l8c-confirm-dialog, [role="status"]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('thead tr > *').length).toBe(7);
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(3);
    expect(fixture.nativeElement.querySelectorAll('.delete, tbody l8c-button').length).toBe(0);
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

    it('reads an unknown stickyHeader value as off and warns', () => {
      render({ columns: [], stickyHeader: 'maybe' });

      expect(component.stickyHeader()).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads an invalid stickyTop as 0 and warns', () => {
      render({ columns: [], stickyTop: 'high' });

      expect(component.stickyTop()).toBe(0);
      expect(warn).toHaveBeenCalledTimes(1);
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

    it('gives the header field of the actions no name for an actionsLabel that is no text and warns', () => {
      render({ columns: TIMESHEET_COLUMNS, columnMenu: true, actionsLabel: { text: 'Actions' } });

      expect(component.actionsLabel()).toBeUndefined();
      expect(fixture.nativeElement.querySelector('thead th[aria-label]')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads unknown canEditRow and canAddRow values as off and warns', () => {
      render({
        columns: WEEK_COLUMNS,
        data: WEEK,
        groupBy: 'day',
        canEditRow: 'maybe',
        canAddRow: 'maybe',
      });

      expect(component.canEditRow()).toBe(false);
      expect(component.canAddRow()).toBe(false);
      expect(fixture.nativeElement.querySelector('.edit-slot')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('edits no row for an editRow that is no object and warns', () => {
      render({ columns: WEEK_COLUMNS, data: WEEK, canEditRow: true, editRow: 1 });

      expect(component.editRow()).toBeNull();
      expect(fixture.nativeElement.querySelector('tr.editing')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      { name: 'a text', editMessage: 'End is before start' },
      { name: 'an unknown tone', editMessage: { tone: 'info', text: 'End is before start' } },
      { name: 'a message without text', editMessage: { tone: 'error' } },
      {
        name: 'an evenIfEmpty that is no boolean',
        editMessage: { tone: 'error', text: 'End is before start', evenIfEmpty: 'yes' },
      },
    ])('shows no message for $name as editMessage and warns', ({ editMessage }) => {
      render({
        columns: WEEK_COLUMNS,
        data: WEEK,
        canEditRow: true,
        editRow: WEEK[0],
        editMessage,
      });

      expect(component.editMessage()).toBeNull();
      expect(fixture.nativeElement.querySelector('.edit-message-row')).toBeNull();
      expect(fixture.nativeElement.querySelector('.edit-confirm button').disabled).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('keeps the English texts for editLabels that are no object and warns', () => {
      render({ columns: WEEK_COLUMNS, data: WEEK, canEditRow: true, editLabels: 'Bearbeiten' });

      expect(fixture.nativeElement.querySelector('[data-edit="1"]').title).toBe('Edit Mon');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('names a row by its first column shown when rowName is not a function and warns', () => {
      render({ columns: WEEK_COLUMNS, data: WEEK, canEditRow: true, rowName: 'day' });

      expect(component.rowName()).toBeUndefined();
      expect(fixture.nativeElement.querySelector('[data-edit="3"]').title).toBe('Edit Tue');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('adds a new row after the rows of its group for a placeholderRow that is not a function and warns', () => {
      const placeholder = { ...EMPTY_ENTRY, id: 4, day: 'Tue' };
      render({
        columns: WEEK_COLUMNS,
        data: [...WEEK, placeholder],
        groupBy: 'day',
        canAddRow: true,
        editRow: { ...EMPTY_ENTRY, day: 'Tue' },
        placeholderRow: 'type',
      });
      const rows = fixture.nativeElement.querySelectorAll('tbody:last-of-type tr');

      expect(component.placeholderRow()).toBeUndefined();
      expect(rows.length).toBe(3);
      expect(rows[2].classList).toContain('editing');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('puts Confirm into the last column for a confirmColumn that is not a string and warns', () => {
      render({
        columns: WEEK_COLUMNS,
        data: WEEK,
        canEditRow: true,
        editRow: WEEK[0],
        confirmColumn: ['note'],
      });
      const cells = fixture.nativeElement.querySelectorAll('tr.editing > td');

      expect(cells[5].querySelector('.edit-confirm')).not.toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      { name: 'a text', editMinWidth: 'wide' },
      { name: 'a negative number', editMinWidth: -40 },
    ])('reads $name as editMinWidth as 0 and warns', ({ editMinWidth }) => {
      render({ columns: WEEK_COLUMNS, canEditRow: true, editMinWidth });

      expect(component.editMinWidth()).toBe(0);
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

  it('should dash the line between the rows of a group but not the line below its last row', () => {
    const linesBelow = (row: Element): string[] =>
      Array.from(row.querySelectorAll('.body-cell:not(.spans-group)')).map(
        (cell) => getComputedStyle(cell).borderBottomStyle,
      );
    const mondayRows = all('tbody')[0].querySelectorAll('tr');

    expect(linesBelow(mondayRows[0])).toEqual(['dashed', 'dashed', 'dashed']);
    expect(linesBelow(mondayRows[1])).not.toContain('dashed');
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

describe('L8cTableComponent fields in cells', () => {
  let host: ComponentFixture<FieldCellsHostComponent>;

  const sizes = (selector: string): boolean[] =>
    Array.from<HTMLElement>(host.nativeElement.querySelectorAll(selector)).map((field) =>
      field.classList.contains('compact'),
    );
  const fieldSizes = (row: string): Record<string, boolean[]> => ({
    select: sizes(`${row} td[data-cell-type] l8c-select`),
    timePicker: sizes(`${row} td[data-cell-type] l8c-time-picker`),
    numberInput: sizes(`${row} td[data-cell-type] l8c-number-input`),
    input: sizes(`${row} td[data-cell-type] l8c-input`),
  });
  const update = (change: (app: FieldCellsHostComponent) => void): void => {
    change(host.componentInstance);
    host.detectChanges();
  };

  beforeEach(() => {
    host = TestBed.createComponent(FieldCellsHostComponent);
    host.detectChanges();
  });

  it('should make the fields in the cell templates and the group actions compact while the table is compact', () => {
    const allOf = (compact: boolean): Record<string, boolean[]> => ({
      select: [compact, compact],
      timePicker: [compact, compact, compact, compact],
      numberInput: [compact, compact],
      input: [compact, compact],
    });

    expect(fieldSizes('tbody')).toEqual(allOf(false));
    expect(sizes('td.group-actions-cell l8c-select')).toEqual([false, false]);

    update((app) => app.compact.set(true));

    expect(fieldSizes('tbody')).toEqual(allOf(true));
    expect(sizes('td.group-actions-cell l8c-select')).toEqual([true, true]);
  });

  it('should make the fields in the cell templates of the row in editing compact in a table without compact', () => {
    update((app) => {
      app.canEditRow.set(true);
      app.editRow.set({ id: 1, day: 'Mon' });
    });

    expect(fieldSizes('tr.editing')).toEqual({
      select: [true],
      timePicker: [true, true],
      numberInput: [true],
      input: [],
    });
    expect(fieldSizes('tr:not(.editing)')).toEqual({
      select: [false],
      timePicker: [false, false],
      numberInput: [false],
      input: [false],
    });
  });

  it('should give a cell of a compact table that holds only fields the padding of the row in editing', () => {
    const paddedColumns = (): string[] => {
      const cells = Array.from<HTMLElement>(
        host.nativeElement.querySelectorAll('tr[data-index="0"] > [data-cell-type]'),
      );
      return FIELD_COLUMNS.filter(
        (_column, index) => getComputedStyle(cells[index]).padding === '4px 2px',
      ).map((column) => column.key);
    };

    expect(paddedColumns()).toEqual([]);

    update((app) => app.compact.set(true));

    expect(paddedColumns()).toEqual(['type', 'time', 'hours']);
  });
});

describe('L8cTableComponent row editing', () => {
  let host: ComponentFixture<RowEditingHostComponent>;
  let app: RowEditingHostComponent;
  const observers = new Set<() => void>();
  const resized = (): void => observers.forEach((callback) => callback());
  const dialog = HTMLDialogElement.prototype as Partial<HTMLDialogElement>;

  const query = <E extends Element = HTMLElement>(selector: string): E =>
    host.nativeElement.querySelector(selector);
  const all = (selector: string): HTMLElement[] =>
    Array.from(host.nativeElement.querySelectorAll(selector));
  const editButton = (id: number): HTMLButtonElement => query(`[data-edit="${id}"] button`);
  const addButton = (day: string): HTMLButtonElement => query(`[data-add="${day}"] button`);
  const editing = (selector = ''): HTMLElement => query(`tr.editing ${selector}`.trim());
  const typeField = (): HTMLButtonElement => query('tr.editing [role="combobox"]');
  const chooseType = async (label: string): Promise<void> => {
    typeField().click();
    host.detectChanges();
    all('tr.editing [role="option"]')
      .find((option) => option.textContent!.trim() === label)!
      .click();
    await settle();
  };
  const confirmButton = (): HTMLButtonElement => query('.edit-confirm button');
  const liveRegion = (): HTMLElement => query('.table-container > [role="status"]');
  const question = (): HTMLDialogElement => query('l8c-confirm-dialog dialog');
  const settle = async (): Promise<void> => {
    host.detectChanges();
    await host.whenStable();
    host.detectChanges();
  };
  const click = async (element: HTMLElement): Promise<void> => {
    element.click();
    await settle();
  };
  const answerQuestion = (text: string): Promise<void> =>
    click(
      all('l8c-confirm-dialog .dialog-actions button').find(
        (button) => button.textContent!.trim() === text,
      )!,
    );
  const press = (target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    host.detectChanges();
    return event;
  };
  const update = async (change: () => void): Promise<void> => {
    change();
    await settle();
  };
  const setWidths = (selector: string, clientWidth: number, scrollWidth: number): void => {
    Object.defineProperty(query(selector), 'clientWidth', {
      configurable: true,
      value: clientWidth,
    });
    Object.defineProperty(query(selector), 'scrollWidth', {
      configurable: true,
      value: scrollWidth,
    });
  };
  const resize = (tableWidth: number, containerWidth: number): void => {
    setWidths('.table-container', containerWidth, Math.max(tableWidth, containerWidth));
    resized();
    host.detectChanges();
  };

  const start = async (setup: (app: RowEditingHostComponent) => void = () => {}): Promise<void> => {
    host = TestBed.createComponent(RowEditingHostComponent);
    app = host.componentInstance;
    setup(app);
    document.body.appendChild(host.nativeElement);
    await settle();
  };
  const restart = async (setup: (app: RowEditingHostComponent) => void): Promise<void> => {
    host.destroy();
    host.nativeElement.remove();
    await start(setup);
  };

  beforeEach(async () => {
    // jsdom has neither ResizeObserver nor modal dialogs
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly callback: () => void) {}
        observe(): void {
          observers.add(this.callback);
        }
        disconnect(): void {
          observers.delete(this.callback);
        }
      },
    );
    dialog.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    dialog.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    await start();
  });

  afterEach(() => {
    host.nativeElement.remove();
    observers.clear();
    delete dialog.showModal;
    delete dialog.close;
    vi.unstubAllGlobals();
  });

  it('should put Edit before the row actions and the plus after the group action, each with a title', () => {
    expect(
      all('tr[data-index="0"] .row-actions button').map(
        (button) => button.getAttribute('aria-label') ?? button.textContent!.trim(),
      ),
    ).toEqual(['Edit booking 09:00 on Mon', 'Delete 1']);
    expect(editButton(1).getAttribute('aria-label')).toBe('Edit booking 09:00 on Mon');
    expect(query('[data-edit="1"]').title).toBe('Edit booking 09:00 on Mon');
    expect(all('.group-actions').map((cell) => cell.textContent!.trim())).toEqual([
      'Book Mon',
      'Book Tue',
    ]);
    expect(addButton('Mon').getAttribute('aria-label')).toBe('Add a row to Mon');
    expect(query('[data-add="Tue"]').title).toBe('Add a row to Tue');
    expect(query('.group-actions .edit-slot').previousElementSibling!.textContent!.trim()).toBe(
      'Book Mon',
    );
  });

  it('should show the fields of the row with the values so far, its other values, the X and Confirm in place', async () => {
    await click(editButton(1));

    expect(app.events).toEqual(['edit 1']);
    expect(editing().getAttribute('data-index')).toBe('0');
    const [type, time, hours, note, status, actions] = all('tr.editing > td');
    expect(editing('th').textContent!.trim()).toBe('Mon');
    expect(type.querySelector('[role="combobox"]')!.textContent!.trim()).toBe('Project');
    expect(
      Array.from(time.querySelectorAll<HTMLInputElement>('.edit-stack input.segment')).map(
        (segment) => segment.value,
      ),
    ).toEqual(['09', '00', '13', '00']);
    expect(hours.textContent!.trim()).toBe('4');
    expect(note.querySelector('input')!.value).toBe('Review');
    expect(status.textContent!.trim()).toBe('Confirm');
    expect(confirmButton().getAttribute('aria-label')).toBe('Confirm booking 09:00 on Mon');
    expect(confirmButton().disabled).toBe(false);
    expect(actions.textContent!.trim()).toBe('');
    expect(actions.querySelector('l8c-button')!.getAttribute('title')).toBe(
      'Discard changes to booking 09:00 on Mon',
    );
    expect(query('[data-edit="1"]')).toBeNull();
    expect(query('[data-edit="2"]')).not.toBeNull();
    expect(query('[data-add="Mon"]')).toBeNull();
    expect(query('[data-add="Tue"]')).not.toBeNull();
    expect(query('.book').textContent!.trim()).toBe('Book Mon');
  });

  it('should make the fields of the row compact and leave fields elsewhere as they are', async () => {
    await click(editButton(1));

    expect(
      all('tr.editing l8c-select, tr.editing l8c-time-picker, tr.editing l8c-input').map((field) =>
        field.classList.contains('compact'),
      ),
    ).toEqual([true, true, true, true]);
  });

  it('should pass the typed values on to the app, which keeps them in editRow', async () => {
    await click(editButton(1));
    const note = editing('l8c-input input') as HTMLInputElement;

    note.value = 'Review and plan';
    note.dispatchEvent(new Event('input'));
    await settle();

    expect(app.draft()!.note).toBe('Review and plan');
    expect((editing('l8c-input input') as HTMLInputElement).value).toBe('Review and plan');
    expect(WEEK[0].note).toBe('Review');
  });

  it.each([
    {
      name: 'Enter in a field confirms',
      key: 'Enter',
      field: '[role="combobox"]',
      event: 'confirm 1',
    },
    {
      name: 'Enter in a time field confirms',
      key: 'Enter',
      field: 'l8c-time-picker input',
      event: 'confirm 1',
    },
    {
      name: 'Escape in a field discards',
      key: 'Escape',
      field: 'l8c-input input',
      event: 'discard 1',
    },
    {
      name: 'Escape on a button discards',
      key: 'Escape',
      field: '.clock-button',
      event: 'discard 1',
    },
  ])('$name and puts the focus back on Edit', async ({ key, field, event }) => {
    await click(editButton(1));
    expect(document.activeElement).toBe(typeField());

    const pressed = press(editing(field), key);

    expect(pressed.defaultPrevented).toBe(true);
    expect(app.events).toEqual(['edit 1', event]);
    expect(editing()).toBeNull();
    expect(document.activeElement).toBe(editButton(1));
  });

  it.each([
    { name: 'Shift+Enter in a field', field: 'l8c-input input', init: { shiftKey: true } },
    { name: 'Ctrl+Enter in a field', field: '[role="combobox"]', init: { ctrlKey: true } },
    { name: 'Enter on a button', field: '.clock-button', init: {} },
  ])('should do nothing on $name', async ({ field, init }) => {
    await click(editButton(1));

    press(editing(field), 'Enter', init);

    expect(app.events).toEqual(['edit 1']);
    expect(editing()).not.toBeNull();
  });

  it('should leave a key to a field that handles it itself', async () => {
    await click(editButton(1));
    const note = editing('l8c-input input');
    note.addEventListener('keydown', (event) => event.preventDefault(), { once: true });

    press(note, 'Enter');

    expect(app.events).toEqual(['edit 1']);
  });

  it('should leave Enter and Escape in the open list of l8c-select to the list and confirm with Enter on its closed field', async () => {
    await click(editButton(1));

    expect(press(typeField(), 'ArrowDown').defaultPrevented).toBe(true);
    press(typeField(), 'ArrowDown');
    const choosing = press(typeField(), 'Enter');
    await settle();

    expect(choosing.defaultPrevented).toBe(true);
    expect(app.events).toEqual(['edit 1']);
    expect(app.draft()!.type).toBe('Training');
    expect(editing('[role="listbox"]')).toBeNull();

    press(typeField(), ' ');
    expect(editing('[role="listbox"]')).not.toBeNull();
    const closing = press(typeField(), 'Escape');

    expect(closing.defaultPrevented).toBe(true);
    expect(editing('[role="listbox"]')).toBeNull();
    expect(app.events).toEqual(['edit 1']);
    expect(document.activeElement).toBe(typeField());

    const confirming = press(typeField(), 'Enter');

    expect(confirming.defaultPrevented).toBe(true);
    expect(app.events).toEqual(['edit 1', 'confirm 1']);
  });

  it.each([
    { name: 'Escape on its button', key: 'Escape', control: '.book' },
    { name: 'Escape in its field', key: 'Escape', control: '.book-hours' },
    { name: 'Enter in its field', key: 'Enter', control: '.book-hours' },
  ])(
    'should leave $name to the group action in the row in editing that comes first in its group',
    async ({ key, control }) => {
      await click(editButton(1));

      const pressed = press(editing(control), key);

      expect(pressed.defaultPrevented).toBe(false);
      expect(app.events).toEqual(['edit 1']);
      expect(editing()).not.toBeNull();
    },
  );

  it('should close only the open time list on Escape in it', async () => {
    await click(editButton(1));
    await click(editing('.clock-button'));
    expect(query('.time-list')).not.toBeNull();

    press(query('.time-option'), 'Escape');

    expect(query('.time-list')).toBeNull();
    expect(app.events).toEqual(['edit 1']);
    expect(editing()).not.toBeNull();
  });

  it('should confirm with the button of the row', async () => {
    await click(editButton(1));

    await click(confirmButton());

    expect(app.events).toEqual(['edit 1', 'confirm 1']);
    expect(editing()).toBeNull();
  });

  it('should discard with the X and emit no row click', async () => {
    await click(editButton(2));
    await click(editing('td'));

    await click(editing('.edit-slot button'));

    expect(app.events).toEqual(['edit 2', 'discard 2']);
    expect(document.activeElement).toBe(editButton(2));
    await click(query('tr[data-index="2"] td'));
    expect(app.events).toEqual(['edit 2', 'discard 2', 'click 3']);
  });

  it.each([
    { tone: 'error' as const, prefix: 'Error', canConfirm: false },
    { tone: 'warning' as const, prefix: 'Warning', canConfirm: true },
  ])(
    'should show the $tone under the row across the columns, announce it and set Confirm',
    async ({ tone, prefix, canConfirm }) => {
      await click(editButton(1));

      await update(() => app.message.set({ tone, text: 'End is before start' }));

      const line = query('tr.editing + tr.edit-message-row');
      expect(line).not.toBeNull();
      expect(Array.from(line.children).map((cell) => cell.getAttribute('colspan'))).toEqual(['6']);
      expect(query('.edit-message').getAttribute('data-tone')).toBe(tone);
      expect(query('.edit-message').textContent!.trim()).toBe(`${prefix}: End is before start`);
      expect(liveRegion().getAttribute('aria-live')).toBe('polite');
      expect(liveRegion().textContent!.trim()).toBe(`${prefix}: End is before start`);
      expect(query('tbody th').getAttribute('rowspan')).toBe('3');
      expect(query('.group-actions-cell').getAttribute('rowspan')).toBe('3');
      expect(confirmButton().disabled).toBe(!canConfirm);

      press(typeField(), 'Enter');

      expect(app.events).toEqual(canConfirm ? ['edit 1', 'confirm 1'] : ['edit 1']);
    },
  );

  it('should keep the X of the row in editing and the group action at the right edge, and the message line across the row', async () => {
    const sticks = (row: Element): boolean[] =>
      Array.from(row.children).map((cell) => cell.classList.contains('sticky-actions'));
    await click(editButton(1));

    await update(() => app.message.set({ tone: 'error', text: 'End is before start' }));

    expect(sticks(editing())).toEqual([false, false, false, false, false, false, true, true]);
    expect(editing('.sticky-actions.joins-group-actions .edit-slot l8c-button').title).toBe(
      'Discard changes to booking 09:00 on Mon',
    );
    expect(sticks(query('tr.edit-message-row'))).toEqual([false]);
  });

  it('should keep the live region inside the box that scrolls the table, so it cannot make the page taller', () => {
    const positioned = ['relative', 'absolute', 'fixed', 'sticky'];
    let containingBlock = liveRegion().parentElement;
    while (containingBlock && !positioned.includes(getComputedStyle(containingBlock).position)) {
      containingBlock = containingBlock.parentElement;
    }

    expect(getComputedStyle(liveRegion()).position).toBe('absolute');
    expect(containingBlock).toBe(query('.table-container'));
  });

  it('should add a new row at the end of its group, which the group cell and the group action span', async () => {
    await click(addButton('Mon'));

    expect(app.events).toEqual(['add to Mon with 2 rows']);
    const rows = all('tbody:first-of-type tr');
    expect(rows.length).toBe(3);
    expect(rows[2].classList).toContain('editing');
    expect(rows[2].hasAttribute('data-index')).toBe(false);
    expect(query('tbody th').getAttribute('rowspan')).toBe('3');
    expect(query('.group-actions-cell').getAttribute('rowspan')).toBe('3');
    expect(typeField().getAttribute('aria-label')).toBe('Type on Mon');
    expect(query('[data-add="Mon"]')).toBeNull();
    expect(all('.group-actions .edit-slot').length).toBe(2);
    expect(editing('.edit-slot l8c-button').title).toBe('Discard changes to new row in Mon');
    expect(document.activeElement).toBe(typeField());

    await click(typeField());

    expect(all('tr.editing [role="option"]').length).toBe(3);
  });

  it('should show no message and keep Confirm off while the new row equals its start values, also once a value is changed back', async () => {
    await update(() => app.message.set({ tone: 'warning', text: 'No type yet' }));
    await click(addButton('Mon'));

    expect(query('.edit-message-row')).toBeNull();
    expect(liveRegion().textContent!.trim()).toBe('');
    expect(confirmButton().disabled).toBe(true);

    await update(() => app.set({ note: 'Lunch' }));

    expect(query('.edit-message-row')).not.toBeNull();
    expect(confirmButton().disabled).toBe(false);

    await update(() => app.set({ note: '' }));

    expect(query('.edit-message-row')).toBeNull();
    expect(confirmButton().disabled).toBe(true);

    await click(editButton(3));

    expect(question().hasAttribute('open')).toBe(false);
    expect(app.events).toEqual(['add to Mon with 2 rows', 'discard 9', 'edit 3']);
  });

  it('should show a message with evenIfEmpty in a new row that equals its start values, keep Confirm off and start another row without the question', async () => {
    await update(() =>
      app.message.set({ tone: 'warning', text: 'No project on Mon', evenIfEmpty: true }),
    );
    await click(addButton('Mon'));

    expect(query('tr.editing + tr.edit-message-row')).not.toBeNull();
    expect(query('.edit-message').textContent!.trim()).toBe('Warning: No project on Mon');
    expect(liveRegion().textContent!.trim()).toBe('Warning: No project on Mon');
    expect(confirmButton().disabled).toBe(true);

    press(typeField(), 'Enter');
    await click(editButton(3));

    expect(question().hasAttribute('open')).toBe(false);
    expect(app.events).toEqual(['add to Mon with 2 rows', 'discard 9', 'edit 3']);
  });

  it.each([
    { name: 'in its group', sortByHours: false },
    { name: 'in a group of its own while sorting dissolves the groups', sortByHours: true },
  ])(
    'should keep the fields and the focus of a new row $name when the app starts it again with the Type chosen in it',
    async ({ sortByHours }) => {
      if (sortByHours) {
        await click(query('[aria-label="Sort by Hours"]'));
      }
      await update(() => app.message.set({ tone: 'warning', text: 'No time yet' }));
      await click(addButton('Mon'));
      const type = typeField();

      await chooseType('Training');

      expect(app.draft()).toEqual({ ...EMPTY_ENTRY, id: 10, day: 'Mon', type: 'Training' });
      expect(typeField()).toBe(type);
      expect(document.activeElement).toBe(type);
      expect(query('.edit-message-row')).toBeNull();
      expect(confirmButton().disabled).toBe(true);
    },
  );

  describe('a new row the app starts from a field of a day without bookings', () => {
    const startField = (): HTMLSelectElement =>
      query<HTMLSelectElement>('tr[data-index="3"] .start-type');
    const chooseTraining = async (): Promise<void> => {
      startField().focus();
      startField().value = 'Training';
      startField().dispatchEvent(new Event('change'));
      await settle();
    };

    beforeEach(async () => {
      await update(() => {
        app.columns.set(
          WEEK_COLUMNS.map((column) =>
            column.key === 'type' ? { ...column, cellType: 'action' as const } : column,
          ),
        );
        app.data.set([...WEEK, { ...EMPTY_ENTRY, id: 4, day: 'Wed' }]);
        app.message.set({ tone: 'warning', text: 'No time yet' });
      });
    });

    it.each([
      { name: 'Tab', key: 'Tab', inRowInEditing: null },
      { name: 'Enter', key: 'Enter', inRowInEditing: 'confirm 2' },
      { name: 'ArrowDown', key: 'ArrowDown', inRowInEditing: null },
      { name: 'Space', key: ' ', inRowInEditing: null },
      { name: 'Escape', key: 'Escape', inRowInEditing: 'discard 2' },
    ])(
      'should leave $name to the controls of the other rows, and to the row in editing unless it confirms or discards',
      async ({ key, inRowInEditing }) => {
        const pressInOtherRows = (): boolean[] =>
          [
            startField(),
            editButton(1),
            query('tr[data-index="0"] .book'),
            addButton('Tue'),
            query('tr[data-index="2"] .delete'),
          ].map((control) => press(control, key).defaultPrevented);

        expect(pressInOtherRows()).toEqual([false, false, false, false, false]);
        await click(editButton(2));
        expect(pressInOtherRows()).toEqual([false, false, false, false, false]);
        expect(app.events).toEqual(['edit 2']);

        const inRowInEditingEvent = press(editing('l8c-input input'), key);

        expect(inRowInEditingEvent.defaultPrevented).toBe(inRowInEditing !== null);
        expect(app.events).toEqual(inRowInEditing ? ['edit 2', inRowInEditing] : ['edit 2']);
      },
    );

    it('should take the row, its Type a start value, and leave the focus to the app', async () => {
      await chooseTraining();

      const rows = all('tbody:last-of-type tr');
      expect(rows.length).toBe(2);
      expect(rows[1]).toBe(editing());
      expect(typeField().textContent!.trim()).toBe('Training');
      expect(document.activeElement).toBe(editing('l8c-time-picker input'));
      expect(query('.edit-message-row')).toBeNull();
      expect(confirmButton().disabled).toBe(true);
      expect(app.events).toEqual([]);
    });

    it('should discard the row in editing without changes and start the new row at once', async () => {
      await click(editButton(1));

      await chooseTraining();

      expect(question().hasAttribute('open')).toBe(false);
      expect(app.events).toEqual(['edit 1', 'discard 1']);
      expect(app.draft()).toEqual({ ...EMPTY_ENTRY, id: 10, day: 'Wed', type: 'Training' });
    });

    it.each([
      {
        answer: 'Keep editing',
        events: ['edit 1'],
        draft: { ...WEEK[0], note: 'Changed' },
        startValue: '',
        focus: () => typeField(),
      },
      {
        answer: 'Discard changes',
        events: ['edit 1', 'discard 1'],
        draft: { ...EMPTY_ENTRY, id: 10, day: 'Wed', type: 'Training' },
        startValue: 'Training',
        focus: () => editing('l8c-time-picker input'),
      },
    ])(
      'should ask before it replaces a row in editing with changes: $answer',
      async ({ answer, events, draft, startValue, focus }) => {
        await click(editButton(1));
        await update(() => app.set({ note: 'Changed' }));

        await chooseTraining();

        expect(question().hasAttribute('open')).toBe(true);
        expect(app.events).toEqual(['edit 1']);
        expect(app.draft()!.id).toBe(1);

        await answerQuestion(answer);

        expect(question().hasAttribute('open')).toBe(false);
        expect(app.events).toEqual(events);
        expect(app.draft()).toEqual(draft);
        expect(startField().value).toBe(startValue);
        expect(document.activeElement).toBe(focus());
      },
    );
  });

  describe('a new row in the place of a placeholder row', () => {
    const PLACEHOLDER: Entry = { ...EMPTY_ENTRY, id: 4, day: 'Wed' };
    const startField = (): HTMLSelectElement | null =>
      query<HTMLSelectElement>('tr[data-index="3"] .start-type');
    const lastGroupRows = (): HTMLElement[] => all('tbody:last-of-type tr');
    const chooseTraining = async (): Promise<void> => {
      startField()!.focus();
      startField()!.value = 'Training';
      startField()!.dispatchEvent(new Event('change'));
      await settle();
    };
    beforeEach(async () => {
      await update(() => {
        app.columns.set(
          WEEK_COLUMNS.map((column) =>
            column.key === 'type' ? { ...column, cellType: 'action' as const } : column,
          ),
        );
        app.data.set([...WEEK, PLACEHOLDER]);
        app.canAddRow.set((_rows, value) => value !== 'Wed');
        app.placeholderRow.set((row) => !row.type);
        app.message.set({ tone: 'warning', text: 'No time yet' });
      });
    });

    it('should show the placeholder row while no new row of its group is in editing', async () => {
      expect(lastGroupRows().length).toBe(1);
      expect(startField()).not.toBeNull();

      await click(editButton(3));

      expect(startField()).not.toBeNull();
    });

    it('should show the new row alone in the place of the placeholder row, with the rules of a new row', async () => {
      const group = query('tbody:last-of-type');

      await chooseTraining();

      expect(query('tbody:last-of-type')).toBe(group);
      expect(lastGroupRows()).toEqual([editing()]);
      expect(editing().hasAttribute('data-index')).toBe(false);
      expect(editing('th').textContent!.trim()).toBe('Wed');
      expect(editing('th').hasAttribute('rowspan')).toBe(false);
      expect(editing('.group-actions-cell').textContent!.trim()).toBe('Book Wed');
      expect(startField()).toBeNull();
      expect(typeField().textContent!.trim()).toBe('Training');
      expect(editing('.edit-slot l8c-button').title).toBe('Discard changes to new row in Wed');
      expect(query('.edit-message-row')).toBeNull();
      expect(confirmButton().disabled).toBe(true);
      expect(document.activeElement).toBe(editing('l8c-time-picker input'));

      await update(() => app.set({ note: 'Lunch' }));

      expect(lastGroupRows()).toEqual([editing(), query('.edit-message-row')]);
      expect(editing('th').getAttribute('rowspan')).toBe('2');
      expect(confirmButton().disabled).toBe(false);
    });

    it.each([
      {
        how: 'Escape',
        end: () => press(editing('l8c-input input'), 'Escape'),
      },
      {
        how: 'the X',
        end: () => editing('.edit-slot button').click(),
      },
    ])(
      'should bring the placeholder row back after $how and put the focus into its field',
      async ({ end }) => {
        await chooseTraining();

        end();
        await settle();

        expect(app.events).toEqual(['discard 10']);
        expect(editing()).toBeNull();
        expect(lastGroupRows().length).toBe(1);
        expect(startField()!.value).toBe('');
        expect(document.activeElement).toBe(startField());
      },
    );

    it.each([
      { text: 'Keep editing', events: [], placeholderShown: false },
      { text: 'Discard changes', events: ['discard 10', 'edit 1'], placeholderShown: true },
    ])(
      'should ask before another row starts while the new row has changes: $text',
      async ({ text, events, placeholderShown }) => {
        await chooseTraining();
        await update(() => app.set({ note: 'Lunch' }));

        await click(editButton(1));
        expect(question().hasAttribute('open')).toBe(true);
        await answerQuestion(text);

        expect(app.events).toEqual(events);
        expect(startField() !== null).toBe(placeholderShown);
        expect(lastGroupRows().length).toBe(placeholderShown ? 1 : 2);
      },
    );

    it('should show the confirmed row from the data in the place of the placeholder row', async () => {
      await chooseTraining();
      await update(() => app.set({ start: '09:00', end: '12:00', hours: 3, note: 'Lunch' }));
      const saved = { ...app.draft()!, id: 11 };

      await click(confirmButton());
      await update(() => app.data.set([...WEEK, saved]));

      expect(app.events).toEqual(['confirm 10']);
      expect(lastGroupRows().length).toBe(1);
      expect(lastGroupRows()[0].getAttribute('data-index')).toBe('3');
      expect(lastGroupRows()[0].textContent).toContain('Training');
      expect(query('[data-edit="11"]')).not.toBeNull();
      expect(startField()).toBeNull();
    });

    it('should put a row started with the plus in the place of the placeholder row and the focus back on the plus', async () => {
      await update(() => app.canAddRow.set(true));

      await click(addButton('Wed'));

      expect(app.events).toEqual(['add to Wed with 1 rows']);
      expect(lastGroupRows()).toEqual([editing()]);
      expect(document.activeElement).toBe(typeField());

      press(typeField(), 'Escape');
      await settle();

      expect(startField()).not.toBeNull();
      expect(document.activeElement).toBe(addButton('Wed'));
    });

    it('should leave the groups with real rows and the placeholder rows of other groups as they are', async () => {
      await update(() =>
        app.data.set([...WEEK, PLACEHOLDER, { ...EMPTY_ENTRY, id: 5, day: 'Thu' }]),
      );

      await click(addButton('Mon'));

      expect(all('tbody:first-of-type tr').length).toBe(3);
      expect(all('tbody:first-of-type tr')[2]).toBe(editing());
      expect(startField()).not.toBeNull();
      expect(query('tr[data-index="4"] .start-type')).not.toBeNull();

      press(typeField(), 'Escape');
      await settle();
      await chooseTraining();

      expect(all('tbody').map((group) => group.querySelectorAll('tr').length)).toEqual([
        2, 1, 1, 1,
      ]);
      expect(all('tbody')[2].querySelector('tr')).toBe(editing());
      expect(query('tr[data-index="4"] .start-type')).not.toBeNull();
    });

    it('should put the new row in the place of the placeholder row while sorting dissolves the groups', async () => {
      await click(query('[aria-label="Sort by Hours"]'));
      await update(() => app.data.set([PLACEHOLDER, WEEK[1], WEEK[0], WEEK[2]]));
      const startInFirstRow = query<HTMLSelectElement>('tr[data-index="0"] .start-type');

      startInFirstRow.value = 'Training';
      startInFirstRow.dispatchEvent(new Event('change'));
      await settle();

      const rows = all('tbody tr');
      expect(rows.map((row) => row.getAttribute('data-index'))).toEqual([null, '1', '2', '3']);
      expect(rows[0]).toBe(editing());
      expect(editing('th').textContent!.trim()).toBe('Wed');
    });
  });

  describe('a choice in a new row that opens a dialog of the app', () => {
    beforeEach(async () => {
      await click(addButton('Mon'));
      await chooseType('Training');
    });

    it('should drop the row without changes and run the callback of the app at once', async () => {
      await chooseType('Vacation');

      expect(question().hasAttribute('open')).toBe(false);
      expect(app.events).toEqual(['add to Mon with 2 rows', 'discard 10', 'dialog for Mon']);
      expect(editing()).toBeNull();
    });

    it.each([
      {
        answer: 'Keep editing',
        events: ['add to Mon with 2 rows'],
        draft: { ...EMPTY_ENTRY, id: 10, day: 'Mon', type: 'Training', note: 'Lunch' },
        type: 'Training',
        focus: () => typeField(),
      },
      {
        answer: 'Discard changes',
        events: ['add to Mon with 2 rows', 'discard 10', 'dialog for Mon'],
        draft: null,
        type: undefined,
        focus: () => addButton('Mon'),
      },
    ])(
      'should ask first while the row has changes: $answer',
      async ({ answer, events, draft, type, focus }) => {
        await update(() => app.set({ note: 'Lunch' }));

        await chooseType('Vacation');

        expect(question().hasAttribute('open')).toBe(true);
        expect(app.events).toEqual(['add to Mon with 2 rows']);

        await answerQuestion(answer);

        expect(app.events).toEqual(events);
        expect(app.draft()).toEqual(draft);
        expect(typeField()?.textContent?.trim()).toBe(type);
        expect(document.activeElement).toBe(focus());
      },
    );
  });

  it('should put the focus back on the plus when the new row is discarded', async () => {
    await click(addButton('Tue'));

    press(typeField(), 'Escape');

    expect(app.events).toEqual(['add to Tue with 1 rows', 'discard 9']);
    expect(document.activeElement).toBe(addButton('Tue'));
  });

  it('should start another row at once while the row in editing has no changes', async () => {
    await click(editButton(1));

    await click(editButton(2));

    expect(app.events).toEqual(['edit 1', 'discard 1', 'edit 2']);
    expect(question().hasAttribute('open')).toBe(false);
    expect(editing().getAttribute('data-index')).toBe('1');
  });

  it.each([
    {
      answer: 'Keep editing',
      events: ['edit 1'],
      editingIndex: '0',
      note: 'Changed',
    },
    {
      answer: 'Discard changes',
      events: ['edit 1', 'discard 1', 'edit 2'],
      editingIndex: '1',
      note: '',
    },
  ])(
    'should ask before another row starts while the row in editing has changes: $answer',
    async ({ answer, events, editingIndex, note }) => {
      await click(editButton(1));
      await update(() => app.set({ note: 'Changed' }));

      await click(editButton(2));

      expect(question().hasAttribute('open')).toBe(true);
      expect(question().querySelector('h2')!.textContent!.trim()).toBe('Discard changes?');
      expect(question().querySelector('.confirm-message')!.textContent!.trim()).toBe(
        'Your changes to booking 09:00 on Mon are not confirmed yet.',
      );
      expect(app.events).toEqual(['edit 1']);

      await answerQuestion(answer);

      expect(question().hasAttribute('open')).toBe(false);
      expect(app.events).toEqual(events);
      expect(editing().getAttribute('data-index')).toBe(editingIndex);
      expect(app.draft()!.note).toBe(note);
      expect(document.activeElement).toBe(typeField());
    },
  );

  it.each([
    { answer: 'Keep editing', events: ['edit 1', 'keep first', 'keep second'] },
    { answer: 'Discard changes', events: ['edit 1', 'keep first', 'discard 1', 'start second'] },
  ])(
    'should end a start still waiting for the answer with its keep when startEditing comes again: $answer',
    async ({ answer, events }) => {
      await click(editButton(1));
      await update(() => app.set({ note: 'Changed' }));
      await update(() => app.requestStart('first'));

      await update(() => app.requestStart('second'));

      expect(question().hasAttribute('open')).toBe(true);
      expect(app.events).toEqual(['edit 1', 'keep first']);

      await answerQuestion(answer);

      expect(question().hasAttribute('open')).toBe(false);
      expect(app.events).toEqual(events);
    },
  );

  it('should ask again in the open question with the current texts, without opening it a second time', async () => {
    await click(editButton(1));
    await update(() => app.set({ note: 'Changed' }));
    await update(() => app.requestStart('first'));
    await update(() =>
      app.labels.set({
        question: 'Drop the changes?',
        questionText: 'The changes to {row} are lost then.',
      }),
    );

    await update(() => app.requestStart('second'));

    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    expect(question().hasAttribute('open')).toBe(true);
    expect(question().querySelector('h2')!.textContent!.trim()).toBe('Drop the changes?');
    expect(question().querySelector('.confirm-message')!.textContent!.trim()).toBe(
      'The changes to booking 09:00 on Mon are lost then.',
    );
  });

  it('should close the question, end the start waiting for it with its keep and run the next at once, the focus left where it is, when the row has no changes any more', async () => {
    await click(editButton(1));
    await update(() => app.set({ note: 'Changed' }));
    await update(() => app.requestStart('first'));
    await update(() => app.set({ note: 'Review' }));
    const inQuestion = question().querySelector('button')!;
    inQuestion.focus();

    await update(() => app.requestStart('second'));

    expect(question().hasAttribute('open')).toBe(false);
    expect(app.events).toEqual(['edit 1', 'keep first', 'discard 1', 'start second']);
    expect(document.activeElement).toBe(inQuestion);
  });

  it('should keep every column width while a row starts and stops editing', async () => {
    const widths = (): string[] => all('colgroup col').map((col) => col.style.width);
    const before = widths();

    expect(query('table').classList).toContain('fixed-layout');
    expect(query('table').style.minWidth).toBe('748px');
    expect(before).toEqual(['96px', '120px', '104px', '64px', '', '104px', '68px', '112px']);

    await click(editButton(1));
    expect(widths()).toEqual(before);
    await update(() => app.message.set({ tone: 'error', text: 'End is before start' }));
    expect(widths()).toEqual(before);
    await click(editing('.edit-slot button'));
    expect(widths()).toEqual(before);
  });

  it('should give the app the width the table needs for editing in place, its columns and its border, while editing is on', async () => {
    expect(app.widthNeeded()).toBe(750);

    await update(() => {
      app.columnMenu.set(true);
      app.columnState.set({ order: [], hidden: ['note'] });
    });

    expect(app.widthNeeded()).toBe(670);

    await update(() => {
      app.canEditRow.set(false);
      app.canAddRow.set(false);
    });

    expect(app.widthNeeded()).toBeNull();
  });

  it.each([
    { name: 'the columns do not fit', minWidth: 0, table: 900, container: 800, dialog: true },
    {
      name: 'its box is narrower than editMinWidth',
      minWidth: 900,
      table: 800,
      container: 800,
      dialog: true,
    },
    { name: 'everything fits', minWidth: 600, table: 800, container: 800, dialog: false },
  ])(
    'should ask for a dialog when $name: $dialog',
    async ({ minWidth, table, container, dialog }) => {
      await update(() => app.minWidth.set(minWidth));
      resize(table, container);

      await click(editButton(3));

      expect(app.events).toEqual([dialog ? 'edit 3 in a dialog' : 'edit 3']);
      expect(editing() === null).toBe(dialog);
    },
  );

  it('should make the host of a table with stickyHeader a block, the room its fields must fit', async () => {
    expect(getComputedStyle(query('l8c-table')).display).not.toBe('block');

    await update(() => app.stickyHeader.set(true));

    expect(query('l8c-table').classList).toContain('l8c-table-sticky-header');
    expect(getComputedStyle(query('l8c-table')).display).toBe('block');
  });

  it.each([
    { name: 'reaches past its container', container: 800, dialog: true },
    { name: 'fits its container', container: 1000, dialog: false },
  ])(
    'should ask for a dialog with stickyHeader when the table $name: $dialog',
    async ({ container, dialog }) => {
      await update(() => app.stickyHeader.set(true));
      setWidths('.table-container', 900, 900);
      setWidths('l8c-table', container, Math.max(container, 902));
      resized();

      await click(editButton(3));

      expect(app.events).toEqual([dialog ? 'edit 3 in a dialog' : 'edit 3']);
      expect(editing() === null).toBe(dialog);
    },
  );

  it('should tell the app once it has measured its width whether Edit and the plus ask for a dialog, then on every change', async () => {
    expect(app.dialogModes).toEqual([false]);

    resize(900, 800);
    resize(950, 800);

    expect(app.dialogModes).toEqual([false, true]);

    resize(800, 800);
    await update(() => app.minWidth.set(900));

    expect(app.dialogModes).toEqual([false, true, false, true]);
  });

  it('should tell the app true alone when the table is narrow from the start', async () => {
    await restart((narrowApp) => narrowApp.minWidth.set(900));

    expect(app.dialogModes).toEqual([true]);
  });

  it('should tell the app nothing without editing, and the width measured once editing is on', async () => {
    await restart((viewer) => {
      viewer.canEditRow.set(false);
      viewer.canAddRow.set(false);
    });

    expect(app.dialogModes).toEqual([]);

    setWidths('.table-container', 800, 900);
    await update(() => app.canEditRow.set(true));

    expect(app.dialogModes).toEqual([true]);
  });

  it('should tell the app the measured width again when editing turns off and on', async () => {
    resize(900, 800);
    expect(app.dialogModes).toEqual([false, true]);

    await update(() => {
      app.canEditRow.set(false);
      app.canAddRow.set(false);
    });

    expect(app.dialogModes).toEqual([false, true]);

    await update(() => app.canEditRow.set(true));

    expect(app.dialogModes).toEqual([false, true, true]);
  });

  it('should ask for a dialog for a new row as well', async () => {
    resize(900, 800);

    await click(addButton('Tue'));

    expect(app.events).toEqual(['add to Tue with 1 rows in a dialog']);
    expect(editing()).toBeNull();
  });

  it('should say that Edit and the plus open a dialog while they ask for one, following the width', () => {
    const popups = (): (string | null)[] =>
      all('[data-edit] button, [data-add] button').map((button) =>
        button.getAttribute('aria-haspopup'),
      );

    expect(popups()).toEqual([null, null, null, null, null]);

    resize(900, 800);

    expect(popups()).toEqual(['dialog', 'dialog', 'dialog', 'dialog', 'dialog']);

    resize(800, 800);

    expect(popups()).toEqual([null, null, null, null, null]);
  });

  it('should never say that the X of the row in editing opens a dialog', async () => {
    await click(editButton(1));
    resize(900, 800);

    expect(editing('.edit-slot button').hasAttribute('aria-haspopup')).toBe(false);
    expect(editButton(2).getAttribute('aria-haspopup')).toBe('dialog');
  });

  it.each<{
    name: string;
    setup: (app: RowEditingHostComponent) => void;
    field: string;
    today: string;
    gear: boolean;
  }>([
    {
      name: 'the last column, an action column without a title',
      setup: () => {},
      field: 'thead tr > :last-child',
      today: 'TH',
      gear: false,
    },
    {
      name: 'the last column with the gear of the column menu',
      setup: (page) => page.columnMenu.set(true),
      field: 'thead tr > :last-child',
      today: 'TH',
      gear: true,
    },
    {
      name: 'the column the table adds for Edit',
      setup: (page) => page.columns.set(WEEK_COLUMNS.slice(0, -1)),
      field: '.row-actions-heading',
      today: 'TD',
      gear: false,
    },
    {
      name: 'the column the table adds for Edit with the gear',
      setup: (page) => {
        page.columns.set(WEEK_COLUMNS.slice(0, -1));
        page.columnMenu.set(true);
      },
      field: '.row-actions-heading',
      today: 'TD',
      gear: true,
    },
    {
      name: 'the group action of a table without editing',
      setup: (page) => {
        page.columns.set(WEEK_COLUMNS.slice(0, -1));
        page.canEditRow.set(false);
        page.canAddRow.set(false);
      },
      field: '.group-actions-heading',
      today: 'TD',
      gear: false,
    },
    {
      name: 'the group action with the gear',
      setup: (page) => {
        page.columns.set(WEEK_COLUMNS.slice(0, -1));
        page.canEditRow.set(false);
        page.canAddRow.set(false);
        page.columnMenu.set(true);
      },
      field: '.group-actions-heading',
      today: 'TD',
      gear: true,
    },
  ])(
    'should name the header field above the actions with actionsLabel, for screen readers only: $name',
    async ({ setup, field, today, gear }) => {
      const look = (cell: HTMLElement): unknown[] => [
        [...cell.classList].sort(),
        cell.getAttribute('colspan'),
        cell.querySelector('.column-menu-button')?.getAttribute('aria-label') ?? null,
        cell.textContent!.trim(),
        getComputedStyle(cell).width,
      ];
      await update(() => setup(app));
      const before = look(query(field));

      expect(query(field).tagName).toBe(today);
      expect(all('thead th[aria-label]')).toEqual([]);

      await update(() => app.actionsLabel.set('Edit, delete or add a row'));
      const heading = query(field);

      expect(heading.tagName).toBe('TH');
      expect(heading.getAttribute('aria-label')).toBe('Edit, delete or add a row');
      expect(all('thead th[aria-label]')).toEqual([heading]);
      expect(all('thead tr > td')).toEqual([]);
      expect(look(heading)).toEqual(before);
      expect(before[2]).toBe(gear ? 'Table settings' : null);
    },
  );

  it('should rename the header field when the app passes the name of the other mode, and leave it as before without a name', async () => {
    await update(() => app.actionsLabel.set('Edit, delete or add a row'));
    resize(900, 800);
    await update(() => app.actionsLabel.set('Edit, delete or add a row in a dialog'));

    expect(app.dialogModes).toEqual([false, true]);
    expect(query('thead tr > :last-child').getAttribute('aria-label')).toBe(
      'Edit, delete or add a row in a dialog',
    );

    await update(() => app.actionsLabel.set(undefined));

    expect(all('thead th[aria-label]')).toEqual([]);
  });

  it('should leave a last action column with a title its own name', async () => {
    await update(() => {
      app.columns.set([...WEEK_COLUMNS.slice(0, -1), SPAN_COLUMN]);
      app.actionsLabel.set('Edit, delete or add a row');
    });

    expect(all('thead th[aria-label]')).toEqual([]);
    expect(query('thead tr > :last-child').textContent!.trim()).toBe('Span');
  });

  it('should put a new row right after the row with the group action while sorting dissolves the groups', async () => {
    await click(query('[aria-label="Sort by Hours"]'));
    expect(all('tbody tr').map((row) => row.getAttribute('data-index'))).toEqual(['0', '1', '2']);

    await click(addButton('Mon'));

    expect(app.events).toEqual(['add to Mon with 2 rows']);
    const rows = all('tbody tr');
    expect(rows.map((row) => row.getAttribute('data-index'))).toEqual(['0', null, '1', '2']);
    expect(rows[1].classList).toContain('editing');
    expect(rows[1].querySelector('th')!.textContent!.trim()).toBe('Mon');
  });

  it('should move Confirm to the last column shown while its column is hidden, and show no field of a hidden column', async () => {
    await update(() => {
      app.columnMenu.set(true);
      app.columnState.set({ order: [], hidden: ['status'] });
    });
    await click(editButton(1));

    expect(confirmButton().closest('td')!.querySelector('l8c-input')).not.toBeNull();

    await update(() => app.columnState.set({ order: [], hidden: ['status', 'note'] }));

    expect(editing('l8c-input')).toBeNull();
    expect(confirmButton().closest('td')!.textContent!.trim()).toBe('Confirm');
    expect(all('tr.editing > td').length).toBe(5);
  });

  it('should edit the columns shown in their order, a moved template column with a title among them', async () => {
    await update(() => {
      app.columns.set([...WEEK_COLUMNS.slice(0, 4), SPAN_COLUMN, ...WEEK_COLUMNS.slice(4)]);
      app.columnMenu.set(true);
      app.columnState.set({
        order: ['span', 'type', 'start', 'hours', 'note', 'status'],
        hidden: ['hours'],
      });
    });
    await click(editButton(1));
    const cells = all('tr.editing > td');

    expect(all('thead th').map((cell) => cell.textContent!.trim())).toEqual([
      'Day',
      'Span',
      'Type',
      'Time',
      'Note',
      'Status',
      '',
    ]);
    expect(query('tr[data-index="1"] > td').textContent!.trim()).toBe('14:00 to 17:00');
    expect(cells.length).toBe(7);
    expect(cells[0].textContent!.trim()).toBe('09:00 to 13:00');
    expect(cells[1].querySelector('l8c-select')).not.toBeNull();
    expect(cells[2].querySelectorAll('l8c-time-picker').length).toBe(2);
    expect(cells[3].querySelector('l8c-input')).not.toBeNull();
    expect(cells[4].querySelector('.edit-confirm')).not.toBeNull();
    expect(cells[5].classList).toContain('row-actions-cell');
    expect(cells[6].classList).toContain('group-actions-cell');
  });

  it('should show the field of a template column with a title, or else its cell template with the values typed so far', async () => {
    await update(() =>
      app.columns.set([
        ...WEEK_COLUMNS.slice(0, 3),
        SPAN_COLUMN,
        WEEK_COLUMNS[3],
        NOTE_TEMPLATE_COLUMN,
        ...WEEK_COLUMNS.slice(5),
      ]),
    );
    await click(editButton(1));
    const [span, , note, status, actions] = all('tr.editing > td').slice(2);

    expect(span.textContent!.trim()).toBe('09:00 to 13:00');
    expect(note.querySelector<HTMLInputElement>('l8c-input input')!.value).toBe('Review');
    expect(note.querySelector('.note')).toBeNull();
    expect(query('tr[data-index="2"] .note').textContent).toBe('Planning');
    expect(status.querySelector('.edit-confirm')).not.toBeNull();
    expect(actions.classList).toContain('row-actions-cell');
    expect(actions.querySelector('.delete')).toBeNull();

    await update(() => app.set({ end: '12:30' }));

    expect(span.textContent!.trim()).toBe('09:00 to 12:30');
  });

  it.each([
    {
      name: 'confirmColumn names it',
      columns: [...WEEK_COLUMNS.slice(0, 3), SPAN_COLUMN, ...WEEK_COLUMNS.slice(3)],
      confirmColumn: 'span',
      columnMenu: false,
    },
    {
      name: 'it is the last column shown',
      columns: [...WEEK_COLUMNS.slice(0, -1), SPAN_COLUMN],
      confirmColumn: undefined,
      columnMenu: true,
    },
  ])(
    'should put Confirm into a template column with a title when $name',
    async ({ columns, confirmColumn, columnMenu }) => {
      await update(() => {
        app.columns.set(columns);
        app.confirmColumn.set(confirmColumn);
        app.columnMenu.set(columnMenu);
      });
      await click(editButton(1));

      expect(confirmButton().closest('td')!.dataset['cellType']).toBe('action');
      expect(confirmButton().closest('td')!.textContent!.trim()).toBe('Confirm');
    },
  );

  it('should keep Confirm out of a last template column with a title that holds the row actions without the column menu', async () => {
    await update(() => {
      app.columns.set([...WEEK_COLUMNS.slice(0, -1), SPAN_COLUMN]);
      app.confirmColumn.set(undefined);
    });
    await click(editButton(1));

    expect(editing('td.row-actions-cell').dataset['cellType']).toBe('action');
    expect(editing('td.row-actions-cell').textContent!.trim()).toBe('');
    expect(confirmButton().closest('td')!.nextElementSibling).toBe(editing('td.row-actions-cell'));
  });

  it('should show the cell template of an action column without a title before the last column, and leave it empty in the row in editing', async () => {
    await update(() =>
      app.columns.set([
        ...WEEK_COLUMNS.slice(0, 2),
        UNTITLED_ACTION_COLUMN,
        ...WEEK_COLUMNS.slice(2),
      ]),
    );
    await click(editButton(1));
    const untitledCell = (row: string): HTMLElement => query(`${row} > td:nth-of-type(2)`);

    expect(untitledCell('tr.editing').dataset['cellType']).toBe('action');
    expect(untitledCell('tr.editing').textContent!.trim()).toBe('');
    expect(untitledCell('tr[data-index="1"]').textContent!.trim()).toBe('Delete 2');
    expect(editButton(2).closest('td')!.classList).toContain('row-actions-cell');
    expect(confirmButton().closest('td')!.nextElementSibling).toBe(editing('td.row-actions-cell'));
  });

  it('should add a column of its own for Edit when the table has no action column', async () => {
    await update(() => app.columns.set(WEEK_COLUMNS.slice(0, -1)));

    expect(query('col.row-actions-column')).not.toBeNull();
    expect(query('.row-actions-heading').getAttribute('colspan')).toBe('2');
    expect(query('table').style.minWidth).toBe('712px');
    expect(all('td.row-actions-cell [data-edit]').length).toBe(3);

    await click(editButton(1));
    await update(() => app.message.set({ tone: 'error', text: 'End is before start' }));

    expect(confirmButton().closest('td')!.textContent!.trim()).toBe('Confirm');
    expect(query('.edit-message-cell').getAttribute('colspan')).toBe('6');
  });

  it('should add a column of its own for Edit when the column menu shows a template column with a title last', async () => {
    await update(() => {
      app.columns.set([...WEEK_COLUMNS.slice(0, -1), SPAN_COLUMN]);
      app.columnMenu.set(true);
    });

    expect(all('td.row-actions-cell [data-edit]').length).toBe(3);
    expect(query('.row-actions-heading .column-menu-button')).not.toBeNull();
    expect(
      query('tr[data-index="0"] td.row-actions-cell').previousElementSibling!.textContent!.trim(),
    ).toBe('09:00 to 13:00');
  });

  it('should keep the place of Edit and the plus for the rows and groups the functions leave out', async () => {
    await update(() => {
      app.canEditRow.set((row) => row.status !== 'Done');
      app.canAddRow.set((_rows, value) => value !== 'Tue');
    });

    expect(all('[data-edit]').map((button) => button.dataset['edit'])).toEqual(['1', '2']);
    expect(all('[data-add]').map((button) => button.dataset['add'])).toEqual(['Mon']);
    expect(all('.row-actions .edit-slot').length).toBe(3);
    expect(all('.group-actions .edit-slot').length).toBe(2);
  });

  it('should take its texts from editLabels and keep the English ones that are missing', async () => {
    await update(() => app.labels.set({ edit: 'Change {row}', confirm: 'Save' }));

    expect(query('[data-edit="1"]').title).toBe('Change booking 09:00 on Mon');
    await click(editButton(1));
    expect(confirmButton().textContent!.trim()).toBe('Save');
    expect(editing('.edit-slot l8c-button').title).toBe('Discard changes to booking 09:00 on Mon');
  });
});

describe('L8cTableComponent actions at the right edge', () => {
  let host: ComponentFixture<ActionsEdgeHostComponent>;

  const query = <E extends Element = HTMLElement>(selector: string): E =>
    host.nativeElement.querySelector(selector);
  const all = (selector: string): HTMLElement[] =>
    Array.from(host.nativeElement.querySelectorAll(selector));
  const root = (): HTMLElement => query('.l8c-table');
  const corner = (): HTMLElement => query('thead .sticky-actions');
  const update = (change: (app: ActionsEdgeHostComponent) => void): void => {
    change(host.componentInstance);
    host.detectChanges();
  };
  const sticks = (row: Element): boolean[] =>
    Array.from(row.children).map((cell) => cell.classList.contains('sticky-actions'));
  const placeAt = (element: Element, box: Partial<DOMRect>) =>
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
  const point = (element: Element): void => {
    element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  };
  const scroll = (area: Element): void => {
    area.dispatchEvent(new Event('scroll'));
  };
  const setRoom = (room: Element, clientWidth: number, scrollWidth: number): void => {
    Object.defineProperty(room, 'clientWidth', { configurable: true, value: clientWidth });
    Object.defineProperty(room, 'scrollWidth', { configurable: true, value: scrollWidth });
  };
  const widen = (room: Element, area: Element = room): void => {
    setRoom(room, 600, 900);
    scroll(area);
  };
  const coverColumns = (room: Element, area: Element = room): void => {
    setRoom(room, 600, 900);
    placeAt(query('table'), { right: 900 });
    placeAt(corner(), { left: 500, right: 600 });
    scroll(area);
  };

  beforeEach(() => {
    host = TestBed.createComponent(ActionsEdgeHostComponent);
    host.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<{
    name: string;
    setup: (app: ActionsEdgeHostComponent) => void;
    heading: boolean[];
    firstRow: boolean[];
    secondRow: boolean[];
  }>([
    {
      name: 'the last action column',
      setup: () => {},
      heading: [false, false, false, true],
      firstRow: [false, false, false, true],
      secondRow: [false, false, false, true],
    },
    {
      name: 'the row actions and the group action, with the header cell they share',
      setup: (app) => {
        app.groupBy.set('day');
        app.groupActions.set(true);
      },
      heading: [false, false, false, true],
      firstRow: [false, false, false, true, true],
      secondRow: [false, false, true],
    },
    {
      name: 'the group action without row actions',
      setup: (app) => {
        app.columns.set(BOOKING_COLUMNS.slice(0, 3));
        app.groupBy.set('day');
        app.groupActions.set(true);
      },
      heading: [false, false, false, true],
      firstRow: [false, false, false, true],
      secondRow: [false, false],
    },
    {
      name: 'the column of Edit',
      setup: (app) => {
        app.columns.set(BOOKING_COLUMNS.slice(0, 3));
        app.canEditRow.set(true);
      },
      heading: [false, false, false, true],
      firstRow: [false, false, false, true],
      secondRow: [false, false, false, true],
    },
    {
      name: 'the empty column of the gear without actions',
      setup: (app) => {
        app.columns.set(BOOKING_COLUMNS.slice(0, 3));
        app.columnMenu.set(true);
      },
      heading: [false, false, false, true],
      firstRow: [false, false, false, true],
      secondRow: [false, false, false, true],
    },
    {
      name: 'no cell without actions and without the column menu',
      setup: (app) => app.columns.set(BOOKING_COLUMNS.slice(0, 3)),
      heading: [false, false, false],
      firstRow: [false, false, false],
      secondRow: [false, false, false],
    },
  ])('should stick $name at the right edge', ({ setup, heading, firstRow, secondRow }) => {
    update(setup);
    const [first, second] = all('tbody tr');

    expect(sticks(query('thead tr'))).toEqual(heading);
    expect(sticks(first)).toEqual(firstRow);
    expect(sticks(second)).toEqual(secondRow);
  });

  it('should keep the actions at the right edge of the box over the scrolled columns, on the opaque color of their row, the header cell on top', () => {
    update((app) => {
      app.groupBy.set('day');
      app.groupActions.set(true);
    });
    const [rowActions, groupAction] = Array.from(query('tbody tr').children).slice(-2);
    widen(query('.table-container'));

    expect(root().classList).toContain('wider-than-box');
    expect(getComputedStyle(corner())).toMatchObject({
      position: 'sticky',
      right: 'calc(-1 * var(--l8c-table-area-padding, 0px))',
      zIndex: '6',
    });
    expect(getComputedStyle(groupAction)).toMatchObject({
      position: 'sticky',
      right: 'calc(-1 * var(--l8c-table-area-padding, 0px))',
      zIndex: '1',
      backgroundColor: 'var(--l8c-table-row-fill, var(--surface-2, #0f1726))',
    });
    expect(getComputedStyle(rowActions)).toMatchObject({
      position: 'sticky',
      right: 'calc(var(--l8c-table-group-actions-width, 0px) - var(--l8c-table-area-padding, 0px))',
      zIndex: '1',
    });
  });

  it('should keep the header cell of the actions stuck to the top and the right with stickyHeader', () => {
    update((app) => app.stickyHeader.set(true));
    widen(query('l8c-table'), query('.scroll-area'));

    expect(corner().style.top).toBe('0px');
    expect(getComputedStyle(corner())).toMatchObject({
      position: 'sticky',
      right: 'calc(-1 * var(--l8c-table-area-padding, 0px))',
      zIndex: '6',
    });
    expect(getComputedStyle(query('thead th')).zIndex).toBe('5');
  });

  it.each<{ name: string; act: (buttons: HTMLElement[]) => void; zIndex: string[] }>([
    {
      name: 'no action cell while nothing happens in the actions',
      act: () => {},
      zIndex: ['1', '1', '1'],
    },
    {
      name: 'the action cell with the focus inside over the other rows',
      act: ([, second]) => second.focus(),
      zIndex: ['1', '2', '1'],
    },
    {
      name: 'the action cell under the pointer over the one with the focus',
      act: ([first, second]) => {
        second.focus();
        point(first);
      },
      zIndex: ['3', '2', '1'],
    },
    {
      name: 'the action cell with an open menu over the one under the pointer',
      act: ([first, , third]) => {
        first.setAttribute('aria-expanded', 'true');
        point(third);
      },
      zIndex: ['4', '1', '3'],
    },
  ])('should lift $name', ({ act, zIndex }) => {
    widen(query('.table-container'));

    act(all('tbody .sticky-actions .delete'));

    expect(
      all('tbody .sticky-actions')
        .slice(0, 3)
        .map((cell) => getComputedStyle(cell).zIndex),
    ).toEqual(zIndex);
  });

  it('should leave the actions in place while the table fits its box', () => {
    update((app) => {
      app.groupBy.set('day');
      app.groupActions.set(true);
    });
    coverColumns(query('.table-container'));

    setRoom(query('.table-container'), 900, 900);
    scroll(query('.table-container'));

    expect(root().classList).not.toContain('wider-than-box');
    expect(root().classList).not.toContain('columns-under-actions');
    expect(all('.sticky-actions').map((cell) => getComputedStyle(cell).position)).not.toContain(
      'sticky',
    );
  });

  it('should mark the table while columns lie below the actions, and no longer once the box is scrolled to its end', () => {
    coverColumns(query('.table-container'));

    expect(root().classList).toContain('columns-under-actions');

    placeAt(corner(), { left: 800, right: 900 });
    scroll(query('.table-container'));

    expect(root().classList).not.toContain('columns-under-actions');
  });

  it('should give the row actions the width of the group action, so they stand left of it', () => {
    update((app) => {
      app.groupBy.set('day');
      app.groupActions.set(true);
    });

    placeAt(query('td.group-actions-cell'), { width: 96.5 });
    scroll(query('.table-container'));

    expect(root().style.getPropertyValue('--l8c-table-group-actions-width')).toBe('96.5px');
  });

  it('should stick the actions over the padding of the scroll area of the page with stickyHeader and follow its scrolling', () => {
    update((app) => app.stickyHeader.set(true));

    expect(root().style.getPropertyValue('--l8c-table-area-padding')).toBe('24px');

    coverColumns(query('l8c-table'), query('.scroll-area'));

    expect(root().classList).toContain('columns-under-actions');
  });

  it.each<{
    name: string;
    covered: boolean;
    field: () => Element;
    right: number;
    by: number | null;
  }>([
    {
      name: 'a field below the actions',
      covered: true,
      field: () => query('.filter-input'),
      right: 520,
      by: 28,
    },
    {
      name: 'a field clear of the actions',
      covered: true,
      field: () => query('.filter-input'),
      right: 490,
      by: null,
    },
    {
      name: 'a button in the actions',
      covered: true,
      field: () => query('.sticky-actions .delete'),
      right: 560,
      by: null,
    },
    {
      name: 'a field while no column lies below the actions',
      covered: false,
      field: () => query('.filter-input'),
      right: 520,
      by: null,
    },
  ])('should scroll $name out from under them on focus: $by', ({ covered, field, right, by }) => {
    const container = query('.table-container');
    const scrollBy = vi.fn();
    container.scrollBy = scrollBy;
    if (covered) {
      coverColumns(container);
    }
    placeAt(field(), { right });

    field().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    expect(scrollBy.mock.calls).toEqual(by === null ? [] : [[{ left: by }]]);
  });

  it('should scroll the scroll area of the page for a field below the actions with stickyHeader', () => {
    update((app) => app.stickyHeader.set(true));
    const area = query('.scroll-area');
    const scrollBy = vi.fn();
    area.scrollBy = scrollBy;
    coverColumns(query('l8c-table'), area);
    placeAt(query('.filter-input'), { right: 520 });

    query('.filter-input').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    expect(scrollBy).toHaveBeenCalledWith({ left: 28 });
  });
});

describe('L8cTableComponent action block', () => {
  let host: ComponentFixture<ActionBlockHostComponent>;
  let app: ActionBlockHostComponent;

  const query = <E extends Element = HTMLElement>(selector: string): E =>
    host.nativeElement.querySelector(selector);
  const all = (selector: string): HTMLElement[] =>
    Array.from(host.nativeElement.querySelectorAll(selector));
  const update = async (change: (app: ActionBlockHostComponent) => void): Promise<void> => {
    change(app);
    host.detectChanges();
    await host.whenStable();
    host.detectChanges();
  };
  const block = () => ({
    columns: all('colgroup col')
      .slice(3)
      .map((col) => col.style.width),
    widthNeeded: app.widthNeeded(),
    collapsed: query('table').classList.contains('row-actions-collapsed'),
  });
  const rowActionsContent = (): string[] =>
    all('td.row-actions-cell').map((cell) => cell.textContent!.trim());
  const typeFilter = (value: string): Promise<void> =>
    update(() => {
      const input = query<HTMLInputElement>('.filter-input');
      input.value = value;
      input.dispatchEvent(new Event('input'));
    });
  const paddings = (selector: string): { left: string; right: string } => {
    const style = getComputedStyle(query(selector));
    return { left: style.paddingLeft, right: style.paddingRight };
  };
  const DONE_ONLY = WEEK.filter((row) => !isOpen(row));

  beforeEach(async () => {
    host = TestBed.createComponent(ActionBlockHostComponent);
    app = host.componentInstance;
    await update(() => {});
  });

  it.each<{
    name: string;
    setup: (app: ActionBlockHostComponent) => void;
    columns: string[];
    widthNeeded: number;
  }>([
    {
      name: 'Edit and the row actions beside the plus',
      setup: () => {},
      columns: ['64px', '36px'],
      widthNeeded: 398,
    },
    {
      name: 'Edit alone beside the plus',
      setup: (app) => app.columns.set(BLOCK_COLUMNS.slice(0, -1)),
      columns: ['32px', '36px'],
      widthNeeded: 366,
    },
    {
      name: 'Edit and the row actions without a group action',
      setup: (app) => app.groupBy.set(undefined),
      columns: ['68px'],
      widthNeeded: 366,
    },
    {
      name: 'Edit alone without a group action',
      setup: (app) => {
        app.groupBy.set(undefined);
        app.columns.set(BLOCK_COLUMNS.slice(0, -1));
      },
      columns: ['36px'],
      widthNeeded: 334,
    },
  ])('should give $name their width: $columns', async ({ setup, columns, widthNeeded }) => {
    await update(setup);

    expect(block()).toEqual({ columns, widthNeeded, collapsed: false });
  });

  it.each([
    { lines: true, plusRight: '4px' },
    { lines: false, plusRight: '3px' },
  ])(
    'should keep Edit, the row actions and the plus 4px apart, column lines $lines',
    async ({ lines, plusRight }) => {
      await update((app) => app.columnLines.set(lines));

      expect(paddings('tr[data-index="0"] td.row-actions-cell')).toEqual({
        left: '3px',
        right: '0px',
      });
      expect(paddings('td.group-actions-cell')).toEqual({ left: '4px', right: plusRight });
      expect(getComputedStyle(query('.row-actions')).gap).toBe('4px');
    },
  );

  it.each<{ name: string; setup: (app: ActionBlockHostComponent) => void }>([
    { name: 'no row can be edited', setup: (app) => app.canEditRow.set(() => false) },
    { name: 'no row of the data can be edited', setup: (app) => app.rows.set(DONE_ONLY) },
    { name: 'only the plus is on', setup: (app) => app.canEditRow.set(false) },
    {
      name: 'the column of Edit has no row that can be edited',
      setup: (app) => {
        app.columns.set(BLOCK_COLUMNS.slice(0, -1));
        app.rows.set(DONE_ONLY);
      },
    },
  ])(
    'should narrow the block to the plus, with the gear above it, while $name',
    async ({ setup }) => {
      await update(setup);

      expect(block()).toEqual({ columns: ['0px', '36px'], widthNeeded: 334, collapsed: true });
      expect(rowActionsContent().filter(Boolean)).toEqual([]);
      expect(all('td.row-actions-cell button').length).toBe(0);
      expect(query('thead .column-menu-heading').getAttribute('colspan')).toBe('2');
      expect(query('thead .column-menu-heading .column-menu-button')).not.toBeNull();
      expect(
        all('td.group-actions-cell').map(({ classList }) => [
          classList.contains('column-line'),
          classList.contains('joins-row-actions'),
        ]),
      ).toEqual(all('td.group-actions-cell').map(() => [true, false]));
      expect(all('[data-add]').length).toBeGreaterThan(0);
    },
  );

  it.each([
    { lines: true, right: '4px' },
    { lines: false, right: '3px' },
  ])(
    'should fit the gear and the plus into 36px while the block is narrow, column lines $lines',
    async ({ lines, right }) => {
      await update((app) => {
        app.columnLines.set(lines);
        app.rows.set(DONE_ONLY);
      });

      expect(paddings('thead .column-menu-heading')).toEqual({ left: '3px', right });
      expect(paddings('td.group-actions-cell')).toEqual({ left: '3px', right });
      expect(getComputedStyle(query('td.row-actions-cell'))).toMatchObject({
        paddingLeft: '0px',
        paddingRight: '0px',
        borderLeftWidth: '0px',
      });
    },
  );

  it.each<{ name: string; act: (app: ActionBlockHostComponent) => void }>([
    { name: 'a row that can be edited comes', act: (app) => app.rows.set(WEEK) },
    { name: 'canEditRow picks every row', act: (app) => app.canEditRow.set(true) },
    {
      name: 'the plus adds a row',
      act: () => query<HTMLElement>('[data-add="Tue"] button').click(),
    },
  ])('should widen the block again when $name', async ({ act }) => {
    await update((app) => app.rows.set(DONE_ONLY));

    await update(act);

    expect(block()).toEqual({ columns: ['64px', '36px'], widthNeeded: 398, collapsed: false });
    expect(all('td.row-actions-cell .edit-slot').length).toBeGreaterThan(0);
  });

  it('should narrow the block again when the new row of the plus is discarded', async () => {
    await update((app) => app.rows.set(DONE_ONLY));
    await update(() => query<HTMLElement>('[data-add="Tue"] button').click());

    expect(block().collapsed).toBe(false);

    await update(() => query<HTMLElement>('tr.editing .edit-slot button').click());

    expect(app.draft()).toBeNull();
    expect(block()).toEqual({ columns: ['0px', '36px'], widthNeeded: 334, collapsed: true });
  });

  it('should keep the width while a filter hides every row that can be edited, and decide on the rows once it is cleared', async () => {
    await typeFilter('Done');

    expect(app.data()).toEqual(DONE_ONLY);
    expect(block()).toEqual({ columns: ['64px', '36px'], widthNeeded: 398, collapsed: false });

    await update((app) => app.rows.set(DONE_ONLY));
    await typeFilter('');

    expect(block()).toEqual({ columns: ['0px', '36px'], widthNeeded: 334, collapsed: true });

    await typeFilter('Done');

    expect(block().collapsed).toBe(true);

    await update((app) => app.canEditRow.set(true));

    expect(block().collapsed).toBe(false);
  });

  it('should keep the row actions where no group action stands beside them', async () => {
    await update((app) => {
      app.groupBy.set(undefined);
      app.rows.set(DONE_ONLY);
    });

    expect(block()).toEqual({ columns: ['68px'], widthNeeded: 366, collapsed: false });
    expect(rowActionsContent()).toEqual(['Delete 3']);
  });

  it('should leave the action block of a table without editing in place as before', async () => {
    await update((app) => {
      app.canEditRow.set(false);
      app.canAddRow.set(false);
      app.rows.set(DONE_ONLY);
    });

    expect(query('colgroup')).toBeNull();
    expect(query('table').classList).not.toContain('row-actions-collapsed');
    expect(app.widthNeeded()).toBeNull();
    expect(all('.delete').map((button) => button.textContent!.trim())).toEqual(['Delete 3']);
  });
});
