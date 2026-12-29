import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRef, useState } from 'react';
import { checkLabFile, labTemplate, type CheckedFile } from './labFile';
import { PageCard } from './PageCard';
import { Row, RowList } from './RowList';
import { StatusLabel } from './StatusLabel';
import { useDataLoader } from './useDataLoader';

const MAX_MB = 2;

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

export function LabFileImport() {
  const { records, run } = useDataLoader();
  const input = useRef<HTMLInputElement>(null);
  const [checked, setChecked] = useState<CheckedFile | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = checked && 'rows' in checked ? checked.rows : [];
  const ready = rows.filter(({ problems }) => problems.length === 0);

  async function choose(file: File) {
    if (!/\.csv$/i.test(file.name)) {
      setChecked({ problem: 'Choose a CSV file. In Excel, use Save As and pick CSV UTF-8.' });
    } else if (file.size > MAX_MB * 1024 * 1024) {
      setChecked({ problem: `This file is larger than ${MAX_MB} MB.` });
    } else {
      try {
        setChecked(checkLabFile(await file.text(), records));
      } catch {
        setChecked({ problem: "We couldn't read this file. Please try again." });
      }
    }
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([labTemplate], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kisumu-lab-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importRows() {
    setBusy(true);
    const ok = await run(
      (service) => service.importLabs(ready.map(({ studyId, values }) => ({ studyId, values }))),
      `Lab results imported for ${count(ready.length, 'participant')}.`,
    );
    setBusy(false);
    if (ok) setChecked(null);
  }

  return (
    <PageCard title="Kisumu lab file" padded>
      <Stack spacing={2}>
        <Typography>
          Import results for many participants at once. Fill in the template, save it as CSV, then
          choose it here. You can check every row before anything is saved.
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
          accept=".csv,text/csv"
          hidden
          aria-label="Lab results file"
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
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, borderTop: 0 }}>
              <RowList>
                {rows.map(({ line, studyId, problems }) => (
                  <Row key={line} columns="70px 110px 130px minmax(0, 1fr)">
                    <span>Row {line}</span>
                    <Box component="span" sx={{ fontWeight: 600 }}>
                      {studyId || 'No ID'}
                    </Box>
                    <StatusLabel tone={problems.length ? 'bad' : 'good'}>
                      {problems.length ? 'Has problems' : 'Ready'}
                    </StatusLabel>
                    <span>{problems.join(' ')}</span>
                  </Row>
                ))}
              </RowList>
            </Box>
            {ready.length < rows.length && (
              <Typography>
                Rows with problems will not be imported. Correct them in the file and choose it
                again.
              </Typography>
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
