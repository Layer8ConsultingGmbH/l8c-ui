import { IconName } from '@l8c/ui/display/icon';
import { StatusTone } from '@l8c/ui/feedback/status';

export type CellType = 'text' | 'number' | 'status' | 'action' | 'textCopy';

export type ColumnSort = 'none' | 'asc' | 'desc';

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
  /** Empty on an action column for the row actions: the column menu leaves them out and in place */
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
  /** Column menu: always shown and in place, listed with a lock; the `groupBy` column is always fixed */
  fixed?: boolean;
  /** Column menu: hidden until the person shows it; without `columnMenu` the column is shown */
  defaultHidden?: boolean;
}

/** The person's choice of columns in the column menu, as the app keeps it (column keys) */
export interface TableColumnState {
  /** The columns of the menu in the chosen order */
  order: string[];
  /** The columns the person hid */
  hidden: string[];
}

/** Texts of the column menu; `{column}`, `{place}` and `{count}` are filled in */
export interface TableColumnMenuLabels {
  /** Default "Columns" */
  button: string;
  /** Default "Show, hide and order columns" */
  buttonTitle: string;
  /** Default "Columns" */
  title: string;
  /** Default "Tick a column to show it. Drag a row by its handle or use the arrows to change the order." */
  hint: string;
  /** Default "Move {column} up" */
  moveUp: string;
  /** Default "Move {column} down" */
  moveDown: string;
  /** Read by screen readers after a move. Default "{column}: place {place} of {count}" */
  moved: string;
  /** Name of the lock of a fixed column. Default "Always shown" */
  fixed: string;
  /** Title and description of the only column shown besides the fixed ones. Default "At least one column stays visible" */
  lastShown: string;
  /** Default "Kept at your account, on every device." */
  note: string;
  /** Default "Reset columns" */
  reset: string;
}

/** Context of the `groupActions` template: the rows of the group and the value they share */
export interface TableGroupActionsContext<T = any> {
  $implicit: T[];
  rows: T[];
  value: unknown;
}

export interface PageableData<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}
