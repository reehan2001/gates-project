import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useState } from 'react';
import { useAuth } from '../auth/useAuth';

export function SignOutButton() {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setFailed(false);
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {failed && (
        <Alert severity="error">
          We couldn&apos;t sign you out. You are still signed in. Please try again.
        </Alert>
      )}
      <Button variant="outlined" loading={signingOut} onClick={() => void handleClick()}>
        Sign out
      </Button>
    </>
  );
}
