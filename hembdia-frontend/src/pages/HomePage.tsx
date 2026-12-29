import Typography from '@mui/material/Typography';
import { Navigate } from 'react-router';
import { roleLabels } from '../auth/roles';
import { useAuth } from '../auth/useAuth';
import { MessagePage } from '../components/MessagePage';
import { SignOutButton } from '../components/SignOutButton';

export function HomePage() {
  const { state } = useAuth();
  if (state.status !== 'signedIn' || !state.user.role) return null;
  if (state.user.role === 'DataLoader') return <Navigate to="/dataloader" replace />;
  if (state.user.role === 'Doctor') return <Navigate to="/doctor" replace />;

  return (
    <MessagePage heading="Home">
      <Typography>Name: {state.user.name}</Typography>
      <Typography>Role: {roleLabels[state.user.role]}</Typography>
      <SignOutButton />
    </MessagePage>
  );
}
