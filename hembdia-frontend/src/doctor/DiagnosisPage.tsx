import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useParams } from 'react-router';
import { checkFields } from '../dataloader/fields';
import { Page } from '../dataloader/Page';
import { PageCard } from '../dataloader/PageCard';
import { diagnosisGroups } from './diagnosisForm';
import { DoctorForm } from './DoctorForm';
import { KeyFacts } from './KeyFacts';
import { useDoctor } from './useDoctor';

export function DiagnosisPage() {
  const { studyId } = useParams();
  const { records, run } = useDoctor();
  const patient = records.find((item) => item.studyId === studyId);

  if (!patient || patient.submission !== 'submitted') {
    return (
      <Page title="Diagnosis not open">
        <Typography>
          {patient
            ? 'The Data Loader is correcting this record. You can diagnose after that.'
            : 'Check the study ID and try again.'}
        </Typography>
        <Link component={RouterLink} to="/doctor/patients">
          Back to patients
        </Link>
      </Page>
    );
  }
  const { diagnosis } = patient;

  return (
    <DoctorForm
      key={patient.studyId}
      title="Diagnosis"
      studyId={patient.studyId}
      groups={diagnosisGroups}
      saved={diagnosis && { complete: diagnosis.saved === 'complete', values: diagnosis.values }}
      check={(values) => checkFields(diagnosisGroups, values)}
      allowDraft
      saveLabel="Save diagnosis"
      onSave={(input) =>
        run(
          (service) => service.saveDiagnosis(patient.studyId, input),
          input.saved === 'draft' ? 'Draft saved.' : `Diagnosis saved for ${patient.studyId}.`,
        )
      }
      aside={
        <PageCard title="Key facts" padded fill>
          <KeyFacts record={patient} narrow />
        </PageCard>
      }
    />
  );
}
