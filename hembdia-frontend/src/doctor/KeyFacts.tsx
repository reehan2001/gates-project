import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ParticipantRecord } from '../dataloader/records';
import { getKeyFacts, type Fact } from './patients';

/** Labels on the left and values on the right. */
export function FactList({ facts, blank = 'No answer' }: { facts: Fact[]; blank?: string }) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {facts.map(({ label, value }) => (
        <Box
          key={label}
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: 1.5,
            py: 0.5,
            borderTop: 1,
            borderColor: 'divider',
            fontSize: '0.875rem',
            overflowWrap: 'anywhere',
          }}
        >
          <Box component="dt" sx={{ color: 'text.secondary' }}>
            {label}
          </Box>
          <Box
            component="dd"
            sx={{ m: 0, ...(value ? { fontWeight: 600 } : { color: 'text.secondary' }) }}
          >
            {value ?? blank}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** The answers that matter most for the diagnosis, in up to two columns. */
export function KeyFacts({ record, narrow }: { record: ParticipantRecord; narrow?: boolean }) {
  return (
    <Box
      sx={{
        display: 'grid',
        columnGap: 4,
        rowGap: 2,
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: narrow ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
        },
      }}
    >
      {getKeyFacts(record).map(({ title, facts }) => (
        <section key={title}>
          <Typography variant="h3" sx={{ fontSize: '0.9375rem', fontWeight: 600, mb: 0.5 }}>
            {title}
          </Typography>
          <FactList facts={facts} />
        </section>
      ))}
    </Box>
  );
}
