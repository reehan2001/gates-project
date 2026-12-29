import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';

interface MessagePageProps {
  heading: string;
  children?: ReactNode;
}

/** A simple page with the HeMBDia header, one heading and a short message. */
export function MessagePage({ heading, children }: MessagePageProps) {
  return (
    <>
      <title>{`${heading} - HeMBDia`}</title>
      <AppHeader />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 5, md: 10 } }}>
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="h1">{heading}</Typography>
          {children}
        </Stack>
      </Container>
    </>
  );
}
