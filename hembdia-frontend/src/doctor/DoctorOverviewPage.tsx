import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { CountCard } from '../dataloader/CountCard';
import { splitMulti } from '../dataloader/fields';
import { Page } from '../dataloader/Page';
import { PageCard } from '../dataloader/PageCard';
import { formatDate } from '../dataloader/records';
import { Row, RowList } from '../dataloader/RowList';
import { diagnosisGroups } from './diagnosisForm';
import { getPatientNote, getPatientStatus, patientStatusLabels } from './patients';
import { PatientStatusLabel } from './PatientStatusLabel';
import { useBiomarkerAccess } from './useBiomarkerAccess';
import { useDoctor } from './useDoctor';

const counted = [
  { status: 'toReview', icon: 'clock', colour: 'warning' },
  { status: 'withDataLoader', icon: 'comment', colour: 'primary' },
  { status: 'diagnosed', icon: 'check', colour: 'success' },
] as const;

/** The protocol compares about 150 women with HMB to 150 with normal bleeding. */
const GROUP_TARGET = 150;

const groups = [
  { value: 'hmb', label: 'HMB' },
  { value: 'normal-bleeding', label: 'Normal bleeding' },
] as const;

const causeField = diagnosisGroups
  .flatMap(({ fields }) => fields)
  .find(({ name }) => name === 'causes');
const causes = causeField?.kind === 'multi' ? causeField.options : [];

export function DoctorOverviewPage() {
  const { records: patients } = useDoctor();
  const canSeeBiomarkers = useBiomarkerAccess();
  const waiting = patients
    .filter((patient) => getPatientStatus(patient) === 'toReview')
    // The longest wait comes first.
    .sort((a, b) => a.updated.localeCompare(b.updated));
  const results = patients
    .filter((patient) => getPatientStatus(patient) === 'diagnosed')
    .map(({ diagnosis }) => diagnosis?.values ?? {});
  const unsure = results.filter(({ hmb }) => hmb === 'not-sure-yet').length;
  const causeCounts = causes
    .map(({ value, label }) => ({
      label,
      count: results.filter((values) => splitMulti(values.causes).includes(value)).length,
    }))
    .filter(({ count }) => count > 0);

  return (
    <Page title="Overview">
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          flexShrink: 0,
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            md: `repeat(${canSeeBiomarkers ? 4 : 3}, 1fr)`,
          },
        }}
      >
        {counted.map(({ status, icon, colour }) => (
          <CountCard
            key={status}
            to={`/doctor/patients?status=${status}`}
            icon={icon}
            colour={colour}
            label={patientStatusLabels[status]}
            count={patients.filter((patient) => getPatientStatus(patient) === status).length}
          />
        ))}
        {canSeeBiomarkers && (
          <CountCard
            to="/doctor/biomarkers"
            icon="flask"
            colour="warning"
            label="No biomarkers yet"
            count={patients.filter(({ biomarkers }) => !biomarkers).length}
          />
        )}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          flex: { md: '1 1 0' },
          minHeight: 0,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.9fr) minmax(0, 1fr)' },
          gridTemplateRows: { md: 'minmax(0, 1fr)' },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <PageCard
            title="Waiting for your review"
            fill
            action={
              <Link component={RouterLink} to="/doctor/patients" variant="body2">
                See all patients
              </Link>
            }
          >
            {waiting.length === 0 && (
              <Typography sx={{ px: 2, pb: 2 }}>No patients are waiting right now.</Typography>
            )}
            <RowList>
              {waiting.map((patient) => (
                <Row key={patient.studyId} columns="84px 116px minmax(0, 1fr) 100px">
                  <Link
                    component={RouterLink}
                    to={`/doctor/patients/${patient.studyId}`}
                    sx={{ fontWeight: 600 }}
                  >
                    {patient.studyId}
                  </Link>
                  <PatientStatusLabel patient={patient} />
                  <span>{getPatientNote(patient)}</span>
                  <Typography component="span" variant="body2" color="textSecondary">
                    {formatDate(patient.updated)}
                  </Typography>
                </Row>
              ))}
            </RowList>
          </PageCard>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <PageCard title="Diagnoses so far" padded fill>
            <Typography variant="body2" sx={{ mb: 1.5 }}>
              The study plans about {GROUP_TARGET} women in each group.
            </Typography>
            {groups.map(({ value, label }) => {
              const count = results.filter(({ hmb }) => hmb === value).length;
              return (
                <Box key={value} sx={{ mb: 1.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
                    <Typography variant="body2" id={`group-${value}`}>
                      {label}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {count}/{GROUP_TARGET}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (count / GROUP_TARGET) * 100)}
                    aria-labelledby={`group-${value}`}
                    sx={{ height: 6, borderRadius: 3, bgcolor: 'divider' }}
                  />
                </Box>
              );
            })}
            {unsure > 0 && <Typography variant="body2">Not sure yet: {unsure}</Typography>}
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 2, mb: 0.5 }}>
              Causes of HMB
            </Typography>
            {causeCounts.length === 0 && (
              <Typography variant="body2" color="textSecondary">
                None recorded yet.
              </Typography>
            )}
            {causeCounts.map(({ label, count }) => (
              <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
                <Typography variant="body2">{label}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {count}
                </Typography>
              </Box>
            ))}
          </PageCard>
        </Box>
      </Box>
    </Page>
  );
}
