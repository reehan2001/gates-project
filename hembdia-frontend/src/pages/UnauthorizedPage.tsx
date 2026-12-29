import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import { MessagePage } from '../components/MessagePage';

export function UnauthorizedPage() {
  return (
    <MessagePage heading="You don't have access to this page">
      <Typography>If you think you should have access, contact your administrator.</Typography>
      <Button component={Link} to="/" variant="contained">
        Go to home
      </Button>
    </MessagePage>
  );
}
