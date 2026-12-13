import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cPaginationComponent, PageChangeEvent } from '@l8c/ui/data/pagination';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cCheckboxComponent } from '@l8c/ui/forms/checkbox';
import { L8cIconComponent, IconName } from '@l8c/ui/display/icon';
import {
  arrayInput,
  booleanInput,
  cssLengthInput,
  optionalFunctionInput,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
  type BooleanInput,
  type CssLengthInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-table';
let nextId = 0;
const DEFAULT_SHOWING_ENTRIES_TEMPLATE = 'Showing {start} to {end} of {total} entries';

import type { StatusTone } from '@l8c/ui/feedback/status';

import {
  CellBadge,
  CellType,
  ColumnSort,
  PageableData,
  TableColumn,
  TableColumnMenuLabels,
  TableColumnState,
  TableGroupActionsContext,
} from './table.model';
import { TableRowGroup, groupTableRows } from './table-groups';
import {
  TABLE_COLUMN_MENU_LABELS,
  TableColumnMenuEntry,
  arrangeTableColumns,
  dropTableColumn,
  fillTableLabel,
  moveTableColumn,
  placeTableColumnMenu,
  tableColumnMenuEntries,
  toggleTableColumn,
} from './table-columns';

function toCssLength(value: number | string | undefined): string | undefined {
  return typeof value === 'number' ? `${value}px` : value;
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

function columnMenuLabelsInput(
  value: Partial<TableColumnMenuLabels> | null | undefined,
): Partial<TableColumnMenuLabels> | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPlainObject(value)) {
    warnInvalidInput(
      C,
      'columnMenuLabels',
      value,
      'expected an object of texts, using the defaults',
    );
    return null;
  }
  return value;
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
 * Data table with typed cells (text, number, status, copy, action), optional
 * sorting and filtering per column and optional pagination. With `groupBy`,
 * neighbouring rows with the same value share one group cell and one group action.
 * With `columnMenu`, people show, hide and order the columns; the app keeps their choice.
 */
@Component({
  selector: 'l8c-table',
  imports: [
    NgTemplateOutlet,
    L8cPaginationComponent,
    L8cButtonComponent,
    L8cCheckboxComponent,
    L8cIconComponent,
  ],
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cTableComponent<T = any> {
  columns = input.required<TableColumn[], readonly TableColumn[] | null | undefined>({
    transform: arrayInput(C, 'columns'),
  });
  data = input<T[], readonly T[] | null | undefined>([], { transform: arrayInput<T>(C, 'data') });
  striped = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'striped') });
  hoverable = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'hoverable', true) });
  bordered = input<boolean, BooleanInput>(true, { transform: booleanInput(C, 'bordered', true) });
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
  /** The header row stays at the top of the page's scroll area; not while the table scrolls sideways */
  stickyHeader = input<boolean, BooleanInput>(false, {
    transform: booleanInput(C, 'stickyHeader'),
  });
  /** Offset of the stuck header from the top of the scroll area, px number or CSS length */
  stickyTop = input<number | string, CssLengthInput>(0, {
    transform: cssLengthInput(C, 'stickyTop', 0),
  });
  /** The button "Columns" at the right end of the header row: people show, hide and order the columns */
  columnMenu = input<boolean, BooleanInput>(false, { transform: booleanInput(C, 'columnMenu') });
  /** The person's choice as the app keeps it; null: the default columns. Only with `columnMenu` */
  columnState = input<TableColumnState | null, TableColumnState | null | undefined>(null, {
    transform: columnStateInput,
  });
  /** Texts of the column menu; a missing text keeps its English default */
  columnMenuLabels = input<
    Partial<TableColumnMenuLabels> | null,
    Partial<TableColumnMenuLabels> | null | undefined
  >(null, { transform: columnMenuLabelsInput });

  rowClicked = output<T>();
  pageChanged = output<PageChangeEvent>();
  sortChanged = output<{ column: string; direction: ColumnSort }>();
  filterChanged = output<{ column: string; value: string }>();
  /** After every change in the column menu with the new state, after "Reset columns" with null */
  columnStateChange = output<TableColumnState | null>();

  @ContentChild('cellTemplate') cellTemplate?: TemplateRef<any>;
  @ContentChild('headerTemplate') headerTemplate?: TemplateRef<any>;
  protected readonly groupActionsTemplate =
    contentChild<TemplateRef<TableGroupActionsContext<T>>>('groupActions');

  private readonly tableContainer = viewChild<ElementRef<HTMLElement>>('tableContainer');
  private readonly tableElement = viewChild<ElementRef<HTMLElement>>('tableElement');
  private readonly columnMenuRoot = viewChild<ElementRef<HTMLElement>>('columnMenuRoot');
  private readonly columnMenuButton = viewChild<ElementRef<HTMLButtonElement>>('columnMenuButton');
  private readonly columnMenuPanel = viewChild<ElementRef<HTMLElement>>('columnMenuPanel');
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  protected sortState = signal<Record<string, ColumnSort>>({});
  protected filterValues = signal<Record<string, string>>({});

  displayData = computed<T[]>(() => {
    const pageable = this.pageableData();
    return pageable && Array.isArray(pageable.items) ? pageable.items : this.data();
  });

  private readonly sortedColumn = computed(() =>
    Object.keys(this.sortState()).find((key) => this.sortState()[key] !== 'none'),
  );

  protected readonly rowGroups = computed<TableRowGroup<T>[]>(() => {
    const groupBy = this.groupBy();
    if (!groupBy) {
      return [];
    }
    const valueOf = this.groupValue() ?? ((row: T) => (row as any)?.[groupBy]);
    const sortedColumn = this.sortedColumn();
    return groupTableRows(
      this.displayData(),
      valueOf,
      sortedColumn === undefined || sortedColumn === groupBy,
    );
  });

  protected readonly gridLines = computed(() => !!this.groupBy() || this.columnLines());

  protected readonly hasGroupActions = computed(
    () => !!this.groupBy() && !!this.groupActionsTemplate(),
  );

  protected readonly groupActionsJoinRowActions = computed(
    () => this.hasGroupActions() && this.columns().at(-1)?.cellType === 'action',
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

  protected readonly columnMenuPlace = computed<'actions' | 'group-actions' | 'own' | null>(() => {
    if (!this.columnMenu()) {
      return null;
    }
    if (this.columns().at(-1)?.cellType === 'action') {
      return 'actions';
    }
    return this.hasGroupActions() ? 'group-actions' : 'own';
  });

  protected readonly columnCount = computed(
    () =>
      this.shownColumns().length +
      (this.hasGroupActions() ? 1 : 0) +
      (this.columnMenuPlace() === 'own' ? 1 : 0),
  );

  protected readonly columnMenuEntries = computed(() =>
    tableColumnMenuEntries(this.columnArrangement(), this.columns()),
  );

  protected readonly columnMenuText = computed<TableColumnMenuLabels>(() => {
    const labels = { ...TABLE_COLUMN_MENU_LABELS };
    for (const [name, text] of Object.entries(this.columnMenuLabels() ?? {})) {
      if (name in labels && typeof text === 'string') {
        labels[name as keyof TableColumnMenuLabels] = text;
      }
    }
    return labels;
  });

  protected readonly columnMenuId = `l8c-table-columns-${nextId++}`;
  protected readonly columnMenuOpen = signal(false);
  protected readonly columnMenuMessage = signal('');
  protected readonly columnDrag = signal<{ key: string; over: string | null } | null>(null);
  private unfollowColumnMenu: (() => void) | null = null;
  private hiddenColumnsBefore: ReadonlySet<string> = new Set();

  protected readonly groupActionsColumnWidth = computed(
    () => toCssLength(this.groupActionsWidth()) ?? '1px',
  );

  private readonly wide = signal(false);

  protected readonly headerSticks = computed(() => this.stickyHeader() && !this.wide());

  protected readonly headerTop = computed(() =>
    this.headerSticks() ? toCssLength(this.stickyTop()) : undefined,
  );

  constructor() {
    effect((onCleanup) => {
      const container = this.tableContainer()?.nativeElement;
      const table = this.tableElement()?.nativeElement;
      // jsdom has no ResizeObserver; the table then counts as fitting its width
      if (!this.stickyHeader() || !container || !table || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() =>
        this.wide.set(table.offsetWidth > container.clientWidth + 1),
      );
      observer.observe(container);
      observer.observe(table);
      onCleanup(() => observer.disconnect());
    });
    effect(() => {
      const hidden = this.columnArrangement().hidden;
      const newlyHidden = [...hidden].filter((key) => !this.hiddenColumnsBefore.has(key));
      this.hiddenColumnsBefore = hidden;
      untracked(() => newlyHidden.forEach((key) => this.clearColumnQuery(key)));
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

  protected trackGroup(group: TableRowGroup<T>): any {
    return this.trackByFn(group.start, group.rows[0]);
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
