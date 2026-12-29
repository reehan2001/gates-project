import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

export function RowList({ children }: { children: ReactNode }) {
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {children}
    </Box>
  );
}

/** One line of a list. Its cells sit side by side, or stack on phones. */
export function Row({ columns, children }: { columns: string; children: ReactNode }) {
  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: columns },
        alignItems: 'center',
        gap: { xs: 0.5, sm: 1.5 },
        px: 2,
        py: 0.75,
        minHeight: 46,
        borderTop: 1,
        borderColor: 'divider',
        fontSize: '0.875rem',
        overflowWrap: 'anywhere',
        transition: 'background-color 120ms',
        '&:hover': { bgcolor: 'surface' },
      }}
    >
      {children}
    </Box>
  );
}
