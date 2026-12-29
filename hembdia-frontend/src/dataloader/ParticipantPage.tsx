import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import { BackLink } from '../components/BackLink';
import { useGoToParent } from '../components/parentHistory';
import { DeleteDialog } from './DeleteDialog';
import { Icon } from './Icon';
import { Page } from './Page';
import { PageCard } from './PageCard';
import {
  formatDateTime,
  getAlerts,
  getProblems,
  getSectionState,
  SECTIONS,
  sectionsIn,
  type SectionKey,
  type SectionState,
} from './records';
import { RecordStatusLabel } from './RecordStatusLabel';
import { Row, RowList } from './RowList';
import { StatusLabel, type Tone } from './StatusLabel';
import { SubmitCard } from './SubmitCard';
import { UnavailableDialog } from './UnavailableDialog';
import { useDataLoader } from './useDataLoader';

const states: Record<SectionState, { tone: Tone; label: string; action: string }> = {
  complete: { tone: 'good', label: 'Complete', action: 'Edit' },
  error: { tone: 'bad', label: 'Has errors', action: 'Fix' },
  draft: { tone: 'waiting', label: 'Draft', action: 'Continue' },
  missing: { tone: 'waiting', label: 'Missing', action: 'Fill in' },
  notAvailable: { tone: 'neutral', label: 'Not available', action: 'Fill in' },
};

const column = { display: 'flex', flexDirection: 'column', gap: 2, minHeight: 0 } as const;
const small = { minHeight: 34, px: 1.5, fontSize: '0.8125rem' };

export function ParticipantPage() {
  const { studyId } = useParams();
  const { records, deleted } = useDataLoader();
  const goToParent = useGoToParent();
  const record = records.find((item) => item.studyId === studyId);
  const [deleting, setDeleting] = useState(false);
  const [marking, setMarking] = useState<SectionKey | null>(null);

  const back = <BackLink to="/dataloader/participants">Back to participants</BackLink>;

  if (deleted.some((item) => item.studyId === studyId)) {
    return (
      <Page title="In the recycle bin" actions={back}>
        <Typography>
          {studyId} was deleted.{' '}
          <Link component={RouterLink} to="/dataloader/recycle-bin">
            Open the recycle bin
          </Link>{' '}
          to restore it.
        </Typography>
      </Page>
    );
  }

  if (!record) {
    return (
      <Page title="Participant not found" actions={back}>
        <Typography>Check the study ID and try again.</Typography>
      </Page>
    );
  }

  const locked = record.submission === 'submitted';
  const alerts = getAlerts(record);

  return (
    <Page
      title="Participant"
      heading={record.studyId}
      detail={
        <>
          <RecordStatusLabel record={record} />
          <Typography variant="body2" color="textSecondary">
            {sectionsIn(record, 'complete').length} of {SECTIONS.length} complete
          </Typography>
        </>
      }
      actions={
        <>
          {!locked && (
            <Button
              size="small"
              color="error"
              startIcon={<Icon name="trash" size={18} />}
              onClick={() => setDeleting(true)}
              sx={{ minHeight: 34 }}
            >
              Delete
            </Button>
          )}
          <Box sx={{ alignSelf: 'center' }}>{back}</Box>
        </>
      }
    >
      {deleting && (
        <DeleteDialog
          studyId={record.studyId}
          onClose={() => setDeleting(false)}
          onDeleted={() => void goToParent('/dataloader/participants')}
        />
      )}
      {record.submission === 'returned' && record.returnNote && (
        <Alert severity="warning" role="note" sx={{ py: 0 }}>
          Doctor&apos;s comment: {record.returnNote}
        </Alert>
      )}
      {alerts.length > 0 && (
        <Alert severity="warning" role="note" sx={{ py: 0 }}>
          {alerts.map((alert) => (
            <div key={alert}>{alert}</div>
          ))}
        </Alert>
      )}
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
        <Box sx={column}>
          <PageCard title="Forms" fill>
            <RowList>
              {SECTIONS.map(({ key, label }) => {
                const state = getSectionState(record, key);
                const { tone, label: stateLabel, action } = states[state];
                const detail =
                  state === 'notAvailable'
                    ? record.sections[key].unavailableReason
                    : getProblems(record, key).join(' ');
                return (
                  <Row key={key} columns="176px 116px minmax(0, 1fr) auto">
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      {label}
                    </Box>
                    <StatusLabel tone={tone}>{stateLabel}</StatusLabel>
                    <span>{detail}</span>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {!locked && (state === 'missing' || state === 'draft') && (
                        <Button
                          size="small"
                          aria-label={`Not available: ${label}`}
                          onClick={() => setMarking(key)}
                          sx={{ ...small, color: 'text.secondary' }}
                        >
                          Not available
                        </Button>
                      )}
                      <Button
                        size="small"
                        component={RouterLink}
                        to={`/dataloader/participants/${record.studyId}/${key}`}
                        variant={state === 'complete' || locked ? 'text' : 'outlined'}
                        aria-label={`${locked ? 'View' : action}: ${label}`}
                        sx={small}
                      >
                        {locked ? 'View' : action}
                      </Button>
                    </Box>
                  </Row>
                );
              })}
            </RowList>
          </PageCard>
        </Box>
        <Box sx={column}>
          <SubmitCard record={record} />
          <PageCard title="History" padded fill>
            <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {record.history.map(({ at, by, action, reason }) => (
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
          </PageCard>
        </Box>
      </Box>
      {marking && (
        <UnavailableDialog record={record} sectionKey={marking} onClose={() => setMarking(null)} />
      )}
    </Page>
  );
}
