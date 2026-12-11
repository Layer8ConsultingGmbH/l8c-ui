/** What the item row shows for the width it has */
export interface NavigationBarFit {
  maxVisibleItems: number;
  showLabel: boolean;
  showCount: boolean;
  showJumpLabel: boolean;
}

/**
 * Widths of the parts of the item row in px, each with its margins and the gap
 * to its neighbour. Measured from the rendered row: a number button grows with
 * the digit count, and the labels differ per language.
 */
export interface NavigationBarMetrics {
  rowWidth: number;
  /** Previous and next together */
  arrows: number;
  /** The jump block without its label and the count */
  jump: number;
  jumpLabel: number;
  label: number;
  count: number;
  /** One number button */
  item: number;
  /** One "…" button */
  ellipsis: number;
}

export type NavigationBarPartWidths = Omit<NavigationBarMetrics, 'rowWidth'>;

/** Widths used until the row has been rendered and measured */
export const ASSUMED_PART_WIDTHS: NavigationBarPartWidths = {
  arrows: 68,
  jump: 90,
  jumpLabel: 48,
  label: 70,
  count: 46,
  item: 34,
  ellipsis: 24,
};

export const ASSUMED_ROW_WIDTH = 1200;

/** Kept free so the row does not sit on the wrap threshold, where one pixel of resizing tips it over */
const SLACK = 24;

const MIN_ITEMS = 3;

/** Extra room a row needs before it shows more again, so slow resizing does not flip it back and forth */
const GROW_MARGIN = 40;

/**
 * As long as three numbers fit next to everything else, only the number count
 * shrinks. Below that the jump label, then the count, then the label drop, and
 * the room they free buys back the three numbers, never more: otherwise a
 * narrower row could show more numbers than a wider one.
 */
export function fitNavigationBar(
  metrics: NavigationBarMetrics,
  maxItems: number,
): NavigationBarFit {
  const max = Math.max(1, maxItems);
  const min = Math.min(MIN_ITEMS, max);
  const itemsFor = (fit: NavigationBarFit): number => {
    // Room for both "…" buttons: they come and go with the active item, which does not resize the row
    const room =
      metrics.rowWidth -
      SLACK -
      metrics.arrows -
      metrics.jump -
      2 * metrics.ellipsis -
      (fit.showJumpLabel ? metrics.jumpLabel : 0) -
      (fit.showLabel ? metrics.label : 0) -
      (fit.showCount ? metrics.count : 0);
    return Math.floor(room / Math.max(1, metrics.item));
  };

  const fit: NavigationBarFit = {
    maxVisibleItems: max,
    showLabel: true,
    showCount: true,
    showJumpLabel: true,
  };

  const roomy = itemsFor(fit);
  if (roomy >= min) {
    fit.maxVisibleItems = Math.min(max, roomy);
    return fit;
  }

  for (const drop of ['showJumpLabel', 'showCount', 'showLabel'] as const) {
    fit[drop] = false;
    if (itemsFor(fit) >= min) {
      break;
    }
  }

  fit.maxVisibleItems = Math.max(1, Math.min(min, itemsFor(fit)));
  return fit;
}

function showsMore(candidate: NavigationBarFit, reference: NavigationBarFit): boolean {
  return (
    candidate.maxVisibleItems > reference.maxVisibleItems ||
    (candidate.showLabel && !reference.showLabel) ||
    (candidate.showCount && !reference.showCount) ||
    (candidate.showJumpLabel && !reference.showJumpLabel)
  );
}

/** Shrinking is taken at once; growing back only once the row would show more even with GROW_MARGIN less */
export function acceptsMeasurement(
  current: NavigationBarFit,
  measured: NavigationBarMetrics,
  maxItems: number,
): boolean {
  if (!showsMore(fitNavigationBar(measured, maxItems), current)) {
    return true;
  }
  const stricter = fitNavigationBar(
    { ...measured, rowWidth: measured.rowWidth - GROW_MARGIN },
    maxItems,
  );
  return showsMore(stricter, current);
}

function outerWidth(element: Element | null): number {
  if (!(element instanceof HTMLElement) || element.offsetWidth === 0) {
    return 0;
  }
  const style = getComputedStyle(element);
  return (
    element.offsetWidth + (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0)
  );
}

function gapOf(element: Element | null): number {
  const gap = element ? parseFloat(getComputedStyle(element).columnGap) : 0;
  return isNaN(gap) ? 0 : gap;
}

/** Reads the part widths out of the rendered item row; a part that is hidden keeps its last known width */
export function measureNavigationRow(
  row: HTMLElement,
  known: NavigationBarPartWidths,
): NavigationBarMetrics {
  const rowGap = gapOf(row);
  const itemsGap = gapOf(row.querySelector('.navigation-items'));
  const jumpBlock = row.querySelector('.jump-to');
  const jumpGap = gapOf(jumpBlock);

  const steps = Array.from(row.querySelectorAll(':scope > .step-button')).map(outerWidth);
  const arrows =
    steps.length === 2 && steps.every((width) => width > 0)
      ? steps[0] + steps[1] + 2 * rowGap
      : known.arrows;

  const jumpLabelWidth = outerWidth(row.querySelector('.jump-label'));
  const jumpLabel = jumpLabelWidth > 0 ? jumpLabelWidth + jumpGap : known.jumpLabel;
  const countWidth = outerWidth(row.querySelector('.navigation-count'));
  const count = countWidth > 0 ? countWidth + jumpGap : known.count;
  const jumpWidth = outerWidth(jumpBlock);
  const jump =
    jumpWidth > 0
      ? jumpWidth + rowGap - (jumpLabelWidth > 0 ? jumpLabel : 0) - (countWidth > 0 ? count : 0)
      : known.jump;

  const labelWidth = outerWidth(row.querySelector('.navigation-label'));
  const label = labelWidth > 0 ? labelWidth + rowGap : known.label;

  // The widest, not the first: a button grows past its min-width with three digits
  const itemWidth = Math.max(0, ...Array.from(row.querySelectorAll('.nav-item')).map(outerWidth));
  const item = itemWidth > 0 ? itemWidth + itemsGap : known.item;
  const ellipsisWidth = outerWidth(row.querySelector('.nav-ellipsis'));
  const ellipsis = ellipsisWidth > 0 ? ellipsisWidth + itemsGap : known.ellipsis;

  return { rowWidth: row.clientWidth, arrows, jump, jumpLabel, label, count, item, ellipsis };
}
