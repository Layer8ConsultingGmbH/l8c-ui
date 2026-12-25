export interface NavigationBarFit {
  maxVisibleItems: number;
  showLabel: boolean;
  showCount: boolean;
  showJumpLabel: boolean;
}

/** Widths in px, each with its margins and the gap to its neighbour */
export interface NavigationBarMetrics {
  rowWidth: number;
  stepButtons: number;
  jumpControls: number;
  jumpLabel: number;
  label: number;
  count: number;
  item: number;
  ellipsis: number;
}

export type NavigationBarPartWidths = Omit<NavigationBarMetrics, 'rowWidth'>;

export const ASSUMED_PART_WIDTHS: NavigationBarPartWidths = {
  stepButtons: 136,
  jumpControls: 90,
  jumpLabel: 48,
  label: 70,
  count: 46,
  item: 34,
  ellipsis: 24,
};

export const ASSUMED_ROW_WIDTH = 1200;

const RESERVE_BEFORE_WRAP = 24;

const MIN_ITEMS = 3;

const EXTRA_ROOM_TO_GROW = 40;

/** Dropping labels buys back at most MIN_ITEMS numbers, so a narrower row never shows more */
export function fitNavigationBar(
  metrics: NavigationBarMetrics,
  maxItems: number,
): NavigationBarFit {
  const max = Math.max(1, maxItems);
  const min = Math.min(MIN_ITEMS, max);
  const itemsFor = (fit: NavigationBarFit): number => {
    const room =
      metrics.rowWidth -
      RESERVE_BEFORE_WRAP -
      metrics.stepButtons -
      metrics.jumpControls -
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

/** Shrinks at once, grows only when the row shows more even with EXTRA_ROOM_TO_GROW less */
export function acceptsMeasurement(
  current: NavigationBarFit,
  measured: NavigationBarMetrics,
  maxItems: number,
): boolean {
  if (!showsMore(fitNavigationBar(measured, maxItems), current)) {
    return true;
  }
  const stricter = fitNavigationBar(
    { ...measured, rowWidth: measured.rowWidth - EXTRA_ROOM_TO_GROW },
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

/** A part that is not rendered keeps its last known width */
export function measureNavigationRow(
  row: HTMLElement,
  known: NavigationBarPartWidths,
): NavigationBarMetrics {
  const rowGap = gapOf(row);
  const itemsGap = gapOf(row.querySelector('.navigation-items'));
  const jumpBlock = row.querySelector('.jump-to');
  const jumpGap = gapOf(jumpBlock);

  const stepButtonWidth = outerWidth(row.querySelector(':scope > .step-button'));
  const stepButtons = stepButtonWidth > 0 ? 4 * (stepButtonWidth + rowGap) : known.stepButtons;

  const jumpLabelWidth = outerWidth(row.querySelector('.jump-label'));
  const jumpLabel = jumpLabelWidth > 0 ? jumpLabelWidth + jumpGap : known.jumpLabel;
  const countWidth = outerWidth(row.querySelector(':not(.navigation-items) > .navigation-count'));
  const count = countWidth > 0 ? countWidth + jumpGap : known.count;
  const jumpTextWidth = (jumpLabelWidth > 0 ? jumpLabel : 0) + (countWidth > 0 ? count : 0);
  const jumpBlockWidth = outerWidth(jumpBlock);
  const jumpControls =
    jumpBlockWidth > 0 ? jumpBlockWidth + rowGap - jumpTextWidth : known.jumpControls;

  const labelWidth = outerWidth(row.querySelector('.navigation-label'));
  const label = labelWidth > 0 ? labelWidth + rowGap : known.label;

  const itemWidths = Array.from(row.querySelectorAll('.nav-item')).map(outerWidth);
  const widestItemWidth = Math.max(0, ...itemWidths);
  const item = widestItemWidth > 0 ? widestItemWidth + itemsGap : known.item;
  const ellipsisWidth = outerWidth(row.querySelector('.nav-ellipsis'));
  const ellipsis = ellipsisWidth > 0 ? ellipsisWidth + itemsGap : known.ellipsis;

  return {
    rowWidth: row.clientWidth,
    stepButtons,
    jumpControls,
    jumpLabel,
    label,
    count,
    item,
    ellipsis,
  };
}
