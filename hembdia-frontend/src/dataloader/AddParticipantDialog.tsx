import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AppDialog } from './AppDialog';
import { getNextStudyId } from './records';
import { useDataLoader } from './useDataLoader';

export function AddParticipantDialog({ onClose }: { onClose: () => void }) {
  const { records, deleted, run } = useDataLoader();
  const navigate = useNavigate();
  const all = [...records, ...deleted];
  const [busy, setBusy] = useState(false);

  async function add() {
    const known = new Set(all.map(({ studyId }) => studyId));
    let added: string | undefined;
    setBusy(true);
    await run(async (service) => {
      const next = await service.addParticipant();
      // Read the ID that was really given, in case someone else added a participant first.
      added = next.findLast(({ studyId }) => !known.has(studyId))?.studyId;
      return next;
    }, 'Participant added.');
    setBusy(false);
    if (added) await navigate(`/dataloader/participants/${added}`);
  }

  return (
    <AppDialog
      title="Add participant"
      confirmLabel="Add"
      busy={busy}
      onConfirm={() => void add()}
      onClose={onClose}
    >
      <Typography>The next study ID is</Typography>
      <Typography sx={{ fontSize: '1.75rem', fontWeight: 700 }}>{getNextStudyId(all)}</Typography>
      <Typography variant="body2" color="textSecondary">
        After you add her, write the ID on her paper forms and sample labels, never her name.
      </Typography>
    </AppDialog>
  );
}
