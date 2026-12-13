import { TableEditLabels } from './table.model';
import { TableRowGroup } from './table-groups';

export const TABLE_EDIT_LABELS: TableEditLabels = {
  edit: 'Edit {row}',
  discard: 'Discard changes to {row}',
  add: 'Add a row to {group}',
  newRow: 'new row in {group}',
  confirm: 'Confirm',
  confirmName: 'Confirm {row}',
  question: 'Discard changes?',
  questionText: 'Your changes to {row} are not confirmed yet.',
  discardButton: 'Discard changes',
  keepButton: 'Keep editing',
  error: 'Error',
  warning: 'Warning',
};

/** Least width of a column without a width in a table with fixed column widths */
export const TABLE_EDIT_COLUMN_MIN_WIDTH = 80;

/** A row of the body: a row of `data`, the new row in editing or the message line under the row in editing */
export interface TableBodyItem<T> {
  row: T;
  /** Index of the row in the shown rows; null for the new row and the message line */
  index: number | null;
  editing: boolean;
  message: boolean;
}

/** The rows of one `tbody` of a grouped table, or of the whole body without `groupBy` (group null) */
export interface TableBodyPart<T> {
  group: TableRowGroup<T> | null;
  items: TableBodyItem<T>[];
}

/** The row in editing as the body places it */
export interface TableRowInEditing<T> {
  /** The row of `data` that is edited; undefined for a new row */
  original: T | undefined;
  row: T;
  groupValue: unknown;
  showsMessage: boolean;
}

/** Same values in both rows, compared key by key */
export function sameTableRowValues(a: object, b: object): boolean {
  const first = a as Record<string, unknown>;
  const second = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(first), ...Object.keys(second)]);
  return [...keys].every((key) => Object.is(first[key], second[key]));
}

/**
 * Where a new row goes: at the end of the last group of its value, after the row with the group
 * action of its value while the groups are dissolved, else into a group of its own at the end
 */
export function newTableRowPlace<T>(
  groups: readonly TableRowGroup<T>[],
  value: unknown,
  merged: boolean,
): { index: number; joinsGroup: boolean } {
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (group.value !== value) {
      continue;
    }
    if (merged) {
      return { index, joinsGroup: true };
    }
    if (group.actionRows) {
      return { index: index + 1, joinsGroup: false };
    }
  }
  return { index: groups.length, joinsGroup: false };
}

/** The body by `tbody`: the rows, the new row in editing and the message line under the row in editing */
export function tableBodyParts<T>(
  rows: readonly T[],
  groups: readonly TableRowGroup<T>[] | null,
  editing: TableRowInEditing<T> | null,
  merged: boolean,
): TableBodyPart<T>[] {
  const item = (row: T, index: number): TableBodyItem<T> => ({
    row,
    index,
    editing: editing !== null && row === editing.original,
    message: false,
  });
  const parts: TableBodyPart<T>[] = groups
    ? groups.map((group) => ({
        group,
        items: group.rows.map((row, offset) => item(row, group.start + offset)),
      }))
    : rows.length > 0
      ? [{ group: null, items: rows.map(item) }]
      : [];
  if (!editing) {
    return parts;
  }
  if (editing.original === undefined) {
    const added: TableBodyItem<T> = {
      row: editing.row,
      index: null,
      editing: true,
      message: false,
    };
    if (!groups && parts[0]) {
      parts[0].items.push(added);
    } else if (!groups) {
      parts.push({ group: null, items: [added] });
    } else {
      const place = newTableRowPlace(groups, editing.groupValue, merged);
      if (place.joinsGroup) {
        parts[place.index].items.push(added);
      } else {
        const group = { value: editing.groupValue, rows: [], start: rows.length, actionRows: null };
        parts.splice(place.index, 0, { group, items: [added] });
      }
    }
  }
  if (editing.showsMessage) {
    for (const part of parts) {
      const at = part.items.findIndex((entry) => entry.editing);
      if (at >= 0) {
        const line = { row: part.items[at].row, index: null, editing: false, message: true };
        part.items.splice(at + 1, 0, line);
      }
    }
  }
  return parts;
}

/** The cells of the message line: one per run of columns that no cell of the group spans already */
export function tableMessageRuns(spanned: readonly boolean[]): { first: number; span: number }[] {
  const runs: { first: number; span: number }[] = [];
  spanned.forEach((isSpanned, slot) => {
    const last = runs.at(-1);
    if (isSpanned) {
      return;
    }
    if (last && last.first + last.span === slot) {
      last.span += 1;
    } else {
      runs.push({ first: slot, span: 1 });
    }
  });
  return runs;
}

/** Pixels of a column width for the least width of the table: a px length or a number, else `fallback` */
export function tableColumnPixels(width: number | string | undefined, fallback: number): number {
  if (typeof width === 'number') {
    return width;
  }
  const match = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/.exec(width ?? '');
  return match ? Number(match[1]) : fallback;
}
