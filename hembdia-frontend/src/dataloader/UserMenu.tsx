import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import { useRef, useState } from 'react';
import type { AuthUser } from '../auth/AuthService';
import { displayName } from '../auth/displayName';
import { roleLabels } from '../auth/roles';
import { useAuth } from '../auth/useAuth';
import { HiddenText } from './HiddenText';
import { Icon } from './Icon';

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase())
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join('');

/** The signed-in person's photo and name, with sign-out. */
export function UserMenu({ user }: { user: AuthUser }) {
  const { signOut } = useAuth();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [photo, setPhoto] = useState<string>();
  const [problem, setProblem] = useState('');
  const input = useRef<HTMLInputElement>(null);

  // The photo lasts until the page is refreshed. Keeping it needs the backend.
  function choosePhoto(file: File | undefined) {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setProblem('Choose a JPEG or PNG photo smaller than 5 MB.');
      return;
    }
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
  }

  async function handleSignOut() {
    setAnchor(null);
    try {
      await signOut();
    } catch {
      setProblem("We couldn't sign you out. You are still signed in. Please try again.");
    }
  }

  return (
    <>
      <ButtonBase
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ gap: 1.25, px: 1, py: 0.5, borderRadius: 2, '&:hover': { bgcolor: 'surface' } }}
      >
        <Avatar
          src={photo}
          alt=""
          aria-hidden
          sx={{ width: 36, height: 36, fontSize: '0.875rem', bgcolor: 'primary.main' }}
        >
          {getInitials(user.name.replace(/^dr\b\.?\s*/i, ''))}
        </Avatar>
        <Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'left' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
            {displayName(user)}
          </Typography>
          <Typography variant="caption" color="textSecondary" sx={{ lineHeight: 1.3 }}>
            {user.role && roleLabels[user.role]}
          </Typography>
        </Box>
        <HiddenText>Account menu</HiddenText>
        <Icon name="down" size={16} />
      </ButtonBase>
      <Menu
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 190, borderRadius: 2, mt: 0.5 } } }}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null);
            input.current?.click();
          }}
        >
          Change photo
        </MenuItem>
        <MenuItem onClick={() => void handleSignOut()}>Sign out</MenuItem>
      </Menu>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        hidden
        aria-label="Profile photo"
        onChange={(event) => {
          choosePhoto(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <Snackbar
        open={Boolean(problem)}
        onClose={(_, reason) => reason !== 'clickaway' && setProblem('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setProblem('')}>
          {problem}
        </Alert>
      </Snackbar>
    </>
  );
}
