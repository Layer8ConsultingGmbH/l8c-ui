import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  ElementRef,
  TemplateRef,
  computed,
  contentChild,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cPaginationComponent, PageChangeEvent } from '@l8c/ui/data/pagination';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cIconComponent, IconName } from '@l8c/ui/display/icon';
import {
  arrayInput,
  booleanInput,
  cssLengthInput,
  optionalFunctionInput,
  optionalStringInput,
  stringInput,
  type BooleanInput,
  type CssLengthInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-table';
const DEFAULT_SHOWING_ENTRIES_TEMPLATE = 'Showing {start} to {end} of {total} entries';

import type { StatusTone } from '@l8c/ui/feedback/status';

import {
  CellBadge,
  CellType,
  ColumnSort,
  PageableData,
  TableColumn,
  TableGroupActionsContext,
} from './table.model';
import { TableRowGroup, groupTableRows } from './table-groups';

function toCssLength(value: number | string | undefined): string | undefined {
  return typeof value === 'number' ? `${value}px` : value;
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
 */
@Component({
  selector: 'l8c-table',
  imports: [NgTemplateOutlet, L8cPaginationComponent, L8cButtonComponent, L8cIconComponent],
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

  rowClicked = output<T>();
  pageChanged = output<PageChangeEvent>();
  sortChanged = output<{ column: string; direction: ColumnSort }>();
  filterChanged = output<{ column: string; value: string }>();

  @ContentChild('cellTemplate') cellTemplate?: TemplateRef<any>;
  @ContentChild('headerTemplate') headerTemplate?: TemplateRef<any>;
  protected readonly groupActionsTemplate =
    contentChild<TemplateRef<TableGroupActionsContext<T>>>('groupActions');

  private readonly tableContainer = viewChild<ElementRef<HTMLElement>>('tableContainer');
  private readonly tableElement = viewChild<ElementRef<HTMLElement>>('tableElement');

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

  protected readonly columnCount = computed(
    () => this.columns().length + (this.hasGroupActions() ? 1 : 0),
  );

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
}
