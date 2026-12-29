import { WorkspaceLayout } from '../components/WorkspaceLayout';
import type { MenuLink } from '../dataloader/Sidebar';
import { useBiomarkerAccess } from './useBiomarkerAccess';
import { createDoctorService } from './DoctorService';
import { getPatientStatus, type PatientRecord } from './patients';

const getLinks = (patients: PatientRecord[], canSeeBiomarkers: boolean): MenuLink[] => [
  { to: '/doctor', label: 'Overview', icon: 'overview', end: true },
  {
    to: '/doctor/patients',
    label: 'Patients',
    icon: 'participants',
    count: patients.filter((patient) => getPatientStatus(patient) === 'toReview').length,
  },
  ...(canSeeBiomarkers
    ? [{ to: '/doctor/biomarkers', label: 'Biomarkers', icon: 'flask' } as const]
    : []),
];

export function DoctorLayout() {
  const canSeeBiomarkers = useBiomarkerAccess();
  return (
    <WorkspaceLayout
      title="Doctor workspace"
      menuLabel="Doctor"
      getLinks={(patients: PatientRecord[]) => getLinks(patients, canSeeBiomarkers)}
      recordsPath="/doctor/patients"
      createService={createDoctorService}
    />
  );
}
