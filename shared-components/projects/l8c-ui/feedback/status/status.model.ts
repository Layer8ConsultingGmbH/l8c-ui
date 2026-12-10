/** Tone of a pill: status chips and the badges of `l8c-table` */
export type StatusTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error';

/** Workflow statuses with their own `--status-*` colors */
export type WorkflowStatus =
  'draft' | 'ready' | 'open' | 'in-progress' | 'completed' | 'done' | 'archived';
