import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { Page } from '../dataloader/Page';
import { PageCard } from '../dataloader/PageCard';
import { Row, RowList } from '../dataloader/RowList';
import { StatusLabel } from '../dataloader/StatusLabel';
import { BiomarkerFileImport } from './BiomarkerFileImport';
import { biomarkerFields } from './biomarkers';
import type { PatientRecord } from './patients';
import { useDoctor } from './useDoctor';

const countResults = ({ biomarkers }: PatientRecord) =>
  biomarkerFields.filter(({ name }) => biomarkers?.values[name]).length;

/** Chicago lab results for every patient, typed in or uploaded. */
export function BiomarkersPage() {
  const { records } = useDoctor();
  const patients = [...records].sort((a, b) => countResults(a) - countResults(b));
  const withResults = patients.filter((patient) => countResults(patient) > 0).length;

  return (
    <Page
      title="Biomarkers"
      detail={
        <Typography variant="body2" color="textSecondary">
          {withResults} of {patients.length} patients have Chicago lab results
        </Typography>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          flex: { md: '1 1 0' },
          minHeight: 0,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
          gridTemplateRows: { md: 'minmax(0, 1fr)' },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <PageCard title="Type in results" fill>
            <RowList>
              {patients.map((patient) => {
                const { studyId } = patient;
                const done = countResults(patient);
                const action = done > 0 ? 'Edit' : 'Add';
                return (
                  <Row key={studyId} columns="84px minmax(0, 1fr) auto">
                    <Link
                      component={RouterLink}
                      to={`/doctor/patients/${studyId}`}
                      sx={{ fontWeight: 600 }}
                    >
                      {studyId}
                    </Link>
                    <StatusLabel tone={done > 0 ? 'good' : 'waiting'}>
                      {done > 0 ? `${done} of ${biomarkerFields.length} results` : 'No results yet'}
                    </StatusLabel>
                    <Button
                      size="small"
                      variant={done > 0 ? 'text' : 'outlined'}
                      component={RouterLink}
                      to={`/doctor/patients/${studyId}/biomarkers`}
                      aria-label={`${action} biomarkers for ${studyId}`}
                      sx={{ minHeight: 34, justifySelf: 'start' }}
                    >
                      {action}
                    </Button>
                  </Row>
                );
              })}
            </RowList>
          </PageCard>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <BiomarkerFileImport />
        </Box>
      </Box>
    </Page>
  );
}
