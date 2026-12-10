const COLUMNS = 3;

/** `move` shifts the cursor by cells, `page` shows the grid before or after, `pick` takes the cursor cell */
export type OptionGridKeyAction =
  { kind: 'move'; by: number } | { kind: 'page'; by: 1 | -1 } | { kind: 'pick' };

/** What `key` does in a grid of three columns whose cursor is cell `index` of `count`; null for any other key */
export function optionGridKeyAction(
  key: string,
  index: number,
  count: number,
): OptionGridKeyAction | null {
  switch (key) {
    case 'ArrowLeft':
      return { kind: 'move', by: -1 };
    case 'ArrowRight':
      return { kind: 'move', by: 1 };
    case 'ArrowUp':
      return { kind: 'move', by: -COLUMNS };
    case 'ArrowDown':
      return { kind: 'move', by: COLUMNS };
    case 'Home':
      return { kind: 'move', by: 0 - index };
    case 'End':
      return { kind: 'move', by: count - 1 - index };
    case 'PageUp':
      return { kind: 'page', by: -1 };
    case 'PageDown':
      return { kind: 'page', by: 1 };
    case 'Enter':
    case ' ':
      return { kind: 'pick' };
    default:
      return null;
  }
}
