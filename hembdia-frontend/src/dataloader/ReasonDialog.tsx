import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useState, type ReactNode } from 'react';
import { AppDialog } from './AppDialog';

const OTHER = 'Other';

interface ReasonDialogProps {
  title: string;
  confirmLabel: string;
  /** Common reasons. "Other", with a text box, is always added. */
  reasons: readonly string[];
  /** Resolves to true when it worked, which closes the dialog. */
  onConfirm: (reason: string) => Promise<boolean>;
  onClose: () => void;
  children: ReactNode;
}

/** A dialog for actions that must record why they were done. */
export function ReasonDialog({
  title,
  confirmLabel,
  reasons,
  onConfirm,
  onClose,
  children,
}: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const final = reason === OTHER ? other.trim() : reason;

  async function confirm() {
    setTried(true);
    if (!final) return;
    setBusy(true);
    const ok = await onConfirm(final);
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <AppDialog
      title={title}
      confirmLabel={confirmLabel}
      busy={busy}
      onConfirm={() => void confirm()}
      onClose={onClose}
    >
      {children}
      <TextField
        select
        id="reason"
        label="Reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={tried && !reason}
        helperText={tried && !reason ? 'Choose a reason.' : undefined}
        fullWidth
      >
        {[...reasons, OTHER].map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </TextField>
      {reason === OTHER && (
        <TextField
          label="What happened?"
          value={other}
          onChange={(event) => setOther(event.target.value)}
          error={tried && !final}
          helperText={tried && !final ? 'Enter the reason.' : 'Do not enter names.'}
          fullWidth
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
      )}
    </AppDialog>
  );
}
