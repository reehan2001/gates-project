import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRef, useState } from 'react';
import { PageCard } from '../dataloader/PageCard';
import { Row, RowList } from '../dataloader/RowList';
import { StatusLabel } from '../dataloader/StatusLabel';
import {
  biomarkerTemplate,
  checkBiomarkerRows,
  readRows,
  type CheckedBiomarkerFile,
  type CheckedBiomarkerRow,
} from './biomarkerFile';
import { useDoctor } from './useDoctor';

const MAX_MB = 5;

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

function describe({ problems, changes, values }: CheckedBiomarkerRow): string {
  if (problems.length > 0) return problems.join(' ');
  const total = count(Object.keys(values).length, 'result');
  return changes.length > 0 ? `${total}. Changes saved ${changes.join(', ')}.` : total;
}

/** Uploads the Chicago lab file, and shows every row before anything is saved. */
export function BiomarkerFileImport() {
  const { records, run } = useDoctor();
  const input = useRef<HTMLInputElement>(null);
  const [checked, setChecked] = useState<CheckedBiomarkerFile | null>(null);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const { rows, ignored } =
    checked && 'rows' in checked ? checked : { rows: [], ignored: [] as string[] };
  const ready = rows.filter(({ problems }) => problems.length === 0);
  const needsReason = ready.some(({ changes }) => changes.length > 0);
  const reasonMissing = needsReason && !reason.trim();

  async function choose(file: File) {
    setReason('');
    setTried(false);
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setChecked({ problem: 'Choose an Excel (.xlsx) or CSV file.' });
    } else if (file.size > MAX_MB * 1024 * 1024) {
      setChecked({ problem: `This file is larger than ${MAX_MB} MB.` });
    } else {
      try {
        setChecked(checkBiomarkerRows(await readRows(file), records));
      } catch {
        setChecked({
          problem: "We couldn't read this file. Remove any password, save it again and retry.",
        });
      }
    }
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([biomarkerTemplate], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'biomarker-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importRows() {
    setTried(true);
    if (reasonMissing) return;
    setBusy(true);
    const ok = await run(
      (service) =>
        service.importBiomarkers(
          ready.map(({ studyId, values }) => ({ studyId, values })),
          needsReason ? reason.trim() : undefined,
        ),
      `Biomarkers imported for ${count(ready.length, 'patient')}.`,
    );
    setBusy(false);
    if (ok) setChecked(null);
  }

  return (
    <PageCard title="Upload Excel file" padded fill>
      <Stack spacing={2}>
        <Typography variant="body2">
          Choose the Chicago lab file, with one row for each study ID. You can check every row
          before anything is saved.
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          <Button variant="contained" disabled={busy} onClick={() => input.current?.click()}>
            Choose file
          </Button>
          <Button variant="outlined" onClick={downloadTemplate}>
            Download template
          </Button>
        </Box>
        <input
          ref={input}
          type="file"
          accept=".xlsx,.csv"
          hidden
          aria-label="Biomarker file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void choose(file);
          }}
        />
        {checked && 'problem' in checked && <Alert severity="error">{checked.problem}</Alert>}
        {rows.length > 0 && (
          <>
            <Typography role="status" sx={{ fontWeight: 600 }}>
              {count(ready.length, 'row')} ready, {rows.length - ready.length} with problems
            </Typography>
            {ignored.length > 0 && (
              <Alert severity="info" role="note" sx={{ py: 0 }}>
                Columns not used: {ignored.join(', ')}.
              </Alert>
            )}
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, borderTop: 0 }}>
              <RowList>
                {rows.map((row) => (
                  <Row key={row.line} columns="60px 80px 124px minmax(0, 1fr)">
                    <span>Row {row.line}</span>
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      {row.studyId || 'No ID'}
                    </Box>
                    <StatusLabel
                      tone={row.problems.length ? 'bad' : row.changes.length ? 'waiting' : 'good'}
                    >
                      {row.problems.length
                        ? 'Has problems'
                        : row.changes.length
                          ? 'Change'
                          : 'Ready'}
                    </StatusLabel>
                    <span>{describe(row)}</span>
                  </Row>
                ))}
              </RowList>
            </Box>
            {ready.length < rows.length && (
              <Typography variant="body2">Rows with problems will not be imported.</Typography>
            )}
            {needsReason && (
              <TextField
                label="Why are saved results changing?"
                size="small"
                value={reason}
                disabled={busy}
                onChange={(event) => setReason(event.target.value)}
                error={tried && reasonMissing}
                helperText={tried && reasonMissing ? 'Enter the reason.' : undefined}
                slotProps={{ htmlInput: { maxLength: 300 } }}
                fullWidth
              />
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <Button
                variant="contained"
                loading={busy}
                disabled={ready.length === 0}
                onClick={() => void importRows()}
              >
                Import {count(ready.length, 'row')}
              </Button>
              <Button disabled={busy} onClick={() => setChecked(null)}>
                Cancel
              </Button>
            </Box>
          </>
        )}
      </Stack>
    </PageCard>
  );
}
