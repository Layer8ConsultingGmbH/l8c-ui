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

/** The line under the row in editing: an error disables Confirm, a warning leaves it enabled */
export interface TableEditMessage {
  tone: 'error' | 'warning';
  text: string;
  /** Shows the line also in a new row that still equals its start values; Confirm stays off there. Default false */
  evenIfEmpty?: boolean;
}

export const TABLE_EDIT_MESSAGE_TONES: readonly TableEditMessage['tone'][] = ['error', 'warning'];

/** Texts of editing in place; `{row}` (the name of a row) and `{group}` are filled in */
export interface TableEditLabels {
  /** Title of the pencil. Default "Edit {row}" */
  edit: string;
  /** Title of the X. Default "Discard changes to {row}" */
  discard: string;
  /** Title of the plus. Default "Add a row to {group}" */
  add: string;
  /** The name of a new row. Default "new row in {group}" */
  newRow: string;
  /** Default "Confirm" */
  confirm: string;
  /** Accessible name of Confirm. Default "Confirm {row}" */
  confirmName: string;
  /** Default "Discard changes?" */
  question: string;
  /** Default "Your changes to {row} are not confirmed yet." */
  questionText: string;
  /** Default "Discard changes" */
  discardButton: string;
  /** Default "Keep editing" */
  keepButton: string;
  /** Read before an error. Default "Error" */
  error: string;
  /** Read before a warning. Default "Warning" */
  warning: string;
}

/** Edit was pressed on `row`; with `dialog` its fields do not fit, and the app opens its dialog instead */
export interface TableEditRowRequest<T = any> {
  row: T;
  dialog: boolean;
}

/** The plus of a group was pressed; with `dialog` the fields do not fit, and the app opens its dialog instead */
export interface TableAddRowRequest<T = any> {
  rows: T[];
  value: unknown;
  dialog: boolean;
}

/** Context of an `l8cTableEdit` template: the row in editing with the values typed so far */
export interface TableEditContext<T = any> {
  $implicit: T;
  row: T;
  /** The row is not in `data` yet */
  isNew: boolean;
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
