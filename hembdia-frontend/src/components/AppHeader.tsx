import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import logo from '../assets/hembdia-logo.svg';

/** Navy bar with the logo. Anything passed in sits on the right. */
export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 3,
        py: 1.5,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
      }}
    >
      <Box component="img" src={logo} alt="" sx={{ height: 40 }} />
      <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, flexGrow: 1 }}>HeMBDia</Typography>
      {children}
    </Box>
  );
}
