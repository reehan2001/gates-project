import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { PageCard } from '../dataloader/PageCard';
import { ReasonDialog } from '../dataloader/ReasonDialog';
import type { PatientRecord } from './patients';
import { useDoctor } from './useDoctor';

const resultLabels = { hmb: 'HMB', 'normal-bleeding': 'Normal bleeding' };

/** The AI's answer. It stays hidden until the doctor has decided alone. */
export function AiCard({ patient }: { patient: PatientRecord }) {
  const { run } = useDoctor();
  const [disagreeing, setDisagreeing] = useState(false);
  const [busy, setBusy] = useState(false);
  const { studyId, diagnosis, aiResult, aiAnswer } = patient;

  if (diagnosis?.saved !== 'complete') {
    return (
      <PageCard title="AI result" padded>
        <Typography variant="body2">
          Hidden until you save your diagnosis, so it can&apos;t influence you.
        </Typography>
      </PageCard>
    );
  }
  if (!aiResult) {
    return (
      <PageCard title="AI result" padded>
        <Typography variant="body2">There is no AI result for this patient yet.</Typography>
      </PageCard>
    );
  }

  return (
    <PageCard title="AI result" padded>
      <Typography sx={{ fontWeight: 600 }}>
        {resultLabels[aiResult.result]}, {aiResult.confidence}% confidence
      </Typography>
      <Box component="ul" sx={{ m: 0, my: 0.5, pl: 2.5, fontSize: '0.875rem' }}>
        {aiResult.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </Box>
      <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
        {aiResult.model}
      </Typography>
      {aiAnswer ? (
        <Typography variant="body2" sx={{ mt: 1 }}>
          You {aiAnswer.agrees ? 'agreed' : 'disagreed'} with this result
          {aiAnswer.reason && `: ${aiAnswer.reason}`}.
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Button
            size="small"
            variant="outlined"
            loading={busy}
            sx={{ minHeight: 34 }}
            onClick={() => {
              setBusy(true);
              void run(
                (service) => service.answerAi(studyId, { agrees: true }),
                'Your answer is saved.',
              ).finally(() => setBusy(false));
            }}
          >
            Agree
          </Button>
          <Button
            size="small"
            disabled={busy}
            sx={{ minHeight: 34 }}
            onClick={() => setDisagreeing(true)}
          >
            Disagree
          </Button>
        </Box>
      )}
      {disagreeing && (
        <ReasonDialog
          title="Why do you disagree?"
          confirmLabel="Save"
          reasons={[
            'The scan shows something else',
            'The blood tests show something else',
            'Her history shows something else',
            'The data it used is wrong',
          ]}
          onConfirm={(reason) =>
            run(
              (service) => service.answerAi(studyId, { agrees: false, reason }),
              'Your answer is saved.',
            )
          }
          onClose={() => setDisagreeing(false)}
        >
          <Typography variant="body2">Your own diagnosis stays the same.</Typography>
        </ReasonDialog>
      )}
    </PageCard>
  );
}
