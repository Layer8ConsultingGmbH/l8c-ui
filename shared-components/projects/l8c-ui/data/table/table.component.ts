import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  NgZone,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cPaginationComponent, PageChangeEvent } from '@l8c/ui/data/pagination';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cCheckboxComponent } from '@l8c/ui/forms/checkbox';
import { L8cConfirmDialogComponent } from '@l8c/ui/feedback/confirm-dialog';
import { L8cIconComponent, IconName } from '@l8c/ui/display/icon';
import { L8cTooltipDirective } from '@l8c/ui/feedback/tooltip';
import {
  COMPACT_FIELD,
  arrayInput,
  booleanInput,
  cssLengthInput,
  numberInput,
  optionalFunctionInput,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
  type BooleanInput,
  type CssLengthInput,
  type NumberInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-table';
let nextId = 0;
const DEFAULT_SHOWING_ENTRIES_TEMPLATE = 'Showing {start} to {end} of {total} entries';
const ADDED_ROW_ACTIONS_WIDTH = 36;
const BOX_BORDERS_WIDTH = 2;
const FOCUS_GAP_TO_ACTIONS = 8;
const EDIT_MESSAGE_KEY = Symbol('edit message');
const NEW_ROW_KEY = Symbol('new row');
const NO_FIELD_INPUT_TYPES = ['button', 'submit', 'reset', 'file', 'image'];

import type { StatusTone } from '@l8c/ui/feedback/status';

import {
  CellBadge,
  CellType,
  ColumnSort,
  PageableData,
  TABLE_EDIT_MESSAGE_TONES,
  TableAddRowRequest,
  TableColumn,
  TableColumnMenuLabels,
  TableColumnState,
  TableEditContext,
  TableEditLabels,
  TableEditMessage,
  TableEditRowRequest,
  TableGroupActionsContext,
} from './table.model';
import { TableRowGroup, groupTableRows } from './table-groups';
import { L8cTableEditDirective } from './table-edit.directive';
import {
  TABLE_EDIT_COLUMN_MIN_WIDTH,
  TABLE_EDIT_LABELS,
  TableBodyItem,
  TableBodyPart,
  sameTableRowValues,
  tableBodyParts,
  tableColumnPixels,
  tableMessageRuns,
} from './table-editing';
import {
  TABLE_COLUMN_MENU_LABELS,
  TableColumnMenuEntry,
  arrangeTableColumns,
  dropTableColumn,
  fillTableLabel,
  isTableRowActions,
  moveTableColumn,
  placeTableColumnMenu,
  tableColumnMenuEntries,
  toggleTableColumn,
} from './table-columns';
import { tableScrollArea } from './table-sticky-actions';

function toCssLength(value: number | string | undefined): string | undefined {
  return typeof value === 'number' ? `${value}px` : value;
}

function setStyleProperty(element: HTMLElement, name: string, value: string): void {
  if (element.style.getPropertyValue(name) !== value) {
    element.style.setProperty(name, value);
  }
}

function keyOfRow(row: unknown): string {
  return String((row as { id?: unknown } | null)?.id ?? '');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function columnStateInput(value: TableColumnState | null | undefined): TableColumnState | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPlainObject(value) || !Array.isArray(value.order) || !Array.isArray(value.hidden)) {
    warnInvalidInput(
      C,
      'columnState',
      value,
      'expected { order, hidden }, using the default columns',
    );
    return null;
  }
  return value;
}

function labelsInput<L extends object>(
  name: string,
): (value: Partial<L> | null | undefined) => Partial<L> | null {
  return (value) => {
    if (value === null || value === undefined) {
      return null;
    }
    if (!isPlainObject(value)) {
      warnInvalidInput(C, name, value, 'expected an object of texts, using the defaults');
      return null;
    }
    return value;
  };
}

function withLabels<L extends object>(defaults: L, given: Partial<L> | null): L {
  const labels = { ...defaults };
  for (const [name, text] of Object.entries(given ?? {})) {
    if (name in labels && typeof text === 'string') {
      (labels as Record<string, string>)[name] = text;
    }
  }
  return labels;
}

function editRowInput<T>(value: T | null | undefined): T | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPlainObject(value)) {
    warnInvalidInput(C, 'editRow', value, 'expected a row object, editing no row');
    return null;
  }
  return value;
}

function editMessageInput(value: TableEditMessage | null | undefined): TableEditMessage | null {
  if (value === null || value === undefined) {
    return null;
  }
  const valid =
    isPlainObject(value) &&
    TABLE_EDIT_MESSAGE_TONES.includes(value.tone) &&
    typeof value.text === 'string' &&
    (value.evenIfEmpty === undefined || typeof value.evenIfEmpty === 'boolean');
  if (!valid) {
    warnInvalidInput(
      C,
      'editMessage',
      value,
      'expected { tone: "error" | "warning", text, evenIfEmpty?: boolean }, showing no message',
    );
    return null;
  }
  return value;
}

function rowsChoiceInput<F extends (...args: never[]) => boolean>(
  name: string,
): (value: F | BooleanInput) => F | boolean {
  const toBoolean = booleanInput(C, name);
  return (value) => (typeof value === 'function' ? value : toBoolean(value));
}

const STATUS_TONES: Record<string, StatusTone> = {
  ready: 'primary',
  scheduled: 'primary',
  open: 'primary',
  sent: 'primary',
  active: 'primary',
  completed: 'success',
  done: 'success',
  valid: 'success',
  approved: 'success',
  submitted: 'success',
  resubmitted: 'success',
  draft: 'neutral',
  pending: 'warning',
  'in progress': 'warning',
  review: 'warning',
  'in review': 'warning',
  'changes requested': 'warning',
  archived: 'neutral',
  inactive: 'neutral',
  closed: 'neutral',
  failed: 'error',
  error: 'error',
  overdue: 'error',
  expired: 'error',
};

/**
 * Data table with typed cells (text, number, status, copy, action), optional sorting and filtering
 * per column and optional pagination. With `groupBy`, neighbouring rows with the same value share
 * one group cell and one group action. People show, hide and order the columns with `columnMenu`
 * and edit a row in place with `canEditRow` or `canAddRow`; the app keeps both states.
 */
@Component({
  selector: 'l8c-table',
  imports: [
    NgTemplateOutlet,
    L8cPaginationComponent,
    L8cButtonComponent,
    L8cCheckboxComponent,
    L8cConfirmDialogComponent,
    L8cIconComponent,
    L8cTooltipDirective,
  ],
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.l8c-table-sticky-header]': 'stickyHeader()' },
})
export class L8cTableComponent<T = any> {
  columns = input.required<TableColumn[], readonly TableColumn[] | null | undefined>({
    transform: arrayInput(C, 'columns'),
  });
  data = input<T[], readonly T[] | null | undefined>([], { transform: arrayInput<T>(C, 'data') });
  striped = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'striped') });
  hoverable = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'hoverable', true) });
  bordered = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'bordered', true) });
  /** Less padding in the cells; the fields in the body rows are compact, 32px high with 14px text */
  compact = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'compact') });
  showPagination = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'showPagination'),
  });
  /** One page of rows from the server; when set, its items replace `data` */
  pageableData = input<PageableData<T> | undefined>(undefined);
  paginationItemsPerPageLabel = input<string, StringInput>('Items per page:', {
    transform: stringInput(C, 'paginationItemsPerPageLabel', 'Items per page:'),
  });
  /** Text with the placeholders `{start}`, `{end}` and `{total}` */
  paginationShowingEntriesTemplate = input<string, StringInput>(DEFAULT_SHOWING_ENTRIES_TEMPLATE, {
    transform: stringInput(C, 'paginationShowingEntriesTemplate', DEFAULT_SHOWING_ENTRIES_TEMPLATE),
  });
  /** Key of the group column; neighbouring rows with the same value share one cell in it */
  groupBy = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(C, 'groupBy'),
  });
  /** Value the rows are grouped by when it is not the value of the `groupBy` column */
  groupValue = input<((row: T) => unknown) | undefined, ((row: T) => unknown) | null | undefined>(
    undefined,
    { transform: optionalFunctionInput(C, 'groupValue') },
  );
  /** Width of the group action column, px number or CSS length; without it as narrow as its content */
  groupActionsWidth = input<number | string | undefined, CssLengthInput>(undefined, {
    transform: cssLengthInput(C, 'groupActionsWidth', undefined),
  });
  /** A line in `--border-grid` between all columns, in the header and the rows */
  columnLines = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'columnLines') });
  /** The header row stays at the top of the page's scroll area; a wider table reaches past its container */
  stickyHeader = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'stickyHeader'),
  });
  /** Offset of the stuck header from the top of the scroll area, px number or CSS length */
  stickyTop = input<number | string, CssLengthInput>(0, {
    transform: cssLengthInput(C, 'stickyTop', 0),
  });
  /** A gear in the top right corner of the header: people show, hide and order the columns */
  columnMenu = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'columnMenu') });
  /** The person's choice as the app keeps it; null: the default columns. Only with `columnMenu` */
  columnState = input<TableColumnState | null, TableColumnState | null | undefined>(null, {
    transform: columnStateInput,
  });
  /** Texts of the column menu; a missing text keeps its English default */
  columnMenuLabels = input<
    Partial<TableColumnMenuLabels> | null,
    Partial<TableColumnMenuLabels> | null | undefined
  >(null, { transform: labelsInput<TableColumnMenuLabels>('columnMenuLabels') });
  /** The row in editing with the values typed so far, kept by the app; an id not in `data` is a new row */
  editRow = input<T | null, T | null | undefined>(null, { transform: editRowInput });
  /** Edit (pencil) as the first row action: true for every row, or the rows a function picks. Default off */
  canEditRow = input<((row: T) => boolean) | boolean, ((row: T) => boolean) | BooleanInput>(false, {
    transform: rowsChoiceInput<(row: T) => boolean>('canEditRow'),
  });
  /** With `groupBy`, a plus next to the group action adds a row: true for every group, or a function. Default off */
  canAddRow = input<
    ((rows: T[], value: unknown) => boolean) | boolean,
    ((rows: T[], value: unknown) => boolean) | BooleanInput
  >(false, { transform: rowsChoiceInput<(rows: T[], value: unknown) => boolean>('canAddRow') });
  /** With `groupBy`, the rows that stand for a group without entries; a new row of the group hides them while it is edited and takes the place of the first */
  placeholderRow = input<
    ((row: T) => boolean) | undefined,
    ((row: T) => boolean) | null | undefined
  >(undefined, { transform: optionalFunctionInput(C, 'placeholderRow') });
  /** The line under the row in editing; an error disables Confirm, a warning leaves it enabled */
  editMessage = input<TableEditMessage | null, TableEditMessage | null | undefined>(null, {
    transform: editMessageInput,
  });
  /** Key of the column with Confirm in the row in editing; default, and while it is hidden, the last column shown */
  confirmColumn = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(C, 'confirmColumn'),
  });
  /** The name of a row in the titles of its buttons and in the question; default the value of its first column */
  rowName = input<((row: T) => string) | undefined, ((row: T) => string) | null | undefined>(
    undefined,
    { transform: optionalFunctionInput(C, 'rowName') },
  );
  /** Texts of editing in place; a missing text keeps its English default */
  editLabels = input<Partial<TableEditLabels> | null, Partial<TableEditLabels> | null | undefined>(
    null,
    { transform: labelsInput<TableEditLabels>('editLabels') },
  );
  /** Below this width of its box in px, and whenever the columns do not fit, Edit and the plus ask for a dialog */
  editMinWidth = input<number, NumberInput>(0, {
    transform: numberInput(C, 'editMinWidth', 0, { min: 0 }),
  });

  rowClicked = output<T>();
  pageChanged = output<PageChangeEvent>();
  sortChanged = output<{ column: string; direction: ColumnSort }>();
  filterChanged = output<{ column: string; value: string }>();
  /** After every change in the column menu with the new state, after "Reset columns" with null */
  columnStateChange = output<TableColumnState | null>();
  /** Edit was pressed: the app starts editing the row, or opens its dialog with `dialog` */
  editRowRequested = output<TableEditRowRequest<T>>();
  /** The plus of a group was pressed: the app adds a new row to the group, or opens its dialog with `dialog` */
  addRowRequested = output<TableAddRowRequest<T>>();
  /** The `dialog` that Edit and the plus will report: once the table has measured its width, then on every change */
  editDialogChange = output<boolean>();
  /** Confirm, or Enter in a field: the app saves the row and passes `editRow` null */
  editConfirmed = output<T>();
  /** The X, Escape, or "Discard changes" when another row starts: the app passes `editRow` null */
  editDiscarded = output<T>();

  @ContentChild('cellTemplate') cellTemplate?: TemplateRef<any>;
  @ContentChild('headerTemplate') headerTemplate?: TemplateRef<any>;
  protected readonly groupActionsTemplate =
    contentChild<TemplateRef<TableGroupActionsContext<T>>>('groupActions');
  private readonly editTemplates = contentChildren(L8cTableEditDirective);

  private readonly tableRoot = viewChild<ElementRef<HTMLElement>>('tableRoot');
  private readonly tableContainer = viewChild<ElementRef<HTMLElement>>('tableContainer');
  private readonly tableElement = viewChild<ElementRef<HTMLElement>>('tableElement');
  private readonly columnMenuRoot = viewChild<ElementRef<HTMLElement>>('columnMenuRoot');
  private readonly columnMenuButton = viewChild<ElementRef<HTMLButtonElement>>('columnMenuButton');
  private readonly columnMenuPanel = viewChild<ElementRef<HTMLElement>>('columnMenuPanel');
  private readonly discardQuestion = viewChild(L8cConfirmDialogComponent);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  protected sortState = signal<Record<string, ColumnSort>>({});
  protected filterValues = signal<Record<string, string>>({});

  displayData = computed<T[]>(() => {
    const pageable = this.pageableData();
    return pageable && Array.isArray(pageable.items) ? pageable.items : this.data();
  });

  private readonly sortedColumn = computed(() =>
    Object.keys(this.sortState()).find((key) => this.sortState()[key] !== 'none'),
  );

  private readonly groupValueOf = computed(() => {
    const groupBy = this.groupBy();
    return this.groupValue() ?? ((row: T) => (row as any)?.[groupBy!]);
  });

  private readonly groupsMerged = computed(() => {
    const sortedColumn = this.sortedColumn();
    return sortedColumn === undefined || sortedColumn === this.groupBy();
  });

  protected readonly rowGroups = computed<TableRowGroup<T>[]>(() => {
    if (!this.groupBy()) {
      return [];
    }
    return groupTableRows(this.displayData(), this.groupValueOf(), this.groupsMerged());
  });

  protected readonly gridLines = computed(() => !!this.groupBy() || this.columnLines());

  protected readonly addRowOn = computed(() => !!this.groupBy() && this.canAddRow() !== false);

  protected readonly editOn = computed(() => this.canEditRow() !== false || this.addRowOn());

  protected readonly hasGroupActions = computed(
    () => !!this.groupBy() && (!!this.groupActionsTemplate() || this.addRowOn()),
  );

  protected readonly columnArrangement = computed(() =>
    arrangeTableColumns(this.columns(), this.columnState(), this.groupBy(), this.columnMenu()),
  );

  protected readonly shownColumns = computed<TableColumn[]>(() => {
    const columns = this.columns();
    if (!this.columnMenu()) {
      return columns;
    }
    const { order, hidden } = this.columnArrangement();
    return order
      .filter((key) => !hidden.has(key))
      .map((key) => columns.find((column) => column.key === key)!);
  });

  protected readonly rowActionsColumn = computed<'column' | 'added' | null>(() => {
    const last = this.shownColumns().at(-1);
    if (last?.cellType === 'action' && (!this.columnMenu() || isTableRowActions(last))) {
      return 'column';
    }
    return this.editOn() ? 'added' : null;
  });

  protected readonly groupActionsJoinRowActions = computed(
    () => this.hasGroupActions() && this.rowActionsColumn() !== null,
  );

  protected readonly lastColumnJoinsGroupActions = computed(
    () => this.groupActionsJoinRowActions() && this.rowActionsColumn() === 'column',
  );

  protected readonly columnMenuPlace = computed<
    'actions' | 'row-actions' | 'group-actions' | 'own' | null
  >(() => {
    if (!this.columnMenu()) {
      return null;
    }
    const rowActions = this.rowActionsColumn();
    if (rowActions !== null) {
      return rowActions === 'column' ? 'actions' : 'row-actions';
    }
    return this.hasGroupActions() ? 'group-actions' : 'own';
  });

  private readonly hasStickyActions = computed(
    () => this.columnMenu() || this.rowActionsColumn() !== null || this.hasGroupActions(),
  );

  protected readonly columnCount = computed(
    () =>
      this.shownColumns().length +
      (this.rowActionsColumn() === 'added' ? 1 : 0) +
      (this.hasGroupActions() ? 1 : 0) +
      (this.columnMenuPlace() === 'own' ? 1 : 0),
  );

  protected readonly columnMenuEntries = computed(() =>
    tableColumnMenuEntries(this.columnArrangement(), this.columns()),
  );

  protected readonly columnMenuText = computed<TableColumnMenuLabels>(() =>
    withLabels(TABLE_COLUMN_MENU_LABELS, this.columnMenuLabels()),
  );

  protected readonly columnMenuId = `l8c-table-columns-${nextId++}`;
  protected readonly columnMenuOpen = signal(false);
  protected readonly columnMenuMessage = signal('');
  protected readonly columnDrag = signal<{ key: string; over: string | null } | null>(null);
  private unfollowColumnMenu: (() => void) | null = null;
  private hiddenColumnsBefore: ReadonlySet<string> = new Set();

  protected readonly groupActionsColumnWidth = computed(
    () =>
      toCssLength(this.groupActionsWidth()) ??
      (this.editOn() ? this.groupActionsFallbackWidth() : '1px'),
  );

  private readonly groupActionsFallbackWidth = computed(() =>
    this.groupActionsTemplate() ? '112px' : '36px',
  );

  protected readonly activeEditRow = computed(() => (this.editOn() ? this.editRow() : null));

  protected readonly editOriginal = computed(() => {
    const row = this.activeEditRow();
    return row === null ? undefined : this.displayData().find((entry) => this.sameRow(entry, row));
  });

  protected readonly isNewEdit = computed(
    () => this.activeEditRow() !== null && this.editOriginal() === undefined,
  );

  private readonly editGroupValue = computed(() => {
    const row = this.activeEditRow();
    return row === null || !this.groupBy()
      ? undefined
      : this.groupValueOf()(this.editOriginal() ?? row);
  });

  private readonly editStart = linkedSignal<T | null, { row: T; values: object } | null>({
    source: this.activeEditRow,
    computation: (row, previous) => {
      if (row === null) {
        return null;
      }
      if (previous?.value && this.sameRow(previous.value.row, row)) {
        return previous.value;
      }
      return { row, values: { ...row, ...untracked(() => this.editOriginal()) } };
    },
  });

  private readonly editChanged = computed(() => {
    const row = this.activeEditRow();
    const start = this.editStart();
    return row !== null && start !== null && !sameTableRowValues(row as object, start.values);
  });

  private readonly emptyNewRow = computed(() => this.isNewEdit() && !this.editChanged());

  protected readonly shownMessage = computed(() => {
    const message = this.editMessage();
    const shows = !this.emptyNewRow() || message?.evenIfEmpty === true;
    return this.activeEditRow() !== null && shows && message?.text ? message : null;
  });

  protected readonly canConfirm = computed(
    () =>
      this.activeEditRow() !== null && !this.emptyNewRow() && this.editMessage()?.tone !== 'error',
  );

  protected readonly editText = computed<TableEditLabels>(() =>
    withLabels(TABLE_EDIT_LABELS, this.editLabels()),
  );

  protected readonly bodyParts = computed<TableBodyPart<T>[]>(() => {
    const row = this.activeEditRow();
    const editing =
      row === null
        ? null
        : {
            original: this.editOriginal(),
            row,
            groupValue: this.editGroupValue(),
            showsMessage: this.shownMessage() !== null,
          };
    return tableBodyParts(
      this.displayData(),
      this.groupBy() ? this.rowGroups() : null,
      editing,
      this.groupsMerged(),
      this.placeholderRow(),
    );
  });

  protected readonly editTemplateOf = computed(
    () => new Map(this.editTemplates().map((edit) => [edit.column(), edit.template])),
  );

  protected readonly editContext = computed<TableEditContext<T> | null>(() => {
    const row = this.activeEditRow();
    return row === null ? null : { $implicit: row, row, isNew: this.isNewEdit() };
  });

  protected readonly confirmColumnKey = computed(() => {
    const groupBy = this.groupBy();
    const shown = this.shownColumns();
    const rowActions = this.rowActionsColumn() === 'column' ? shown.at(-1) : undefined;
    const fieldColumns = shown.filter(
      (column) => column.key !== groupBy && column !== rowActions && !isTableRowActions(column),
    );
    const named = this.confirmColumn();
    return fieldColumns.some((column) => column.key === named) ? named : fieldColumns.at(-1)?.key;
  });

  protected readonly messageRuns = computed(() => {
    const groupBy = this.groupBy();
    return tableMessageRuns([
      ...this.shownColumns().map((column) => !!groupBy && column.key === groupBy),
      ...(this.rowActionsColumn() === 'added' ? [false] : []),
    ]);
  });

  protected readonly discardTitle = computed(() =>
    fillTableLabel(this.editText().discard, { row: this.editRowName() }),
  );

  protected readonly confirmName = computed(() =>
    fillTableLabel(this.editText().confirmName, { row: this.editRowName() }),
  );

  protected readonly editRowName = computed(() => {
    const row = this.activeEditRow();
    if (row === null) {
      return '';
    }
    const original = this.editOriginal();
    if (original !== undefined) {
      return this.rowLabel(original);
    }
    return fillTableLabel(this.editText().newRow, {
      group: this.groupLabel([row], this.editGroupValue()),
    });
  });

  protected readonly editMessageTone = computed(() =>
    this.shownMessage()?.tone === 'warning' ? this.editText().warning : this.editText().error,
  );

  protected readonly editAnnouncement = computed(() => {
    const message = this.shownMessage();
    return message === null ? '' : `${this.editMessageTone()}: ${message.text}`;
  });

  protected readonly editTableMinWidth = computed(() => {
    if (!this.editOn()) {
      return null;
    }
    const columns = this.shownColumns().reduce(
      (sum, column) =>
        sum + tableColumnPixels(this.fixedColumnWidth(column), TABLE_EDIT_COLUMN_MIN_WIDTH),
      0,
    );
    const rowActions = this.rowActionsColumn() === 'added' ? ADDED_ROW_ACTIONS_WIDTH : 0;
    const groupActions = this.hasGroupActions()
      ? tableColumnPixels(this.groupActionsColumnWidth(), TABLE_EDIT_COLUMN_MIN_WIDTH)
      : 0;
    return columns + rowActions + groupActions;
  });

  /** Width in px the table needs for editing in place: the least width of its columns and its 1px border on each side; null while editing is off */
  readonly editWidthNeeded = computed(() => {
    const columns = this.editTableMinWidth();
    return columns === null ? null : columns + BOX_BORDERS_WIDTH;
  });

  protected readonly compactFieldInjector = Injector.create({
    providers: [{ provide: COMPACT_FIELD, useValue: true }],
    parent: this.injector,
  });

  protected readonly bodyFieldInjector = computed(() =>
    this.compact() ? this.compactFieldInjector : null,
  );

  private editDialog: boolean | null = null;
  private afterQuestion: { start: () => void; keep?: () => void } | null = null;
  private focusFieldOnStart = false;
  private editBefore: { key: string; isNew: boolean; group: string } | null = null;

  protected readonly headerTop = computed(() =>
    this.stickyHeader() ? toCssLength(this.stickyTop()) : undefined,
  );

  constructor() {
    effect(() => {
      const hidden = this.columnArrangement().hidden;
      const newlyHidden = [...hidden].filter((key) => !this.hiddenColumnsBefore.has(key));
      this.hiddenColumnsBefore = hidden;
      untracked(() => newlyHidden.forEach((key) => this.clearColumnQuery(key)));
    });
    afterRenderEffect({
      read: (onCleanup) => {
        if (!this.editOn()) {
          this.editDialog = null;
          return;
        }
        const container = this.tableContainer()?.nativeElement;
        const table = this.tableElement()?.nativeElement;
        const minWidth = this.editMinWidth();
        const room = this.stickyHeader() ? this.host.nativeElement : container;
        // jsdom has no ResizeObserver; the fields then count as fitting
        if (!room || !table || typeof ResizeObserver === 'undefined') {
          return;
        }
        const measure = (): void =>
          this.setEditDialog(
            room.clientWidth < minWidth || room.scrollWidth > room.clientWidth + 1,
          );
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(room);
        observer.observe(table);
        onCleanup(() => observer.disconnect());
      },
    });
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        const table = this.tableElement()?.nativeElement;
        const container = this.tableContainer()?.nativeElement;
        if (!this.hasStickyActions() || !table || !container) {
          return;
        }
        const room = this.stickyHeader() ? this.host.nativeElement : container;
        const area = this.stickyHeader() ? tableScrollArea(this.host.nativeElement) : container;
        const groupActions =
          this.groupActionsJoinRowActions() && this.bodyParts().length > 0
            ? table.querySelector<HTMLElement>('td.group-actions-cell')
            : null;
        const place = (): void => this.placeStickyActions(room, area, groupActions);
        const scroller = area ?? this.document;
        place();
        this.zone.runOutsideAngular(() => {
          scroller.addEventListener('scroll', place, { passive: true });
          // jsdom has no ResizeObserver
          if (typeof ResizeObserver !== 'undefined') {
            const resizes = new ResizeObserver(place);
            [area ?? this.document.documentElement, room, table, groupActions].forEach(
              (element) => element && resizes.observe(element),
            );
            onCleanup(() => resizes.disconnect());
          }
        });
        onCleanup(() => scroller.removeEventListener('scroll', place));
      },
    });
    effect(() => {
      const row = this.activeEditRow();
      const current =
        row === null
          ? null
          : { key: keyOfRow(row), isNew: this.isNewEdit(), group: String(this.editGroupValue()) };
      const before = this.editBefore;
      this.editBefore = current;
      untracked(() => this.moveEditFocus(before, current));
    });
    inject(DestroyRef).onDestroy(() => this.stopFollowingColumnMenu());
  }

  onRowClick(row: T): void {
    this.rowClicked.emit(row);
  }

  onPageChange(event: PageChangeEvent): void {
    this.pageChanged.emit(event);
  }

  getValue(row: T, column: TableColumn): any {
    const value = (row as any)[column.key];
    return column.formatter ? column.formatter(value) : value;
  }

  getCellIcon(row: T, column: TableColumn): IconName | null {
    return column.icon ? column.icon(row) : null;
  }

  getCellIconLabel(row: T, column: TableColumn): string {
    return column.iconLabel ? column.iconLabel(row) : '';
  }

  getCellBadge(row: T, column: TableColumn): CellBadge | null {
    return column.badge ? column.badge(row) : null;
  }

  getValueTone(row: T, column: TableColumn): StatusTone | null {
    return column.valueTone ? column.valueTone(row) : null;
  }

  getCellType(column: TableColumn): CellType {
    return column.cellType || 'text';
  }

  getStatusTone(value: any): StatusTone {
    return STATUS_TONES[String(value ?? '').toLowerCase()] || 'neutral';
  }

  toggleSort(column: TableColumn): void {
    if (!column.sortable) return;

    const currentSort = this.sortState()[column.key] || 'none';
    const newSort: ColumnSort =
      currentSort === 'none' ? 'asc' : currentSort === 'asc' ? 'desc' : 'none';

    this.sortState.update(() => ({ [column.key]: newSort }));
    this.sortChanged.emit({ column: column.key, direction: newSort });
  }

  getSortState(column: TableColumn): ColumnSort {
    return this.sortState()[column.key] || 'none';
  }

  onFilterInput(column: TableColumn, value: string): void {
    this.filterValues.update((currentFilters) => ({
      ...currentFilters,
      [column.key]: value,
    }));
    this.filterChanged.emit({ column: column.key, value });
  }

  clearFilter(column: TableColumn): void {
    this.filterValues.update((currentFilters) => {
      const newFilters = { ...currentFilters };
      delete newFilters[column.key];
      return newFilters;
    });
    this.filterChanged.emit({ column: column.key, value: '' });
  }

  getFilterValue(column: TableColumn): string {
    return this.filterValues()[column.key] || '';
  }

  trackByFn(index: number, row: T): any {
    return (row as any)?.id ?? index;
  }

  /** For a row the app starts itself or its dialog for a choice in the row: emits `editDiscarded` for the row in editing and runs `start`, with changes only after "Discard changes?" (`keep` after "Keep editing", or when the next call comes before the answer) */
  startEditing(start: () => void, keep?: () => void): void {
    const waiting = this.afterQuestion;
    this.afterQuestion = null;
    waiting?.keep?.();
    if (this.editChanged()) {
      this.afterQuestion = { start, keep };
      this.askDiscardQuestion(waiting !== null);
      return;
    }
    if (waiting) {
      this.discardQuestion()?.close();
    }
    this.discardEdit();
    start();
  }

  protected trackPart(part: TableBodyPart<T>): any {
    const group = part.group;
    return !group || group.rows.length === 0
      ? NEW_ROW_KEY
      : this.trackByFn(group.start, group.rows[0]);
  }

  protected trackItem(item: TableBodyItem<T>, index: number): any {
    if (item.message) {
      return EDIT_MESSAGE_KEY;
    }
    return item.editing && item.index === null ? NEW_ROW_KEY : this.trackByFn(index, item.row);
  }

  protected fixedColumnWidth(column: TableColumn): string | undefined {
    return column.width ?? (this.editOn() && column.cellType === 'action' ? '68px' : undefined);
  }

  protected isRowActions(column: TableColumn): boolean {
    return isTableRowActions(column);
  }

  protected canEdit(row: T): boolean {
    const canEditRow = this.canEditRow();
    return typeof canEditRow === 'function' ? canEditRow(row) : canEditRow;
  }

  protected canAddTo(group: TableRowGroup<T> | null): boolean {
    const rows = group?.actionRows;
    if (!group || !rows || rows.length === 0) {
      return false;
    }
    if (this.activeEditRow() !== null && this.editGroupValue() === group.value) {
      return false;
    }
    const canAddRow = this.canAddRow();
    return typeof canAddRow === 'function' ? canAddRow(rows, group.value) : canAddRow;
  }

  protected editTitle(row: T): string {
    return fillTableLabel(this.editText().edit, { row: this.rowLabel(row) });
  }

  protected addTitle(group: TableRowGroup<T>): string {
    return fillTableLabel(this.editText().add, {
      group: this.groupLabel(group.actionRows ?? group.rows, group.value),
    });
  }

  protected rowKey(row: T): string {
    return keyOfRow(row);
  }

  protected groupKey(value: unknown): string {
    return String(value);
  }

  protected startEdit(row: T): void {
    this.startEditing(() => {
      const dialog = this.editDialog === true;
      this.focusFieldOnStart = !dialog;
      this.editRowRequested.emit({ row, dialog });
    });
  }

  protected startAdd(group: TableRowGroup<T>): void {
    const rows = group.actionRows ?? [];
    this.startEditing(() => {
      const dialog = this.editDialog === true;
      this.focusFieldOnStart = !dialog;
      this.addRowRequested.emit({ rows, value: group.value, dialog });
    });
  }

  protected confirmEdit(): void {
    const row = this.activeEditRow();
    if (row !== null && this.canConfirm()) {
      this.editConfirmed.emit(row);
    }
  }

  protected discardEdit(): void {
    const row = this.activeEditRow();
    if (row !== null) {
      this.editDiscarded.emit(row);
    }
  }

  protected onRowKeydown(item: TableBodyItem<T>, event: KeyboardEvent): void {
    if (!item.editing || event.defaultPrevented || this.isFromGroupCell(event)) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.discardEdit();
      return;
    }
    const target = event.target as HTMLElement;
    const isField =
      target instanceof HTMLSelectElement ||
      target.getAttribute('role') === 'combobox' ||
      (target instanceof HTMLInputElement && !NO_FIELD_INPUT_TYPES.includes(target.type));
    const modified = event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;
    if (event.key === 'Enter' && isField && !modified) {
      event.preventDefault();
      this.confirmEdit();
    }
  }

  protected revealFocus(event: FocusEvent): void {
    const covered = this.tableRoot()?.nativeElement.classList.contains('columns-under-actions');
    const actions = this.tableElement()?.nativeElement.querySelector('thead .sticky-actions');
    const field = event.target as Element;
    if (!covered || !actions || field.closest('.sticky-actions')) {
      return;
    }
    const hidden =
      field.getBoundingClientRect().right +
      FOCUS_GAP_TO_ACTIONS -
      actions.getBoundingClientRect().left;
    if (hidden > 0) {
      const area = this.stickyHeader()
        ? tableScrollArea(this.host.nativeElement)
        : this.tableContainer()!.nativeElement;
      (area ?? this.document.scrollingElement)?.scrollBy({ left: hidden });
    }
  }

  protected answerDiscardQuestion(discard: boolean): void {
    const waiting = this.afterQuestion;
    if (waiting === null) {
      return;
    }
    this.afterQuestion = null;
    if (discard) {
      this.discardEdit();
      waiting.start();
      return;
    }
    waiting.keep?.();
    this.focusFirstField();
  }

  protected toggleColumnMenu(): void {
    if (this.columnMenuOpen()) {
      this.closeColumnMenu(false);
      return;
    }
    this.columnMenuOpen.set(true);
    this.document.addEventListener('mousedown', this.closeColumnMenuOnPressOutside);
    afterNextRender(
      () => {
        const panel = this.columnMenuPanel()?.nativeElement;
        if (!panel || !this.columnMenuOpen()) {
          return;
        }
        if (typeof panel.showPopover === 'function') {
          panel.showPopover();
        }
        this.followColumnMenu();
        panel.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected closeColumnMenu(refocus: boolean): void {
    this.stopFollowingColumnMenu();
    this.columnMenuOpen.set(false);
    this.columnDrag.set(null);
    this.columnMenuMessage.set('');
    if (refocus) {
      this.columnMenuButton()?.nativeElement.focus();
    }
  }

  protected onColumnMenuKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.columnMenuOpen()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.closeColumnMenu(true);
  }

  protected onColumnMenuFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.columnMenuRoot()?.nativeElement.contains(next)) {
      this.closeColumnMenu(false);
    }
  }

  protected toggleColumn(key: string, shown: boolean): void {
    this.columnStateChange.emit(toggleTableColumn(this.columnArrangement(), key, shown));
  }

  protected moveColumn(key: string, offset: -1 | 1): void {
    const next = moveTableColumn(this.columnArrangement(), key, offset);
    if (!next) {
      return;
    }
    this.announceColumnPlace(key, next);
    this.columnStateChange.emit(next);
    afterNextRender(() => this.focusMoveButton(key, offset < 0 ? 'up' : 'down'), {
      injector: this.injector,
    });
  }

  protected resetColumns(): void {
    this.columnMenuMessage.set('');
    this.columnStateChange.emit(null);
    afterNextRender(() => this.columnMenuPanel()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  protected onColumnDragStart(event: DragEvent, key: string): void {
    const row = (event.currentTarget as HTMLElement | null)?.closest('li');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', key);
      if (row) {
        event.dataTransfer.setDragImage(row, 12, 16);
      }
    }
    this.columnDrag.set({ key, over: null });
  }

  protected onColumnDragOver(event: DragEvent, entry: TableColumnMenuEntry): void {
    const drag = this.columnDrag();
    if (!drag || entry.fixed) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    if (drag.over !== entry.key) {
      this.columnDrag.set({ ...drag, over: entry.key });
    }
  }

  protected onColumnDrop(event: DragEvent, entry: TableColumnMenuEntry): void {
    const drag = this.columnDrag();
    if (!drag || entry.fixed) {
      return;
    }
    event.preventDefault();
    this.columnDrag.set(null);
    const next = dropTableColumn(this.columnArrangement(), drag.key, entry.key);
    if (next) {
      this.announceColumnPlace(drag.key, next);
      this.columnStateChange.emit(next);
    }
  }

  protected columnDropEdge(key: string): 'top' | 'bottom' | null {
    const drag = this.columnDrag();
    if (!drag || drag.over !== key || drag.key === key) {
      return null;
    }
    const { movable } = this.columnArrangement();
    return movable.indexOf(drag.key) < movable.indexOf(key) ? 'bottom' : 'top';
  }

  protected columnMoveLabel(text: string, entry: TableColumnMenuEntry): string {
    return fillTableLabel(text, { column: entry.label });
  }

  private readonly closeColumnMenuOnPressOutside = (event: MouseEvent): void => {
    if (!this.columnMenuRoot()?.nativeElement.contains(event.target as Node)) {
      this.closeColumnMenu(false);
    }
  };

  private followColumnMenu(): void {
    const place = (): void => this.placeColumnMenu();
    place();
    // Capture catches scrolling of any ancestor, not only the window
    this.document.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    const table = this.tableElement()?.nativeElement;
    let tableResizes: ResizeObserver | undefined;
    // jsdom has no ResizeObserver
    if (table && typeof ResizeObserver !== 'undefined') {
      tableResizes = new ResizeObserver(place);
      tableResizes.observe(table);
    }
    this.unfollowColumnMenu = () => {
      this.document.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      tableResizes?.disconnect();
    };
  }

  private placeColumnMenu(): void {
    const button = this.columnMenuButton()?.nativeElement;
    const panel = this.columnMenuPanel()?.nativeElement;
    if (!button || !panel) {
      return;
    }
    const placement = placeTableColumnMenu(
      button.getBoundingClientRect(),
      { width: panel.offsetWidth, height: panel.scrollHeight },
      { width: this.document.documentElement.clientWidth, height: window.innerHeight },
    );
    panel.style.top = `${placement.top}px`;
    panel.style.left = `${placement.left}px`;
    panel.style.maxHeight = `${placement.maxHeight}px`;
  }

  private stopFollowingColumnMenu(): void {
    this.unfollowColumnMenu?.();
    this.unfollowColumnMenu = null;
    this.document.removeEventListener('mousedown', this.closeColumnMenuOnPressOutside);
  }

  private announceColumnPlace(key: string, state: TableColumnState): void {
    const label = this.columns().find((column) => column.key === key)?.label ?? key;
    this.columnMenuMessage.set(
      fillTableLabel(this.columnMenuText().moved, {
        column: label,
        place: state.order.indexOf(key) + 1,
        count: state.order.length,
      }),
    );
  }

  private focusMoveButton(key: string, direction: 'up' | 'down'): void {
    const panel = this.columnMenuPanel()?.nativeElement;
    if (!panel) {
      return;
    }
    const moves = Array.from(panel.querySelectorAll<HTMLElement>('[data-move]')).filter(
      (move) => move.dataset['column'] === key,
    );
    const enabled = (move: HTMLElement | undefined): HTMLButtonElement | null => {
      const button = move?.querySelector('button');
      return button && !button.disabled ? button : null;
    };
    const target =
      enabled(moves.find((move) => move.dataset['move'] === direction)) ??
      moves.map(enabled).find((button) => button !== null);
    (target ?? panel).focus({ preventScroll: true });
  }

  private askDiscardQuestion(isOpen: boolean): void {
    const question = this.discardQuestion();
    const title = this.editText().question;
    const text = fillTableLabel(this.editText().questionText, { row: this.editRowName() });
    if (isOpen) {
      question?.title.set(title);
      question?.message.set(text);
    } else {
      question?.open(title, text);
    }
  }

  private isFromGroupCell(event: KeyboardEvent): boolean {
    const row = event.currentTarget as HTMLElement;
    const cell = Array.from(row.children).find((child) => child.contains(event.target as Node));
    return cell?.classList.contains('spans-group') ?? false;
  }

  private placeStickyActions(
    room: HTMLElement,
    area: HTMLElement | null,
    groupActions: HTMLElement | null,
  ): void {
    const root = this.tableRoot()?.nativeElement;
    const table = this.tableElement()?.nativeElement;
    if (!root || !table) {
      return;
    }
    const wider = room.scrollWidth > room.clientWidth + 1;
    root.classList.toggle('wider-than-box', wider);
    const corner = table.querySelector('thead .sticky-actions');
    const covered =
      wider &&
      corner !== null &&
      corner.getBoundingClientRect().right + 1 < table.getBoundingClientRect().right;
    const groupActionsWidth = `${groupActions?.getBoundingClientRect().width ?? 0}px`;
    const areaPadding = this.stickyHeader() && area ? getComputedStyle(area).paddingRight : '0px';
    root.classList.toggle('columns-under-actions', covered);
    setStyleProperty(root, '--l8c-table-group-actions-width', groupActionsWidth);
    setStyleProperty(root, '--l8c-table-area-padding', areaPadding);
  }

  private setEditDialog(dialog: boolean): void {
    if (dialog !== this.editDialog) {
      this.editDialog = dialog;
      this.editDialogChange.emit(dialog);
    }
  }

  private moveEditFocus(
    before: { key: string; isNew: boolean; group: string } | null,
    current: { key: string; isNew: boolean; group: string } | null,
  ): void {
    if (current !== null && this.focusFieldOnStart) {
      this.focusFieldOnStart = false;
      afterNextRender(() => this.focusFirstField(), { injector: this.injector });
    } else if (before !== null && current === null) {
      afterNextRender(() => this.focusEditStart(before), { injector: this.injector });
    }
  }

  private focusFirstField(
    row = this.tableElement()?.nativeElement.querySelector('tr.editing'),
  ): void {
    const candidates = row?.querySelectorAll<HTMLElement>(
      'input, select, textarea, button, [tabindex]',
    );
    Array.from(candidates ?? [])
      .find(
        (field) =>
          field.tabIndex >= 0 &&
          !(field as HTMLButtonElement).disabled &&
          !field.closest('.edit-slot'),
      )
      ?.focus();
  }

  private focusEditStart(before: { key: string; isNew: boolean; group: string }): void {
    const table = this.tableElement()?.nativeElement;
    const active = this.document.activeElement;
    if (!table || (active && active !== this.document.body && !table.contains(active))) {
      return;
    }
    const name = before.isNew ? 'add' : 'edit';
    const value = before.isNew ? before.group : before.key;
    const start = Array.from(table.querySelectorAll<HTMLElement>(`[data-${name}]`))
      .find((element) => element.dataset[name] === value)
      ?.querySelector('button');
    if (start) {
      start.focus();
    } else if (before.isNew) {
      this.focusFirstField(this.placeholderRowElement(table, before.group));
    }
  }

  private placeholderRowElement(table: HTMLElement, group: string): HTMLElement | null {
    const isPlaceholder = this.placeholderRow();
    if (!this.groupBy() || !isPlaceholder) {
      return null;
    }
    const index = this.displayData().findIndex(
      (row) => isPlaceholder(row) && this.groupKey(this.groupValueOf()(row)) === group,
    );
    return index < 0 ? null : table.querySelector<HTMLElement>(`tr[data-index="${index}"]`);
  }

  private sameRow(row: T, other: T): boolean {
    const id = (other as { id?: unknown } | null)?.id;
    return row === other || (id !== undefined && (row as { id?: unknown } | null)?.id === id);
  }

  private rowLabel(row: T): string {
    const rowName = this.rowName();
    if (rowName) {
      return rowName(row);
    }
    const first = this.shownColumns()[0];
    return first ? String(this.getValue(row, first) ?? '') : '';
  }

  private groupLabel(rows: readonly T[], value: unknown): string {
    const column = this.columns().find((entry) => entry.key === this.groupBy());
    const label = column && rows.length > 0 ? this.getValue(rows[0], column) : undefined;
    return String(label ?? value ?? '');
  }

  private clearColumnQuery(key: string): void {
    if (this.filterValues()[key]) {
      this.filterValues.update(({ [key]: _cleared, ...others }) => others);
      this.filterChanged.emit({ column: key, value: '' });
    }
    if ((this.sortState()[key] ?? 'none') !== 'none') {
      this.sortState.set({});
      this.sortChanged.emit({ column: key, direction: 'none' });
    }
  }
}
