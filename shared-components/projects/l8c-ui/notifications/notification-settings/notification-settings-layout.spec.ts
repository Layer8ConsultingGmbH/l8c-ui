import {
  notificationSettingsInnerWidth,
  notificationSettingsStacked,
  notificationSettingsTableWidth,
} from './notification-settings-layout';

describe('notification settings layout', () => {
  it.each([
    { channels: 1, width: 312 },
    { channels: 2, width: 424 },
    { channels: 3, width: 536 },
  ])('needs $width px for the table with $channels channels', ({ channels, width }) => {
    expect(notificationSettingsTableWidth(channels)).toBe(width);
  });

  it.each([
    { name: 'shows blocks below the table width', layout: 'auto', width: 311, stacked: true },
    { name: 'keeps the table at the table width', layout: 'auto', width: 312, stacked: false },
    {
      name: 'keeps the table while there is no width to measure',
      layout: 'auto',
      width: 0,
      stacked: false,
    },
    {
      name: 'keeps a forced table below the table width',
      layout: 'table',
      width: 100,
      stacked: false,
    },
    {
      name: 'keeps forced blocks above the table width',
      layout: 'stacked',
      width: 2000,
      stacked: true,
    },
  ] as const)('$name', ({ layout, width, stacked }) => {
    expect(notificationSettingsStacked(layout, width, 1)).toBe(stacked);
  });

  describe('inner width', () => {
    let element: HTMLElement;

    beforeEach(() => {
      element = document.createElement('div');
      document.body.appendChild(element);
    });

    afterEach(() => element.remove());

    it('takes the layout width less borders and padding', () => {
      element.style.border = '2px solid';
      element.style.padding = '0 10px 0 6px';
      Object.defineProperty(element, 'offsetWidth', { value: 300 });

      expect(notificationSettingsInnerWidth(element)).toBe(280);
    });
  });
});
