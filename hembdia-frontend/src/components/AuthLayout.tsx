import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { BrandPanel } from './BrandPanel';

interface AuthLayoutProps {
  title: string;
  children: ReactNode;
}

/** Navy brand panel with a card beside it, or below it on narrow screens. */
export function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '5fr 7fr' },
        gridTemplateRows: { xs: 'auto 1fr', md: '1fr' },
      }}
    >
      <title>{`${title} - HeMBDia`}</title>
      <BrandPanel />
      <Box
        component="main"
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: { xs: 'flex-start', md: 'center' },
          px: 2,
          py: 4,
          bgcolor: 'surface',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 440 }}>{children}</Box>
      </Box>
    </Box>
  );
}
