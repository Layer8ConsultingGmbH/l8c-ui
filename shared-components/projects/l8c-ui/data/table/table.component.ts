import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  TemplateRef,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cPaginationComponent, PageChangeEvent } from '@l8c/ui/data/pagination';
import { L8cButtonComponent } from '@l8c/ui/actions/button';
import { L8cIconComponent, IconName } from '@l8c/ui/data/icon';
import {
  arrayInput,
  booleanInput,
  stringInput,
  type BooleanInput,
  type StringInput,
} from '@l8c/ui/internal';

const C = 'l8c-table';
const DEFAULT_SHOWING_ENTRIES_TEMPLATE = 'Showing {start} to {end} of {total} entries';

export type CellType = 'text' | 'number' | 'status' | 'action' | 'textCopy';
export type ColumnSort = 'none' | 'asc' | 'desc';
import type { StatusTone } from '@l8c/ui/feedback/status';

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

/** Small pill rendered after a text cell value */
export interface CellBadge {
  label: string;
  icon?: IconName;
  /** Shown as a tooltip */
  title?: string;
  /** Defaults to neutral */
  tone?: StatusTone;
}

export interface TableColumn {
  key: string;
  label: string;
  subtitle?: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  formatter?: (value: any) => string;
  cellType?: CellType;
  sortable?: boolean;
  filterable?: boolean;
  /** Muted icon before the value of a text cell */
  icon?: (row: any) => IconName | null;
  /** Tooltip of the cell icon */
  iconLabel?: (row: any) => string;
  /** Pill after the value of a text cell */
  badge?: (row: any) => CellBadge | null;
  /** Renders the value of a text cell as a toned pill; null renders plain text for that row */
  valueTone?: (row: any) => StatusTone | null;
}

export interface PageableData<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

/**
 * Data table with typed cells (text, number, status, copy, action), optional
 * sorting and filtering per column and optional pagination.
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

  rowClicked = output<T>();
  pageChanged = output<PageChangeEvent>();
  sortChanged = output<{ column: string; direction: ColumnSort }>();
  filterChanged = output<{ column: string; value: string }>();

  @ContentChild('cellTemplate') cellTemplate?: TemplateRef<any>;
  @ContentChild('headerTemplate') headerTemplate?: TemplateRef<any>;

  protected sortState = signal<Record<string, ColumnSort>>({});
  protected filterValues = signal<Record<string, string>>({});

  displayData = computed<T[]>(() => {
    const pageable = this.pageableData();
    return pageable && Array.isArray(pageable.items) ? pageable.items : this.data();
  });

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
}
