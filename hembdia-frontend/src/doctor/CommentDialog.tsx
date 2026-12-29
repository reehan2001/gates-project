import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { AppDialog } from '../dataloader/AppDialog';
import { isFormKey, SECTIONS } from '../dataloader/records';
import type { PatientRecord } from './patients';
import { useDoctor } from './useDoctor';

export function CommentDialog({
  patient: { studyId, submission, diagnosis },
  onClose,
}: {
  patient: PatientRecord;
  onClose: () => void;
}) {
  const { run } = useDoctor();
  const [text, setText] = useState('');
  const [section, setSection] = useState('');
  const [needsCorrection, setNeedsCorrection] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const missing = tried && !text.trim();

  async function send() {
    setTried(true);
    if (!text.trim()) return;
    setBusy(true);
    const ok = await run(
      (service) =>
        service.addComment(studyId, {
          text: text.trim(),
          needsCorrection,
          ...(isFormKey(section) && { section }),
        }),
      needsCorrection ? `${studyId} sent to the Data Loader to correct.` : 'Comment added.',
    );
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <AppDialog
      title={`Comment on ${studyId}`}
      confirmLabel={needsCorrection ? 'Send to Data Loader' : 'Add comment'}
      busy={busy}
      onConfirm={() => void send()}
      onClose={onClose}
    >
      <TextField
        select
        id="comment-about"
        label="About"
        value={section}
        onChange={(event) => setSection(event.target.value)}
        slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        fullWidth
      >
        <option value="">The whole record</option>
        {SECTIONS.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </TextField>
      <TextField
        label="Comment"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={missing}
        helperText={missing ? 'Write a comment.' : 'Do not enter names.'}
        multiline
        minRows={3}
        fullWidth
        slotProps={{ htmlInput: { maxLength: 500 } }}
      />
      {submission === 'submitted' && (
        <FormControlLabel
          control={
            <Checkbox
              checked={needsCorrection}
              onChange={(event) => setNeedsCorrection(event.target.checked)}
            />
          }
          label="The Data Loader must correct this record"
        />
      )}
      {needsCorrection && (
        <Typography variant="body2">
          The record will be unlocked for the Data Loader.{' '}
          {diagnosis
            ? 'Your diagnosis is kept as a draft, and you confirm it again after the correction.'
            : 'You can add a diagnosis after the correction.'}
        </Typography>
      )}
    </AppDialog>
  );
}
