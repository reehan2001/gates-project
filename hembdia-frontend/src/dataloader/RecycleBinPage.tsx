import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Page } from './Page';
import { PageCard } from './PageCard';
import { formatDateTime } from './records';
import { Row, RowList } from './RowList';
import { useDataLoader } from './useDataLoader';

export function RecycleBinPage() {
  const { deleted, run } = useDataLoader();
  const [restoring, setRestoring] = useState<string | null>(null);

  async function restore(studyId: string) {
    setRestoring(studyId);
    await run((service) => service.restoreRecord(studyId), `${studyId} restored.`);
    setRestoring(null);
  }

  const newestFirst = [...deleted].sort((a, b) =>
    (b.deleted?.at ?? '').localeCompare(a.deleted?.at ?? ''),
  );

  return (
    <Page title="Recycle bin">
      <PageCard title={`Deleted records (${deleted.length})`} fill>
        {deleted.length === 0 && (
          <Typography sx={{ p: 4, textAlign: 'center' }}>The recycle bin is empty.</Typography>
        )}
        <RowList>
          {newestFirst.map(({ studyId, deleted: entry }) => (
            <Row key={studyId} columns="90px minmax(0, 1fr) 260px auto">
              <Box component="span" sx={{ fontWeight: 600 }}>
                {studyId}
              </Box>
              <span>{entry?.reason}</span>
              <span>{entry && `${entry.by}, ${formatDateTime(entry.at)}`}</span>
              <Button
                variant="outlined"
                size="small"
                aria-label={`Restore ${studyId}`}
                loading={restoring === studyId}
                disabled={restoring !== null}
                onClick={() => void restore(studyId)}
                sx={{ justifySelf: 'start', minHeight: 34 }}
              >
                Restore
              </Button>
            </Row>
          ))}
        </RowList>
      </PageCard>
    </Page>
  );
}
