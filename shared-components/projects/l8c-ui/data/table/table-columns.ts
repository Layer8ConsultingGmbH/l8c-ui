import { TableColumn, TableColumnMenuLabels, TableColumnState } from './table.model';

export const TABLE_COLUMN_MENU_LABELS: TableColumnMenuLabels = {
  button: 'Columns',
  buttonTitle: 'Show, hide and order columns',
  title: 'Columns',
  hint: 'Tick a column to show it. Drag a row by its handle or use the arrows to change the order.',
  moveUp: 'Move {column} up',
  moveDown: 'Move {column} down',
  moved: '{column}: place {place} of {count}',
  fixed: 'Always shown',
  lastShown: 'At least one column stays visible',
  note: 'Kept at your account, on every device.',
  reset: 'Reset columns',
};

export interface TableColumnArrangement {
  /** Every column key in the order of the table, hidden columns and the row actions included */
  order: string[];
  hidden: ReadonlySet<string>;
  fixed: ReadonlySet<string>;
  /** The columns the person can hide and move, in the order of the table */
  movable: string[];
  /** The rows of the menu: every column but the row actions, in the order of the table */
  listed: string[];
  isDefault: boolean;
}

export interface TableColumnMenuEntry {
  key: string;
  label: string;
  fixed: boolean;
  shown: boolean;
  /** The only column shown besides the fixed ones: its checkbox is off */
  lastShown: boolean;
  first: boolean;
  last: boolean;
}

export interface TableColumnMenuPlacement {
  top: number;
  left: number;
  maxHeight: number;
}

/** An action column without a title holds the row actions: the menu leaves it out and in place */
export function isTableRowActions(column: TableColumn): boolean {
  return column.cellType === 'action' && String(column.label ?? '').trim() === '';
}

/** The columns as the person chose them; without the menu every column, in the order of `columns` */
export function arrangeTableColumns(
  columns: readonly TableColumn[],
  state: TableColumnState | null,
  groupBy: string | undefined,
  menu: boolean,
): TableColumnArrangement {
  const keys = columns.map((column) => column.key);
  const listedKeys = new Set(
    columns.filter((column) => !isTableRowActions(column)).map((column) => column.key),
  );
  const fixed = new Set(
    columns
      .filter((column) => listedKeys.has(column.key) && (column.fixed || column.key === groupBy))
      .map((column) => column.key),
  );
  const free = new Set([...listedKeys].filter((key) => !fixed.has(key)));
  if (!menu) {
    return {
      order: keys,
      hidden: new Set(),
      fixed,
      movable: keys.filter((key) => free.has(key)),
      listed: keys.filter((key) => listedKeys.has(key)),
      isDefault: true,
    };
  }

  const saved = (state?.order ?? []).filter(
    (key, index, all) => free.has(key) && all.indexOf(key) === index,
  );
  let next = 0;
  const order = keys.map((key) => (free.has(key) && saved.includes(key) ? saved[next++] : key));
  const movable = order.filter((key) => free.has(key));

  const startHidden = columns
    .filter((column) => column.defaultHidden && free.has(column.key))
    .map((column) => column.key);
  if (startHidden.length > 0 && startHidden.length === free.size) {
    startHidden.shift();
  }
  const hidden = new Set((state?.hidden ?? []).filter((key) => free.has(key)));
  startHidden.filter((key) => !saved.includes(key)).forEach((key) => hidden.add(key));
  if (movable.length > 0 && movable.every((key) => hidden.has(key))) {
    hidden.delete(movable[0]);
  }

  const isDefault =
    order.every((key, index) => key === keys[index]) &&
    hidden.size === startHidden.length &&
    startHidden.every((key) => hidden.has(key));
  return {
    order,
    hidden,
    fixed,
    movable,
    listed: order.filter((key) => listedKeys.has(key)),
    isDefault,
  };
}

/** The rows of the column menu with the label of each column */
export function tableColumnMenuEntries(
  arrangement: TableColumnArrangement,
  columns: readonly TableColumn[],
): TableColumnMenuEntry[] {
  const { hidden, fixed, movable } = arrangement;
  const shownMovable = movable.filter((key) => !hidden.has(key)).length;
  return arrangement.listed.map((key) => {
    const isFixed = fixed.has(key);
    const shown = !hidden.has(key);
    const place = movable.indexOf(key);
    return {
      key,
      label: columns.find((column) => column.key === key)?.label ?? key,
      fixed: isFixed,
      shown,
      lastShown: !isFixed && shown && shownMovable === 1,
      first: place === 0,
      last: place === movable.length - 1,
    };
  });
}

function stateOf(
  arrangement: TableColumnArrangement,
  order: string[],
  hidden: ReadonlySet<string>,
): TableColumnState {
  const listed = new Set(arrangement.listed);
  const menuOrder = order.filter((key) => listed.has(key));
  return { order: menuOrder, hidden: menuOrder.filter((key) => hidden.has(key)) };
}

function withMovable(arrangement: TableColumnArrangement, movable: string[]): string[] {
  const free = new Set(arrangement.movable);
  let next = 0;
  return arrangement.order.map((key) => (free.has(key) ? movable[next++] : key));
}

export function toggleTableColumn(
  arrangement: TableColumnArrangement,
  key: string,
  shown: boolean,
): TableColumnState {
  const hidden = new Set(arrangement.hidden);
  if (shown) {
    hidden.delete(key);
  } else if (arrangement.movable.includes(key)) {
    hidden.add(key);
  }
  return stateOf(arrangement, arrangement.order, hidden);
}

/** Swaps the column with its movable neighbour; null when there is none */
export function moveTableColumn(
  arrangement: TableColumnArrangement,
  key: string,
  offset: -1 | 1,
): TableColumnState | null {
  const movable = [...arrangement.movable];
  const from = movable.indexOf(key);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= movable.length) {
    return null;
  }
  [movable[from], movable[to]] = [movable[to], movable[from]];
  return stateOf(arrangement, withMovable(arrangement, movable), arrangement.hidden);
}

/** The column takes the place of the target, which moves one place towards where the column came from */
export function dropTableColumn(
  arrangement: TableColumnArrangement,
  key: string,
  target: string,
): TableColumnState | null {
  const { movable } = arrangement;
  if (key === target || !movable.includes(key) || !movable.includes(target)) {
    return null;
  }
  const next = movable.filter((other) => other !== key);
  next.splice(movable.indexOf(target), 0, key);
  return stateOf(arrangement, withMovable(arrangement, next), arrangement.hidden);
}

/** Replaces `{name}` with the value of `name`; unknown names stay as they are */
export function fillTableLabel(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/** Right-aligned below the button, or above when there is more room, kept inside the viewport */
export function placeTableColumnMenu(
  button: { top: number; bottom: number; right: number },
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
): TableColumnMenuPlacement {
  const gap = 6;
  const edge = 8;
  const below = viewport.height - button.bottom - gap - edge;
  const above = button.top - gap - edge;
  const upwards = panel.height > below && above > below;
  const maxHeight = Math.floor(Math.max(160, upwards ? above : below));
  return {
    top: Math.round(
      upwards
        ? Math.max(edge, button.top - gap - Math.min(panel.height, maxHeight))
        : button.bottom + gap,
    ),
    left: Math.round(
      Math.max(edge, Math.min(button.right - panel.width, viewport.width - panel.width - edge)),
    ),
    maxHeight,
  };
}
