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
