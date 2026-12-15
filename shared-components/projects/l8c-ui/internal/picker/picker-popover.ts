/** Space between the field and the panel, and to the viewport edges */
export const PANEL_GAP = 6;

/** Heights in px of a panel whose content scrolls: `max` with its border, none for a panel as high as its content, and `min` where neither side of the anchor has room for all of it */
export interface PanelHeightLimits {
  max?: number;
  min: number;
}

/** Places `panel` below `anchor`, or above when there is more room, as wide as the anchor and inside the viewport, `edgeGap` px from its left and right edges and clear of a page scrollbar; `limits` set its `max-height` by the content of `scroller`, the panel or the part of it that scrolls */
export function positionPanel(
  anchor: HTMLElement,
  panel: HTMLElement,
  limits?: PanelHeightLimits,
  edgeGap = PANEL_GAP,
  scroller: HTMLElement = panel,
): void {
  const field = anchor.getBoundingClientRect();
  panel.style.width = `${Math.round(field.width)}px`;
  const size = panel.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = anchor.ownerDocument.documentElement.clientWidth;

  const spaceBelow = viewportHeight - field.bottom - PANEL_GAP;
  const spaceAbove = field.top - PANEL_GAP;
  const full = panel.offsetHeight + scroller.scrollHeight - scroller.clientHeight;
  const needed = limits ? Math.min(limits.max ?? full, full) : size.height;
  const above = needed > spaceBelow && spaceAbove > spaceBelow;
  let height = size.height;
  if (limits) {
    const room = Math.floor((above ? spaceAbove : spaceBelow) - PANEL_GAP);
    const maxHeight = needed <= room ? limits.max : Math.max(limits.min, room);
    panel.style.maxHeight = maxHeight === undefined ? '' : `${maxHeight}px`;
    height = Math.min(needed, maxHeight ?? needed);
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

/** Shows `panel` in the top layer at `anchor` and places it again in every frame, so it follows scrolling, a resized window and content that moves the anchor; returns the function that stops following */
export function showPanel(
  anchor: HTMLElement,
  panel: HTMLElement,
  limits?: PanelHeightLimits,
  edgeGap?: number,
  scroller?: HTMLElement,
): () => void {
  if (typeof panel.showPopover === 'function') {
    try {
      panel.showPopover();
    } catch {
      // Already shown or not connected: the position below still applies
    }
  }

  let frame = 0;
  const follow = (): void => {
    positionPanel(anchor, panel, limits, edgeGap, scroller);
    frame = requestAnimationFrame(follow);
  };
  follow();
  return () => cancelAnimationFrame(frame);
}
