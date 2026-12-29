import Typography from '@mui/material/Typography';
import { ReasonDialog } from './ReasonDialog';
import { sectionLabel, type ParticipantRecord, type SectionKey } from './records';
import { useDataLoader } from './useDataLoader';

const reasons = [
  'Participant declined',
  'Participant missed the visit',
  'Sample could not be used',
  'Equipment problem',
];

interface UnavailableDialogProps {
  record: ParticipantRecord;
  sectionKey: SectionKey;
  onClose: () => void;
}

/** Records that a part will never arrive, so the record can still be submitted. */
export function UnavailableDialog({ record, sectionKey, onClose }: UnavailableDialogProps) {
  const { run } = useDataLoader();
  const label = sectionLabel(sectionKey);

  return (
    <ReasonDialog
      title={`${label}: not available`}
      confirmLabel="Mark not available"
      reasons={reasons}
      onConfirm={(reason) =>
        run(
          (service) => service.markUnavailable(record.studyId, sectionKey, reason),
          `${label} marked not available.`,
        )
      }
      onClose={onClose}
    >
      <Typography>Use this only if the data will never arrive.</Typography>
      {record.sections[sectionKey].saved === 'draft' && (
        <Typography>The saved draft will be deleted.</Typography>
      )}
    </ReasonDialog>
  );
}
