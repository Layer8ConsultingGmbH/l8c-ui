export interface TableRowGroup<T> {
  value: unknown;
  rows: T[];
  firstRowIndex: number;
  rowsForGroupAction: T[] | null;
}

/** Unmerged, every row is a group of its own, and the first row of each value gets the action */
export function groupTableRows<T>(
  rows: readonly T[],
  valueOf: (row: T) => unknown,
  merged: boolean,
): TableRowGroup<T>[] {
  if (merged) {
    const groups: TableRowGroup<T>[] = [];
    rows.forEach((row, index) => {
      const value = valueOf(row);
      const last = groups.at(-1);
      if (last && last.value === value) {
        last.rows.push(row);
        return;
      }
      const groupRows = [row];
      groups.push({ value, rows: groupRows, firstRowIndex: index, rowsForGroupAction: groupRows });
    });
    return groups;
  }
  const rowsByValue = new Map<unknown, T[]>();
  return rows.map((row, index) => {
    const value = valueOf(row);
    const earlier = rowsByValue.get(value);
    if (earlier) {
      earlier.push(row);
      return { value, rows: [row], firstRowIndex: index, rowsForGroupAction: null };
    }
    const rowsForGroupAction = [row];
    rowsByValue.set(value, rowsForGroupAction);
    return { value, rows: [row], firstRowIndex: index, rowsForGroupAction };
  });
}
