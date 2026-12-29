import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import type { ReactNode } from 'react';
import { AuthProvider } from '../auth/AuthProvider';
import type { AuthService } from '../auth/AuthService';
import { theme } from '../theme/theme';

interface ProvidersProps {
  authService: Promise<AuthService>;
  children: ReactNode;
}

export function Providers({ authService, children }: ProvidersProps) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider authService={authService}>{children}</AuthProvider>
    </ThemeProvider>
  );
}
