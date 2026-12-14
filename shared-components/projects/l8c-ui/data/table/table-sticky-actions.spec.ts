import { tableScrollArea } from './table-sticky-actions';

describe('tableScrollArea', () => {
  const nest = (...overflows: string[]): HTMLElement[] => {
    const chain = overflows.map((overflow) => {
      const element = document.createElement('div');
      element.style.overflowX = overflow;
      return element;
    });
    chain.reduce((parent, child) => parent.appendChild(child), document.body);
    return chain;
  };

  afterEach(() => {
    document.body.replaceChildren();
    document.body.style.overflowX = '';
  });

  it.each(['auto', 'scroll', 'hidden'])(
    'should find the nearest ancestor with overflow %s, as position: sticky does',
    (overflow) => {
      const [, area, , element] = nest('auto', overflow, 'visible', 'visible');

      expect(tableScrollArea(element)).toBe(area);
    },
  );

  it('should pass over an ancestor that clips without scrolling', () => {
    const [area, , element] = nest('auto', 'clip', 'visible');

    expect(tableScrollArea(element)).toBe(area);
  });

  it('should give null for the viewport when no ancestor below the body scrolls', () => {
    document.body.style.overflowX = 'auto';
    const [, element] = nest('visible', 'visible');

    expect(tableScrollArea(element)).toBeNull();
  });
});
