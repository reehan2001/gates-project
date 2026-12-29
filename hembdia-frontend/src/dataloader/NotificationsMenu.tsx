import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from './Icon';
import { formatDateTime, type Notification } from './records';

interface NotificationsMenuProps {
  recordsPath: string;
  notifications: Notification[];
  onRead: (ids: string[]) => void;
}

/** The bell. It lists messages from the other roles. */
export function NotificationsMenu({ recordsPath, notifications, onRead }: NotificationsMenuProps) {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const unread = notifications.filter(({ read }) => !read);

  return (
    <>
      <IconButton
        aria-label={`Notifications, ${unread.length} unread`}
        aria-haspopup="dialog"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ color: 'text.primary' }}
      >
        <Badge badgeContent={unread.length} color="error">
          <Icon name="bell" size={24} />
        </Badge>
      </IconButton>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Notifications',
            sx: { width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: 2, mt: 0.5 },
          },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 52,
            px: 2,
          }}
        >
          <Typography variant="h2" sx={{ fontSize: '1rem' }}>
            Notifications
          </Typography>
          {unread.length > 0 && (
            <Button size="small" onClick={() => onRead(unread.map(({ id }) => id))}>
              Mark all as read
            </Button>
          )}
        </Box>
        {notifications.length === 0 && (
          <Typography sx={{ px: 2, pb: 2 }}>You have no messages.</Typography>
        )}
        {notifications.map(({ id, from, text, at, read, studyId }) => (
          <ButtonBase
            key={id}
            onClick={() => {
              if (!read) onRead([id]);
              setAnchor(null);
              if (studyId) void navigate(`${recordsPath}/${studyId}`);
            }}
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1.5,
              width: '100%',
              textAlign: 'left',
              px: 2,
              py: 1.5,
              borderTop: 1,
              borderColor: 'divider',
              bgcolor: read ? undefined : 'surface',
              '&:hover': { bgcolor: 'divider' },
            }}
          >
            <Avatar
              aria-hidden
              sx={{
                width: 34,
                height: 34,
                fontSize: '0.875rem',
                bgcolor: from === 'Doctor' ? 'primary.main' : 'secondary.main',
                color: from === 'Doctor' ? 'primary.contrastText' : 'secondary.contrastText',
              }}
            >
              {from.charAt(0)}
            </Avatar>
            <span>
              <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                <strong>{from}</strong>
                {!read && ' (new)'}
              </Typography>
              <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                {text}
              </Typography>
              <Typography component="span" variant="caption" color="textSecondary">
                {formatDateTime(at)}
              </Typography>
            </span>
          </ButtonBase>
        ))}
      </Popover>
    </>
  );
}
