import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import emailLogo from '../assets/email.svg';
import googleLogo from '../assets/google.svg';
import microsoftLogo from '../assets/microsoft.svg';
import type { LoginError } from '../auth/AuthService';
import { useAuth } from '../auth/useAuth';
import { SignInButton } from './SignInButton';

const signInOptions = [
  { method: 'microsoft', label: 'Continue with Microsoft', logo: microsoftLogo },
  { method: 'google', label: 'Continue with Google', logo: googleLogo },
  { method: 'email', label: 'Continue with email', logo: emailLogo },
] as const;

const errorMessages: Record<LoginError, string> = {
  cancelled: 'Sign-in was cancelled. Please try again.',
  failed: "We couldn't sign you in. Please try again.",
};

export function SignInCard() {
  const { state, pendingMethod, signIn } = useAuth();
  const error = state.status === 'signedOut' ? state.error : undefined;
  const busy = pendingMethod !== null;

  return (
    <Card>
      <Stack spacing={3} sx={{ px: { xs: 3, sm: 5 }, py: { xs: 4, sm: 5 } }}>
        <Typography variant="h1">Sign in</Typography>
        {error && <Alert severity="error">{errorMessages[error]}</Alert>}
        <Stack spacing={1.5}>
          {signInOptions.map(({ method, label, logo }) => (
            <SignInButton
              key={method}
              label={label}
              logo={logo}
              loading={pendingMethod === method}
              disabled={busy}
              onClick={() => void signIn(method)}
            />
          ))}
        </Stack>
      </Stack>
      <Divider />
      <Box sx={{ px: { xs: 3, sm: 5 }, py: 3, bgcolor: 'surface' }}>
        <Typography>
          New here?{' '}
          <Link component={RouterLink} to="/create-account" sx={{ fontWeight: 600 }}>
            Create an account
          </Link>
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          An administrator must approve new accounts.
        </Typography>
      </Box>
    </Card>
  );
}
