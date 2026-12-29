import { useOutletContext } from 'react-router';
import type { WorkspaceContext } from '../components/WorkspaceLayout';
import type { DoctorService } from './DoctorService';
import type { PatientRecord } from './patients';

export type DoctorContext = WorkspaceContext<PatientRecord, DoctorService>;

/** Use it only in pages inside DoctorLayout. */
export function useDoctor(): DoctorContext {
  return useOutletContext<DoctorContext>();
}
