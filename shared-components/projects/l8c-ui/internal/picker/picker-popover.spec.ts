import { PANEL_GAP, positionPanel, showPanel } from './picker-popover';

describe('picker popover', () => {
  let anchor: HTMLElement;
  let panel: HTMLElement;

  function rect(element: HTMLElement, box: Partial<DOMRect>): void {
    const full = { top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, ...box };
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      ...full,
      x: full.left,
      y: full.top,
      toJSON: () => full,
    } as DOMRect);
  }

  beforeEach(() => {
    anchor = document.createElement('button');
    panel = document.createElement('div');
    document.body.append(anchor, panel);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1200);
  });

  afterEach(() => {
    anchor.remove();
    panel.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('places the panel below the field, aligned to its left edge', () => {
    rect(anchor, { top: 100, bottom: 136, left: 200, width: 260 });
    rect(panel, { width: 284, height: 320 });

    positionPanel(anchor, panel);

    expect(panel.style.top).toBe(`${136 + PANEL_GAP}px`);
    expect(panel.style.left).toBe('200px');
    expect(panel.dataset['placement']).toBe('below');
  });

  it('gives the panel the width of the field', () => {
    rect(anchor, { top: 100, bottom: 136, left: 200, width: 259.6 });
    rect(panel, { width: 260, height: 320 });

    positionPanel(anchor, panel);

    expect(panel.style.width).toBe('260px');
  });

  it('flips above the field when there is not enough room below but more above', () => {
    rect(anchor, { top: 600, bottom: 636, left: 200, width: 260 });
    rect(panel, { width: 284, height: 320 });

    positionPanel(anchor, panel);

    expect(panel.style.top).toBe(`${600 - PANEL_GAP - 320}px`);
    expect(panel.dataset['placement']).toBe('above');
  });

  it('stays below when neither side has room but below has more', () => {
    rect(anchor, { top: 300, bottom: 336, left: 200, width: 260 });
    rect(panel, { width: 284, height: 600 });

    positionPanel(anchor, panel);

    expect(panel.dataset['placement']).toBe('below');
  });

  it.each([
    {
      name: 'moves a panel at the right edge left into the viewport',
      from: 1100,
      edgeGap: undefined,
      left: 1200 - 284 - PANEL_GAP,
    },
    {
      name: 'keeps a panel at the left edge inside the viewport',
      from: -40,
      edgeGap: undefined,
      left: PANEL_GAP,
    },
    {
      name: 'keeps the given space to the right edge',
      from: 1100,
      edgeGap: 4,
      left: 1200 - 284 - 4,
    },
    { name: 'keeps the given space to the left edge', from: -40, edgeGap: 4, left: 4 },
  ])('$name', ({ from, edgeGap, left }) => {
    rect(anchor, { top: 100, bottom: 136, left: from, width: 80 });
    rect(panel, { width: 284, height: 320 });

    positionPanel(anchor, panel, undefined, edgeGap);

    expect(panel.style.left).toBe(`${left}px`);
  });

  it('ends a panel at the right edge clear of the vertical scrollbar of the page', () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1200);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1185);
    rect(anchor, { top: 100, bottom: 136, left: 1100, width: 80 });
    rect(panel, { width: 200, height: 320 });

    positionPanel(anchor, panel, undefined, 4);

    expect(panel.style.left).toBe(`${1185 - 200 - 4}px`);
  });

  describe('with height limits', () => {
    const limits = { max: 320, min: 120 };

    function content(height: number): void {
      Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: height - 2 });
      Object.defineProperty(panel, 'offsetHeight', { configurable: true, value: height });
      Object.defineProperty(panel, 'clientHeight', { configurable: true, value: height - 2 });
    }

    it.each([
      {
        name: 'keeps the limit where the content fits below',
        viewport: 800,
        field: { top: 100, bottom: 136 },
        height: 200,
        placement: 'below',
        top: 136 + PANEL_GAP,
        maxHeight: 320,
      },
      {
        name: 'opens above with the limited height of a long content where there is more room',
        viewport: 800,
        field: { top: 600, bottom: 636 },
        height: 1000,
        placement: 'above',
        top: 600 - PANEL_GAP - 320,
        maxHeight: 320,
      },
      {
        name: 'fits the room of the larger side where neither side has room for the limit',
        viewport: 300,
        field: { top: 140, bottom: 176 },
        height: 1000,
        placement: 'above',
        top: PANEL_GAP,
        maxHeight: 140 - 2 * PANEL_GAP,
      },
      {
        name: 'keeps the least height in a very small viewport',
        viewport: 250,
        field: { top: 100, bottom: 136 },
        height: 1000,
        placement: 'below',
        top: 136 + PANEL_GAP,
        maxHeight: 120,
      },
    ])('$name', ({ viewport, field, height, placement, top, maxHeight }) => {
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(viewport);
      rect(anchor, { ...field, left: 200, width: 120 });
      rect(panel, { width: 200, height: Math.min(height, 320) });
      content(height);

      positionPanel(anchor, panel, limits);

      expect(panel.dataset['placement']).toBe(placement);
      expect(panel.style.top).toBe(`${top}px`);
      expect(panel.style.maxHeight).toBe(`${maxHeight}px`);
    });

    it('measures the content of the part that scrolls when it is not the panel', () => {
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(400);
      const scroller = document.createElement('ul');
      panel.append(scroller);
      rect(anchor, { top: 100, bottom: 136, left: 200, width: 120 });
      rect(panel, { width: 200, height: 220 });
      content(220);
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 400 });
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 120 });

      positionPanel(anchor, panel, { min: 120 }, undefined, scroller);

      expect(panel.style.maxHeight).toBe(`${400 - 136 - 2 * PANEL_GAP}px`);
    });

    it.each([
      {
        name: 'sets no height without a max where the content fits',
        height: 500,
        maxHeight: '',
        top: 136 + PANEL_GAP,
      },
      {
        name: 'takes the room of the larger side without a max where the content does not fit',
        height: 1000,
        maxHeight: `${800 - 136 - 2 * PANEL_GAP}px`,
        top: 136 + PANEL_GAP,
      },
    ])('$name', ({ height, maxHeight, top }) => {
      rect(anchor, { top: 100, bottom: 136, left: 200, width: 120 });
      rect(panel, { width: 200, height: Math.min(height, 800) });
      content(height);

      positionPanel(anchor, panel, { min: 120 });

      expect(panel.style.maxHeight).toBe(maxHeight);
      expect(panel.style.top).toBe(`${top}px`);
    });

    it('sets no height without limits', () => {
      rect(anchor, { top: 100, bottom: 136, left: 200, width: 260 });
      rect(panel, { width: 284, height: 320 });

      positionPanel(anchor, panel);

      expect(panel.style.maxHeight).toBe('');
    });
  });

  it('shows the popover when the browser supports it and tolerates a failure', () => {
    const show = vi.fn();
    (panel as HTMLElement & { showPopover: () => void }).showPopover = show;
    rect(anchor, { top: 100, bottom: 136, left: 200, width: 260 });
    rect(panel, { width: 284, height: 320 });

    const stop = showPanel(anchor, panel);
    expect(show).toHaveBeenCalledTimes(1);
    expect(panel.style.top).toBe(`${136 + PANEL_GAP}px`);
    stop();

    show.mockImplementation(() => {
      throw new Error('InvalidStateError');
    });
    expect(() => showPanel(anchor, panel)()).not.toThrow();
  });

  it('follows its anchor in every frame until stopped, also when no scroll or resize moved it', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    rect(anchor, { top: 100, bottom: 136, left: 200, width: 260 });
    rect(panel, { width: 284, height: 320 });
    const stop = showPanel(anchor, panel);

    rect(anchor, { top: 160, bottom: 196, left: 200, width: 260 });
    vi.advanceTimersToNextFrame();
    expect(panel.style.top).toBe(`${196 + PANEL_GAP}px`);

    stop();
    rect(anchor, { top: 0, bottom: 36, left: 200, width: 260 });
    vi.advanceTimersToNextFrame();
    expect(panel.style.top).toBe(`${196 + PANEL_GAP}px`);
  });
});
