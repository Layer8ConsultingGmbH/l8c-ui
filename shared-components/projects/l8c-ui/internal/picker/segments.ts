/** Stands in for a segment nobody filled in; "00" would read as an entered zero */
export const EMPTY_SEGMENT = '--';

/** Digits a segment can hold, derived from its maximum */
export function segmentDigits(max: readonly number[]): number[] {
  return max.map((value) => String(value).length);
}

/** A finished segment reads as "06", never as a lone "6" */
export function padSegment(text: string): string {
  return text === '' ? text : text.padStart(2, '0');
}

/** Fills the segments from `index` on with `digits`, overflow moves on; all texts but the one to focus are padded */
export function applySegmentDigits(
  current: readonly string[],
  max: readonly number[],
  index: number,
  digits: string,
): { texts: string[]; focusIndex: number } {
  const digitsOf = segmentDigits(max);
  const count = max.length;
  const texts = [...current];
  texts[index] = '';
  let cursor = index;
  let text = '';

  for (const digit of digits) {
    const candidate = text + digit;
    if (candidate.length > digitsOf[cursor] || Number(candidate) > max[cursor]) {
      cursor += 1;
      if (cursor >= count) {
        break;
      }
      text = digit;
    } else {
      text = candidate;
    }
    texts[cursor] = text;
  }

  const isFull =
    cursor >= count || text.length === digitsOf[cursor] || Number(text + '0') > max[cursor];
  const focusIndex = isFull ? Math.min(cursor + 1, count - 1) : cursor;

  return {
    texts: texts.map((value, position) => (position === focusIndex ? value : padSegment(value))),
    focusIndex,
  };
}

/** Handles ":", arrow keys and Backspace between segments and swallows non-digits; returns the segment to focus or null */
export function segmentKeydown(event: KeyboardEvent, index: number): number | null {
  const element = event.target as HTMLInputElement;
  const atStart = element.selectionStart === 0 && element.selectionEnd === 0;
  const atEnd = element.selectionStart === element.value.length;

  if (event.key === ':') {
    event.preventDefault();
    return index + 1;
  }
  if (event.key === 'ArrowLeft' && atStart) {
    event.preventDefault();
    return index - 1;
  }
  if (event.key === 'ArrowRight' && atEnd) {
    event.preventDefault();
    return index + 1;
  }
  if (event.key === 'Backspace' && element.value === '') {
    event.preventDefault();
    return index - 1;
  }
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !/\d/.test(event.key)) {
    event.preventDefault();
  }
  return null;
}

/** The digits of a paste, or an empty string when there are none */
export function pastedDigits(event: ClipboardEvent): string {
  event.preventDefault();
  return event.clipboardData?.getData('text').replace(/\D/g, '') ?? '';
}

/** Puts the caret at the end of a segment */
export function focusSegment(element: HTMLInputElement | undefined): void {
  if (!element) {
    return;
  }
  element.focus();
  element.setSelectionRange(element.value.length, element.value.length);
}
