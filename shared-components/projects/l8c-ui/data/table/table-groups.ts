export interface TableRowGroup<T> {
  value: unknown;
  rows: T[];
  /** Index of the first row of the group in the shown rows */
  start: number;
  /** The rows the group action gets; null leaves the group action cell empty */
  actionRows: T[] | null;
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
      groups.push({ value, rows: groupRows, start: index, actionRows: groupRows });
    });
    return groups;
  }
  const rowsByValue = new Map<unknown, T[]>();
  return rows.map((row, index) => {
    const value = valueOf(row);
    const earlier = rowsByValue.get(value);
    if (earlier) {
      earlier.push(row);
      return { value, rows: [row], start: index, actionRows: null };
    }
    const actionRows = [row];
    rowsByValue.set(value, actionRows);
    return { value, rows: [row], start: index, actionRows };
  });
}
