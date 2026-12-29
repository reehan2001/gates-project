import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import successIcon from '../assets/success.svg';
import type { AccountRequest } from '../auth/accountRequest';

export function AccountRequestSent({ details }: { details: AccountRequest }) {
  const heading = useRef<HTMLHeadingElement>(null);

  // The form has gone, so move focus here for keyboard and screen reader users.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <Card>
      <Stack spacing={2.5} sx={{ px: { xs: 3, sm: 5 }, py: { xs: 4, sm: 5 } }}>
        <Box component="img" src={successIcon} alt="" sx={{ width: 56, height: 56 }} />
        <Typography variant="h1" ref={heading} tabIndex={-1} sx={{ outline: 'none' }}>
          Request sent
        </Typography>
        <Typography>
          Thank you, {details.firstName}. Your details have been sent to an administrator for
          approval.
        </Typography>
        <Typography sx={{ overflowWrap: 'anywhere' }}>
          Once your account is approved, we will notify you at <strong>{details.email}</strong>.
        </Typography>
        <Button
          component={RouterLink}
          to="/login"
          variant="outlined"
          fullWidth
          sx={{ minHeight: 52, fontSize: '1rem' }}
        >
          Back to sign in
        </Button>
      </Stack>
    </Card>
  );
}
