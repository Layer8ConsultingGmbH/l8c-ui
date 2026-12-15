import { SelectOption } from './select.model';

/** Letters typed within this many ms form one prefix */
export const SELECT_TYPE_AHEAD_MS = 1000;

/** Letters typed into the open list and the time in ms of the last one */
export interface SelectTypedText {
  text: string;
  at: number;
}

/** The entries of the list: the options, after the placeholder as an empty first entry when the field is optional and no option is empty */
export function selectEntries(
  options: readonly SelectOption[],
  placeholder: string,
  required: boolean,
): SelectOption[] {
  const offersPlaceholder =
    !required && placeholder !== '' && !options.some((option) => option.value === '');
  return offersPlaceholder ? [{ value: '', label: placeholder }, ...options] : [...options];
}

/** The first entry after `from` in direction `step` that is not disabled; -1 when there is none */
export function nextEnabledEntry(
  entries: readonly SelectOption[],
  from: number,
  step: 1 | -1,
): number {
  for (let index = from + step; index >= 0 && index < entries.length; index += step) {
    if (!entries[index].disabled) {
      return index;
    }
  }
  return -1;
}

/** The typed text after `key` at `now` (ms): within SELECT_TYPE_AHEAD_MS of the last letter it extends the text */
export function typeAhead(previous: SelectTypedText, key: string, now: number): SelectTypedText {
  const kept = now - previous.at < SELECT_TYPE_AHEAD_MS ? previous.text : '';
  return { text: kept + key.toLocaleLowerCase(), at: now };
}

/** The entry `text` makes active: the next enabled one whose label starts with it, from the active one on; a repeated letter moves on to the next entry with it. -1 when none matches */
export function typedEntry(entries: readonly SelectOption[], active: number, text: string): number {
  const repeated = [...text].every((letter) => letter === text[0]);
  const prefix = repeated ? text[0] : text;
  const from = repeated ? active + 1 : Math.max(active, 0);
  for (let offset = 0; offset < entries.length; offset++) {
    const index = (from + offset) % entries.length;
    const entry = entries[index];
    if (!entry.disabled && String(entry.label).trim().toLocaleLowerCase().startsWith(prefix)) {
      return index;
    }
  }
  return -1;
}

/** The `scrollTop` of a list that shows `item` inside its edges with `margin` px to spare; the current one when it does */
export function scrollTopToReveal(
  list: Pick<DOMRect, 'top' | 'bottom'>,
  item: Pick<DOMRect, 'top' | 'bottom'>,
  scrollTop: number,
  margin: number,
): number {
  if (item.top < list.top + margin) {
    return scrollTop - (list.top + margin - item.top);
  }
  if (item.bottom > list.bottom - margin) {
    return scrollTop + item.bottom - (list.bottom - margin);
  }
  return scrollTop;
}
