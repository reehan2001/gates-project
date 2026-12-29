import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import { BackLink } from '../components/BackLink';
import { HiddenText } from '../dataloader/HiddenText';
import { Icon } from '../dataloader/Icon';
import { Page } from '../dataloader/Page';
import { PageCard } from '../dataloader/PageCard';
import { formatDateTime, sectionLabel } from '../dataloader/records';
import { AiCard } from './AiCard';
import { useBiomarkerAccess } from './useBiomarkerAccess';
import { biomarkerGroups } from './biomarkers';
import { CommentDialog } from './CommentDialog';
import { diagnosisGroups } from './diagnosisForm';
import { Answers, FormAnswers } from './FormAnswers';
import { KeyFacts } from './KeyFacts';
import { getDiagnosisText, type PatientRecord } from './patients';
import { PatientStatusLabel } from './PatientStatusLabel';
import { ScanPictures } from './ScanPictures';
import { useDoctor } from './useDoctor';

const column = { display: 'flex', flexDirection: 'column', gap: 2, minHeight: 0 } as const;

export function PatientPage() {
  const { studyId } = useParams();
  const patient = useDoctor().records.find((item) => item.studyId === studyId);

  if (!patient) {
    return (
      <Page
        title="Patient not found"
        actions={<BackLink to="/doctor/patients">Back to patients</BackLink>}
      >
        <Typography>
          Check the study ID. A patient appears here after the Data Loader updates the database.
        </Typography>
      </Page>
    );
  }
  // The key goes back to the first tab when another patient is opened, such as from the bell.
  return <PatientProfile key={patient.studyId} patient={patient} />;
}

const allTabs = [
  'Summary',
  'Ultrasound',
  'All forms',
  'Biomarkers',
  'Diagnosis',
  'History',
] as const;

function PatientProfile({ patient }: { patient: PatientRecord }) {
  const [tab, setTab] = useState<(typeof allTabs)[number]>('Summary');
  const canSeeBiomarkers = useBiomarkerAccess();
  const tabs = allTabs.filter((name) => name !== 'Biomarkers' || canSeeBiomarkers);
  const [commenting, setCommenting] = useState(false);
  const { studyId, diagnosis, submission, comments, history, biomarkers } = patient;
  const correcting = submission === 'returned';

  return (
    <Page
      title="Patient"
      heading={studyId}
      detail={<PatientStatusLabel patient={patient} />}
      actions={
        <>
          <Button
            startIcon={<Icon name="comment" size={18} />}
            onClick={() => setCommenting(true)}
            sx={{ minHeight: 38 }}
          >
            Comment
          </Button>
          {!correcting && (
            <Button
              variant={diagnosis?.saved === 'complete' ? 'outlined' : 'contained'}
              component={RouterLink}
              to={`/doctor/patients/${studyId}/diagnosis`}
              sx={{ minHeight: 38 }}
            >
              {!diagnosis
                ? 'Add diagnosis'
                : diagnosis.saved === 'draft'
                  ? 'Finish diagnosis'
                  : 'Edit diagnosis'}
            </Button>
          )}
        </>
      }
    >
      {commenting && <CommentDialog patient={patient} onClose={() => setCommenting(false)} />}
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
        <Card sx={{ ...column, gap: 0, boxShadow: 'none' }}>
          <Tabs
            value={tab}
            onChange={(_, next: (typeof allTabs)[number]) => setTab(next)}
            aria-label="Patient profile"
            variant="scrollable"
            scrollButtons="auto"
            sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}
          >
            {tabs.map((name) => (
              <Tab
                key={name}
                value={name}
                label={name}
                id={`tab-${name}`}
                aria-controls="patient-panel"
                sx={{ minWidth: 0 }}
              />
            ))}
          </Tabs>
          <Box
            // A fresh box for each tab, so it starts scrolled to the top.
            key={tab}
            id="patient-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            tabIndex={0}
            sx={{ p: 2, flex: { md: '1 1 0' }, minHeight: 0, overflowY: { md: 'auto' } }}
          >
            <h2 style={{ margin: 0, fontSize: 0 }}>
              <HiddenText>{tab}</HiddenText>
            </h2>
            {tab === 'Summary' && <KeyFacts record={patient} />}
            {tab === 'Ultrasound' && <ScanPictures record={patient} />}
            {tab === 'All forms' && <FormAnswers record={patient} />}
            {tab === 'Biomarkers' && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Typography variant="body2" color="textSecondary" sx={{ flexGrow: 1 }}>
                    {biomarkers
                      ? `Chicago lab results. ${biomarkers.by}, ${formatDateTime(biomarkers.at)}`
                      : 'No Chicago lab results have been added yet.'}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    component={RouterLink}
                    to={`/doctor/patients/${studyId}/biomarkers`}
                    sx={{ minHeight: 34, flexShrink: 0 }}
                  >
                    {biomarkers ? 'Edit biomarkers' : 'Add biomarkers'}
                  </Button>
                </Box>
                {biomarkers && (
                  <Answers groups={biomarkerGroups} values={biomarkers.values} blank="No result" />
                )}
              </>
            )}
            {tab === 'Diagnosis' &&
              (diagnosis ? (
                <Answers groups={diagnosisGroups} values={diagnosis.values} />
              ) : (
                <Typography>There is no diagnosis yet.</Typography>
              ))}
            {tab === 'History' && (
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {history.map(({ at, by, action, reason }) => (
                  <Box
                    component="li"
                    key={`${at} ${action}`}
                    sx={{ borderLeft: 2, borderColor: 'secondary.main', pl: 1.5, mb: 1.5 }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
                      {action}
                      {reason && `. Reason: ${reason}`}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {by}, {formatDateTime(at)}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Card>
        <Box sx={{ ...column, overflowY: { md: 'auto' } }}>
          <PageCard title="Your diagnosis" padded>
            {diagnosis?.saved === 'complete' ? (
              <>
                <Typography sx={{ fontWeight: 600 }}>{getDiagnosisText(patient)}</Typography>
                <Typography variant="caption" color="textSecondary">
                  {diagnosis.by}, {formatDateTime(diagnosis.at)}
                </Typography>
              </>
            ) : (
              <Typography variant="body2">
                {correcting
                  ? 'You can diagnose after the Data Loader corrects this record.'
                  : diagnosis
                    ? 'You have a draft. Check it and save it as complete.'
                    : 'Not added yet.'}
              </Typography>
            )}
          </PageCard>
          <AiCard patient={patient} />
          <PageCard title={`Comments (${comments.length})`} padded>
            {comments.length === 0 && <Typography variant="body2">No comments yet.</Typography>}
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {comments.map(({ id, at, by, text, section, needsCorrection, reply }) => (
                <Box component="li" key={id} sx={{ mb: 1.5, overflowWrap: 'anywhere' }}>
                  <Typography variant="body2">
                    <strong>{section ? sectionLabel(section) : 'Whole record'}</strong>
                    {needsCorrection && ' (correction asked for)'}
                  </Typography>
                  <Typography variant="body2">{text}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    {by}, {formatDateTime(at)}
                  </Typography>
                  {reply && (
                    <Box sx={{ mt: 0.5, p: 1, borderRadius: 1, bgcolor: 'surface' }}>
                      <Typography variant="body2">
                        <strong>Data Loader:</strong> {reply}
                      </Typography>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          </PageCard>
        </Box>
      </Box>
    </Page>
  );
}
