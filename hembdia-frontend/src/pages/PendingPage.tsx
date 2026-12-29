import Typography from '@mui/material/Typography';
import { MessagePage } from '../components/MessagePage';
import { SignOutButton } from '../components/SignOutButton';

export function PendingPage() {
  return (
    <MessagePage heading="Your account is waiting for approval">
      <Typography>
        An administrator must approve your account. Once they have, sign in again to continue.
      </Typography>
      <SignOutButton />
    </MessagePage>
  );
}
