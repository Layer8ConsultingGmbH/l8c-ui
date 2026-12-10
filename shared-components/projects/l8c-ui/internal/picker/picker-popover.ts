/** Space between the field and the panel, and to the viewport edges */
export const PANEL_GAP = 6;

/** Places `panel` below `anchor`, or above when there is more room, as wide as the anchor and inside the viewport */
export function positionPanel(anchor: HTMLElement, panel: HTMLElement): void {
  const field = anchor.getBoundingClientRect();
  panel.style.width = `${Math.round(field.width)}px`;
  const size = panel.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;

  const spaceBelow = viewportHeight - field.bottom - PANEL_GAP;
  const spaceAbove = field.top - PANEL_GAP;
  const above = size.height > spaceBelow && spaceAbove > spaceBelow;
  const top = above
    ? Math.max(PANEL_GAP, field.top - PANEL_GAP - size.height)
    : field.bottom + PANEL_GAP;
  const maxLeft = Math.max(PANEL_GAP, viewportWidth - size.width - PANEL_GAP);
  const left = Math.min(Math.max(PANEL_GAP, field.left), maxLeft);

  panel.style.top = `${Math.round(top)}px`;
  panel.style.left = `${Math.round(left)}px`;
  panel.dataset['placement'] = above ? 'above' : 'below';
}

/** Shows `panel` in the top layer at `anchor` and follows scroll and resize; returns the function that stops following */
export function showPanel(anchor: HTMLElement, panel: HTMLElement): () => void {
  if (typeof panel.showPopover === 'function') {
    try {
      panel.showPopover();
    } catch {
      // Already shown or not connected: the position below still applies
    }
  }
  positionPanel(anchor, panel);

  const follow = (): void => positionPanel(anchor, panel);
  // Capture catches scrolling of any ancestor, not only the window
  document.addEventListener('scroll', follow, true);
  window.addEventListener('resize', follow);
  return () => {
    document.removeEventListener('scroll', follow, true);
    window.removeEventListener('resize', follow);
  };
}
