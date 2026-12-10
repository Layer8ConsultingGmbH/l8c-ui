import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StringInput, optionalOneOf, stringInput } from '@l8c/ui/internal';

/** Tone of a pill: status chips and the badges of `l8c-table` */
export type StatusTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error';

const TONES: readonly StatusTone[] = ['neutral', 'primary', 'success', 'warning', 'error'];
const toneTransform = optionalOneOf('l8c-status', 'tone', TONES);

/** Workflow statuses with their own `--status-*` colors */
export type WorkflowStatus =
  'draft' | 'ready' | 'open' | 'in-progress' | 'completed' | 'done' | 'archived';

const WORKFLOW_STATUSES: Record<string, WorkflowStatus> = {
  draft: 'draft',
  ready: 'ready',
  open: 'open',
  'in progress': 'in-progress',
  'in-progress': 'in-progress',
  completed: 'completed',
  done: 'done',
  archived: 'archived',
};

const STATUS_TONES: Record<string, StatusTone> = {
  ready: 'primary',
  scheduled: 'primary',
  open: 'primary',
  sent: 'primary',
  active: 'primary',
  completed: 'success',
  done: 'success',
  valid: 'success',
  approved: 'success',
  submitted: 'success',
  resubmitted: 'success',
  pending: 'warning',
  'in progress': 'warning',
  'in-progress': 'warning',
  review: 'warning',
  'in review': 'warning',
  'changes requested': 'warning',
  draft: 'neutral',
  archived: 'neutral',
  inactive: 'neutral',
  entfällt: 'neutral',
  closed: 'neutral',
  failed: 'error',
  error: 'error',
  overdue: 'error',
  expired: 'error',
};

/**
 * Status chip: a tone dot plus the status text. Workflow statuses take their
 * own `--status-*` colors, other known statuses a semantic tone, unknown
 * values are neutral.
 */
@Component({
  selector: 'l8c-status',
  template: `
    <span
      class="badge status-badge"
      [attr.data-tone]="workflowStatus() ? null : resolvedTone()"
      [attr.data-status]="workflowStatus()"
    >
      <span class="status-dot"></span>
      {{ status() }}
    </span>
  `,
  styleUrls: ['./status.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cStatusComponent {
  status = input.required<string, StringInput>({
    transform: stringInput('l8c-status', 'status', ''),
  });
  /** Overrides the mapping of the status to a tone */
  tone = input<StatusTone | null, StatusTone | null | undefined>(null, {
    transform: (value) => toneTransform(value) ?? null,
  });

  protected resolvedTone = computed<StatusTone>(
    () => this.tone() ?? STATUS_TONES[this.status().toLowerCase()] ?? 'neutral',
  );

  protected workflowStatus = computed<WorkflowStatus | null>(() =>
    this.tone() ? null : (WORKFLOW_STATUSES[this.status().toLowerCase()] ?? null),
  );
}
