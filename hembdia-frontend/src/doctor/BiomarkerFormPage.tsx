import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useParams } from 'react-router';
import { Page } from '../dataloader/Page';
import { PageCard } from '../dataloader/PageCard';
import { biomarkerGroups, checkBiomarkers, getChangedResults } from './biomarkers';
import { DoctorForm } from './DoctorForm';
import { KeyFacts } from './KeyFacts';
import { useDoctor } from './useDoctor';

export function BiomarkerFormPage() {
  const { studyId } = useParams();
  const { records, run } = useDoctor();
  const patient = records.find((item) => item.studyId === studyId);

  if (!patient) {
    return (
      <Page title="Patient not found">
        <Link component={RouterLink} to="/doctor/biomarkers">
          Back to biomarkers
        </Link>
      </Page>
    );
  }
  const { biomarkers } = patient;

  return (
    <DoctorForm
      key={patient.studyId}
      title="Biomarkers"
      studyId={patient.studyId}
      groups={biomarkerGroups}
      saved={biomarkers && { complete: true, values: biomarkers.values }}
      check={checkBiomarkers}
      isReasonNeeded={(values) => getChangedResults(biomarkers?.values, values).length > 0}
      saveLabel="Save biomarkers"
      note="Enter the numbers from the Chicago lab file. Leave a box blank if there is no result."
      columns={3}
      onSave={({ values, reason }) =>
        run(
          (service) => service.saveBiomarkers(patient.studyId, values, reason),
          `Biomarkers saved for ${patient.studyId}.`,
        )
      }
      aside={
        <PageCard title="Key facts" padded fill>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Check that this is the right patient.
          </Typography>
          <KeyFacts record={patient} narrow />
        </PageCard>
      }
    />
  );
}
