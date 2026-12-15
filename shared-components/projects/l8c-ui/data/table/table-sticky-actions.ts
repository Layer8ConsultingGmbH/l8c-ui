/** The nearest ancestor that scrolls the element, as `position: sticky` finds it; null for the viewport */
export function tableScrollArea(element: Element): HTMLElement | null {
  const body = element.ownerDocument.body;
  for (let area = element.parentElement; area && area !== body; area = area.parentElement) {
    const overflow = getComputedStyle(area).overflowX;
    if (overflow !== 'visible' && overflow !== 'clip') {
      return area;
    }
  }
  return null;
}
