import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { AppDialog } from './AppDialog';
import { PageCard } from './PageCard';
import { canSubmit, sectionLabel, sectionsIn, type ParticipantRecord } from './records';
import { useDataLoader } from './useDataLoader';

export function SubmitCard({ record }: { record: ParticipantRecord }) {
  const { run } = useDataLoader();
  const [open, setOpen] = useState(false);
  const [response, setResponse] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  if (record.submission === 'submitted') {
    return (
      <PageCard title="In the database" padded>
        <Typography>
          This record is saved and locked, ready for the doctor. If the doctor comments on it, you
          can change it again.
        </Typography>
      </PageCard>
    );
  }

  const returned = record.submission === 'returned';
  const blocking = sectionsIn(record, 'error', 'missing', 'draft').map(sectionLabel);
  const responseMissing = returned && !response.trim();

  async function submit() {
    setTried(true);
    if (responseMissing) return;
    setBusy(true);
    const ok = await run(
      (service) => service.submit(record.studyId, returned ? response.trim() : undefined),
      `${record.studyId} updated in the database.`,
    );
    setBusy(false);
    if (ok) setOpen(false);
  }

  return (
    <PageCard title="Update database" padded>
      <Typography>
        {canSubmit(record)
          ? 'All forms are ready. Save this record to the database.'
          : `Before you can update, finish or fix: ${blocking.join(', ')}.`}
      </Typography>
      <Box sx={{ mt: 2 }}>
        <Button variant="contained" disabled={!canSubmit(record)} onClick={() => setOpen(true)}>
          Update database
        </Button>
      </Box>
      {open && (
        <AppDialog
          title={`Update database with ${record.studyId}?`}
          confirmLabel="Update"
          busy={busy}
          onConfirm={() => void submit()}
          onClose={() => setOpen(false)}
        >
          <Typography>
            The record will be saved and locked, ready for the doctor. You can change it again only
            if the doctor comments on it.
          </Typography>
          {returned && (
            <TextField
              label="What did you check or change?"
              value={response}
              onChange={(event) => setResponse(event.target.value)}
              error={tried && responseMissing}
              helperText={
                tried && responseMissing ? "Answer the doctor's comment." : 'Do not enter names.'
              }
              multiline
              minRows={2}
              fullWidth
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
          )}
        </AppDialog>
      )}
    </PageCard>
  );
}
