import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface PageProps {
  /** The browser tab title. The visible heading is the same unless one is given. */
  title: string;
  heading?: string;
  /** Sits beside the heading. */
  detail?: ReactNode;
  /** Buttons at the right of the heading. */
  actions?: ReactNode;
  children: ReactNode;
}

/** A page that fits the window on wide screens. Long lists scroll inside their own cards. */
export function Page({ title, heading = title, detail, actions, children }: PageProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: { md: '100%' },
        minHeight: { md: 480 },
        '@media (prefers-reduced-motion: no-preference)': {
          '@keyframes page-in': { from: { transform: 'translateY(6px)' } },
          animation: 'page-in 180ms ease-out',
        },
      }}
    >
      <title>{`${title} - HeMBDia`}</title>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 1,
          flexShrink: 0,
        }}
      >
        <Typography variant="h1" sx={{ fontSize: '1.375rem' }}>
          {heading}
        </Typography>
        {detail}
        {actions && <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>{actions}</Box>}
      </Box>
      {children}
    </Box>
  );
}
