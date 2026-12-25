import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import { oneOf } from '@l8c/ui/internal';

import { NOTICE_TONES, type NoticeTone } from './notice.model';

/** A hint that stays on the page: a decorative icon, the projected text and a tone. */
@Component({
  selector: 'l8c-notice',
  imports: [L8cIconComponent],
  templateUrl: './notice.component.html',
  styleUrls: ['./notice.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'tone()' },
})
export class L8cNoticeComponent {
  /** `info` explains, `warning` asks for an action or names a consequence */
  tone = input<NoticeTone, NoticeTone | null | undefined>('info', {
    transform: oneOf('l8c-notice', 'tone', NOTICE_TONES, 'info'),
  });
}
