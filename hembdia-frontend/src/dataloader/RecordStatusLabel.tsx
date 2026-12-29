import { getStatus, statusLabels, type ParticipantRecord, type RecordStatus } from './records';
import { StatusLabel } from './StatusLabel';

const tones = {
  returned: 'bad',
  hasErrors: 'bad',
  incomplete: 'waiting',
  ready: 'good',
  submitted: 'neutral',
} as const satisfies Record<RecordStatus, string>;

export function RecordStatusLabel({ record }: { record: ParticipantRecord }) {
  const status = getStatus(record);
  return <StatusLabel tone={tones[status]}>{statusLabels[status]}</StatusLabel>;
}
