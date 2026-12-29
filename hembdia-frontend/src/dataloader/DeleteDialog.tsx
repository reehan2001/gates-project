import Typography from '@mui/material/Typography';
import { ReasonDialog } from './ReasonDialog';
import { useDataLoader } from './useDataLoader';

const reasons = ['Added by mistake', 'Duplicate record', 'Wrong participant'];

interface DeleteDialogProps {
  studyId: string;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDialog({ studyId, onClose, onDeleted }: DeleteDialogProps) {
  const { run } = useDataLoader();

  async function remove(reason: string) {
    const ok = await run(
      (service) => service.deleteRecord(studyId, reason),
      `${studyId} moved to the recycle bin.`,
    );
    if (ok) onDeleted?.();
    return ok;
  }

  return (
    <ReasonDialog
      title={`Delete ${studyId}?`}
      confirmLabel="Delete"
      reasons={reasons}
      onConfirm={remove}
      onClose={onClose}
    >
      <Typography>
        It moves to the recycle bin with all its data. You can restore it later.
      </Typography>
    </ReasonDialog>
  );
}
