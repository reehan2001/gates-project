import { StatusLabel } from '../dataloader/StatusLabel';
import { getPatientStatus, patientStatusLabels, type PatientRecord } from './patients';

const tones = { toReview: 'waiting', withDataLoader: 'neutral', diagnosed: 'good' } as const;

export function PatientStatusLabel({ patient }: { patient: PatientRecord }) {
  const status = getPatientStatus(patient);
  return <StatusLabel tone={tones[status]}>{patientStatusLabels[status]}</StatusLabel>;
}
