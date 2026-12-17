import { NotificationSettingsLayout } from './notification-settings.model';

const EVENT_COLUMN_MIN_WIDTH = 200;
const CHANNEL_COLUMN_WIDTH = 112;

/** Width in px the table needs: 200 for the event column and 112 per channel */
export function notificationSettingsTableWidth(channelCount: number): number {
  return EVENT_COLUMN_MIN_WIDTH + CHANNEL_COLUMN_WIDTH * channelCount;
}

/** Whether blocks replace the table; with `auto` a width of 0 (not shown yet) keeps the table */
export function notificationSettingsStacked(
  layout: NotificationSettingsLayout,
  width: number,
  channelCount: number,
): boolean {
  if (layout !== 'auto') {
    return layout === 'stacked';
  }
  return width > 0 && width < notificationSettingsTableWidth(channelCount);
}

/** Layout width less borders and padding, so a scrollbar inside the element does not change it */
export function notificationSettingsInnerWidth(element: HTMLElement): number {
  const style = getComputedStyle(element);
  const edges = [
    style.borderLeftWidth,
    style.borderRightWidth,
    style.paddingLeft,
    style.paddingRight,
  ].reduce((sum, length) => sum + (parseFloat(length) || 0), 0);
  return element.offsetWidth - edges;
}
