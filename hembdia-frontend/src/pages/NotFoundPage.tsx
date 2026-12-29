import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import { MessagePage } from '../components/MessagePage';

export function NotFoundPage() {
  return (
    <MessagePage heading="Page not found">
      <Typography>Check the address, or go back to the home page.</Typography>
      <Button component={Link} to="/" variant="contained">
        Go to home
      </Button>
    </MessagePage>
  );
}
