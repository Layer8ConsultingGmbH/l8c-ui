/** Space between the field and the panel, and to the viewport edges */
export const PANEL_GAP = 6;

/** Heights in px of a panel whose content scrolls: `max` with its border, and `min` where neither side of the anchor has room for all of it */
export interface PanelHeightLimits {
  max: number;
  min: number;
}

/** Places `panel` below `anchor`, or above when there is more room, as wide as the anchor and inside the viewport, `edgeGap` px from its left and right edges and clear of a page scrollbar; `limits` set its `max-height` */
export function positionPanel(
  anchor: HTMLElement,
  panel: HTMLElement,
  limits?: PanelHeightLimits,
  edgeGap = PANEL_GAP,
): void {
  const field = anchor.getBoundingClientRect();
  panel.style.width = `${Math.round(field.width)}px`;
  const size = panel.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = anchor.ownerDocument.documentElement.clientWidth;

  const spaceBelow = viewportHeight - field.bottom - PANEL_GAP;
  const spaceAbove = field.top - PANEL_GAP;
  const needed = limits
    ? Math.min(limits.max, panel.scrollHeight + panel.offsetHeight - panel.clientHeight)
    : size.height;
  const above = needed > spaceBelow && spaceAbove > spaceBelow;
  let height = size.height;
  if (limits) {
    const room = Math.floor((above ? spaceAbove : spaceBelow) - PANEL_GAP);
    const maxHeight = needed <= room ? limits.max : Math.max(limits.min, room);
    panel.style.maxHeight = `${maxHeight}px`;
    height = Math.min(needed, maxHeight);
  }
  const top = above
    ? Math.max(PANEL_GAP, field.top - PANEL_GAP - height)
    : field.bottom + PANEL_GAP;
  const maxLeft = Math.max(edgeGap, viewportWidth - size.width - edgeGap);
  const left = Math.min(Math.max(edgeGap, field.left), maxLeft);

  panel.style.top = `${Math.round(top)}px`;
  panel.style.left = `${Math.round(left)}px`;
  panel.dataset['placement'] = above ? 'above' : 'below';
}

/** Shows `panel` in the top layer at `anchor` and follows scroll and resize; returns the function that stops following */
export function showPanel(
  anchor: HTMLElement,
  panel: HTMLElement,
  limits?: PanelHeightLimits,
  edgeGap?: number,
): () => void {
  if (typeof panel.showPopover === 'function') {
    try {
      panel.showPopover();
    } catch {
      // Already shown or not connected: the position below still applies
    }
  }
  positionPanel(anchor, panel, limits, edgeGap);

  const follow = (): void => positionPanel(anchor, panel, limits, edgeGap);
  // Capture catches scrolling of any ancestor, not only the window
  document.addEventListener('scroll', follow, true);
  window.addEventListener('resize', follow);
  return () => {
    document.removeEventListener('scroll', follow, true);
    window.removeEventListener('resize', follow);
  };
}
