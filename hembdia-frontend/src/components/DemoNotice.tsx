import Alert from '@mui/material/Alert';
import type { ReactNode } from 'react';

/** A note for demos. It shows in mock mode only, so real users never see it. */
export function DemoNotice({ children }: { children: ReactNode }) {
  if (import.meta.env.VITE_AUTH_MODE !== 'mock') return null;
  return (
    <Alert severity="info" role="note">
      {children}
    </Alert>
  );
}
