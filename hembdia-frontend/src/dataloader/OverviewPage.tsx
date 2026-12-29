import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { AddParticipantDialog } from './AddParticipantDialog';
import { CountCard } from './CountCard';
import { Icon } from './Icon';
import { Page } from './Page';
import { PageCard } from './PageCard';
import {
  getNextStep,
  getSectionState,
  getStatus,
  getUrgent,
  SECTIONS,
  sectionsIn,
  statusLabels,
} from './records';
import { RecordStatusLabel } from './RecordStatusLabel';
import { Row, RowList } from './RowList';
import { useDataLoader } from './useDataLoader';

const counted = [
  { status: 'incomplete', icon: 'clock', colour: 'warning' },
  { status: 'hasErrors', icon: 'issues', colour: 'error' },
  { status: 'returned', icon: 'comment', colour: 'error' },
  { status: 'submitted', icon: 'check', colour: 'success' },
] as const;

/** The protocol counts the dataset as a success at 90% complete profiles. */
const TARGET = 90;

const toPercent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function OverviewPage() {
  const { records } = useDataLoader();
  const [adding, setAdding] = useState(false);
  // Ready records come last, so nobody forgets to update the database.
  const urgent = [
    ...getUrgent(records),
    ...records.filter((record) => getStatus(record) === 'ready'),
  ];
  const full = records.filter(
    (record) => sectionsIn(record, 'complete').length === SECTIONS.length,
  ).length;

  return (
    <Page
      title="Overview"
      actions={
        <Button
          variant="contained"
          startIcon={<Icon name="plus" />}
          onClick={() => setAdding(true)}
        >
          Add participant
        </Button>
      }
    >
      {adding && <AddParticipantDialog onClose={() => setAdding(false)} />}
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          flexShrink: 0,
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, 1fr)' },
        }}
      >
        {counted.map(({ status, icon, colour }) => (
          <CountCard
            key={status}
            to={`/dataloader/participants?status=${status}`}
            icon={icon}
            colour={colour}
            label={statusLabels[status]}
            count={records.filter((record) => getStatus(record) === status).length}
          />
        ))}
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
            title="Needs attention"
            fill
            action={
              <Link component={RouterLink} to="/dataloader/issues" variant="body2">
                See all issues
              </Link>
            }
          >
            {urgent.length === 0 && (
              <Typography sx={{ px: 2, pb: 2 }}>No records need work right now.</Typography>
            )}
            <RowList>
              {urgent.map((record) => (
                <Row key={record.studyId} columns="84px 160px minmax(0, 1fr)">
                  <Link
                    component={RouterLink}
                    to={`/dataloader/participants/${record.studyId}`}
                    sx={{ fontWeight: 600 }}
                  >
                    {record.studyId}
                  </Link>
                  <RecordStatusLabel record={record} />
                  <span>{getNextStep(record)}</span>
                </Row>
              ))}
            </RowList>
          </PageCard>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <PageCard title="Study progress" padded fill>
            <Typography variant="body2" sx={{ mb: 1.5 }}>
              <strong>{toPercent(full, records.length)}%</strong> of records are complete ({full} of{' '}
              {records.length}). The target is {TARGET}%.
            </Typography>
            {SECTIONS.map(({ key, label }) => {
              const done = records.filter(
                (record) => getSectionState(record, key) === 'complete',
              ).length;
              return (
                <Box key={key} sx={{ mb: 1.25 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
                    <Typography variant="body2" id={`progress-${key}`}>
                      {label}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {done}/{records.length}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={toPercent(done, records.length)}
                    aria-labelledby={`progress-${key}`}
                    sx={{
                      height: 6,
                      borderRadius: 3,
                      bgcolor: 'divider',
                      '& .MuiLinearProgress-bar': { borderRadius: 3 },
                    }}
                  />
                </Box>
              );
            })}
          </PageCard>
        </Box>
      </Box>
    </Page>
  );
}
