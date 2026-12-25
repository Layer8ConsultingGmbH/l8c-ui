import {
  ASSUMED_PART_WIDTHS,
  acceptsMeasurement,
  fitNavigationBar,
  measureNavigationRow,
  type NavigationBarMetrics,
} from './navigation-bar-fit';

const forWidth = (rowWidth: number, maxItems = 10) =>
  fitNavigationBar({ ...ASSUMED_PART_WIDTHS, rowWidth }, maxItems);

const withWidth = (rowWidth: number): NavigationBarMetrics => ({
  ...ASSUMED_PART_WIDTHS,
  rowWidth,
});

describe('fitNavigationBar', () => {
  it('should show everything on a wide row', () => {
    expect(forWidth(1600)).toEqual({
      maxVisibleItems: 10,
      showLabel: true,
      showCount: true,
      showJumpLabel: true,
    });
  });

  it('should reduce the numbers before dropping anything', () => {
    const fit = forWidth(700);

    expect(fit.maxVisibleItems).toBeLessThan(10);
    expect(fit.maxVisibleItems).toBeGreaterThanOrEqual(3);
    expect([fit.showJumpLabel, fit.showCount, fit.showLabel]).toEqual([true, true, true]);
  });

  it('should drop the jump label, then the count, then the label once three numbers no longer fit', () => {
    expect(forWidth(550)).toMatchObject({ showJumpLabel: false, showCount: true, showLabel: true });
    expect(forWidth(490)).toMatchObject({
      showJumpLabel: false,
      showCount: false,
      showLabel: true,
    });
    expect(forWidth(430)).toMatchObject({
      showJumpLabel: false,
      showCount: false,
      showLabel: false,
    });
  });

  it('should keep the labels while all of fewer than three allowed numbers fit', () => {
    expect(forWidth(550, 2)).toEqual({
      maxVisibleItems: 2,
      showLabel: true,
      showCount: true,
      showJumpLabel: true,
    });
  });

  it('should always leave at least one number and never more than maxItems', () => {
    for (let width = 0; width <= 3000; width += 10) {
      const fit = forWidth(width);
      expect(fit.maxVisibleItems).toBeGreaterThanOrEqual(1);
      expect(fit.maxVisibleItems).toBeLessThanOrEqual(10);
    }
  });

  it('should never show more as the row gets narrower', () => {
    let previous = forWidth(3000).maxVisibleItems;
    for (let width = 3000; width >= 0; width -= 10) {
      const current = forWidth(width).maxVisibleItems;
      expect(current).toBeLessThanOrEqual(previous);
      previous = current;
    }
  });

  it('should use the measured widths instead of the assumed ones', () => {
    const wideItems = fitNavigationBar({ ...withWidth(1000), item: 96 }, 10);
    const narrowItems = fitNavigationBar({ ...withWidth(1000), item: 24 }, 10);

    expect(wideItems.maxVisibleItems).toBeLessThan(narrowItems.maxVisibleItems);
  });

  it('should keep a reserve so the row does not sit on the wrap threshold', () => {
    const metrics = withWidth(800);
    const fit = fitNavigationBar(metrics, 10);
    const used =
      metrics.stepButtons +
      metrics.jumpControls +
      2 * metrics.ellipsis +
      metrics.jumpLabel +
      metrics.label +
      metrics.count +
      fit.maxVisibleItems * metrics.item;

    expect(used).toBeLessThan(metrics.rowWidth);
  });
});

describe('acceptsMeasurement', () => {
  it('should take a narrower row at once', () => {
    expect(acceptsMeasurement(forWidth(1600), withWidth(480), 10)).toBe(true);
  });

  it('should show more again only once the row is clearly wider than the threshold', () => {
    const narrow = forWidth(550);

    expect(acceptsMeasurement(narrow, withWidth(570), 10)).toBe(false);
    expect(acceptsMeasurement(narrow, withWidth(610), 10)).toBe(true);
  });

  it('should show more numbers again on a much wider row', () => {
    expect(acceptsMeasurement(forWidth(500), withWidth(1600), 10)).toBe(true);
  });
});

describe('measureNavigationRow', () => {
  const labelWithMargin =
    '<span class="navigation-label" style="margin-right: 4px">Questions</span>';
  let row: HTMLElement;

  beforeEach(() => {
    row = document.createElement('div');
    document.body.appendChild(row);
  });

  afterEach(() => row.remove());

  function measure(html: string, offsetWidth?: number): NavigationBarMetrics {
    row.innerHTML = html;
    if (offsetWidth !== undefined) {
      Object.defineProperty(row.firstElementChild, 'offsetWidth', { value: offsetWidth });
    }
    return measureNavigationRow(row, ASSUMED_PART_WIDTHS);
  }

  it('should not take the count between the arrows for the one next to the jump field', () => {
    const betweenArrows = '<span class="navigation-count">0 / 0</span>';
    row.innerHTML = `<div class="navigation-items">${betweenArrows}</div>`;
    Object.defineProperty(row.querySelector('.navigation-count'), 'offsetWidth', { value: 30 });

    expect(measureNavigationRow(row, ASSUMED_PART_WIDTHS).count).toBe(ASSUMED_PART_WIDTHS.count);
  });

  it('should keep the known widths of parts it cannot measure', () => {
    Object.defineProperty(row, 'clientWidth', { value: 640 });

    expect(measure('<span class="navigation-label">Questions</span>')).toEqual(withWidth(640));
  });

  it.each([
    {
      name: 'should keep the known width of a part that has margins but no width',
      html: labelWithMargin,
      offsetWidth: undefined,
      part: 'label' as const,
      width: ASSUMED_PART_WIDTHS.label,
    },
    {
      name: 'should count a rendered part with its margins',
      html: labelWithMargin,
      offsetWidth: 60,
      part: 'label' as const,
      width: 64,
    },
    {
      name: 'should reserve four step buttons from the one it measures',
      html: '<button class="step-button"></button>',
      offsetWidth: 28,
      part: 'stepButtons' as const,
      width: 112,
    },
  ])('$name', ({ html, offsetWidth, part, width }) => {
    expect(measure(html, offsetWidth)[part]).toBe(width);
  });
});
