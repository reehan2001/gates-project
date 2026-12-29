import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import { ThemeProvider } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { darkTheme, theme } from '../theme/theme';
import { useColourMode } from '../theme/useColourMode';
import { Icon } from './Icon';
import { NotificationsMenu } from './NotificationsMenu';
import { getUrgent, type Notification, type ParticipantRecord } from './records';
import { createRecordService, type RecordService } from './RecordService';
import { Sidebar } from './Sidebar';
import type { DataLoaderContext } from './useDataLoader';
import { UserMenu } from './UserMenu';

interface Loaded {
  service: RecordService;
  records: ParticipantRecord[];
  notifications: Notification[];
}

interface Notice {
  text: string;
  failed: boolean;
}

async function start(): Promise<Loaded> {
  const service = await createRecordService();
  const [records, notifications] = await Promise.all([service.load(), service.loadNotifications()]);
  return { service, records, notifications };
}

/** Menu and top bar around every Data Loader page. It also loads the data they share. */
export function DataLoaderLayout() {
  const { state } = useAuth();
  const { mode, toggle } = useColourMode();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    start().then(
      (result) => active && setLoaded(result),
      () => active && setLoadFailed(true),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  if (state.status !== 'signedIn' || !state.user.role) return null;

  function show(text: string, failed = false) {
    setNotice({ text, failed });
    setNoticeOpen(true);
  }

  const run: DataLoaderContext['run'] = async (change, message) => {
    if (!loaded) return false;
    try {
      const records = await change(loaded.service);
      setLoaded((current) => current && { ...current, records });
    } catch {
      show("That didn't work, and nothing was changed. Please try again.", true);
      return false;
    }
    show(message);
    return true;
  };

  async function markRead(ids: string[]) {
    if (!loaded) return;
    try {
      const notifications = await loaded.service.markNotificationsRead(ids);
      setLoaded((current) => current && { ...current, notifications });
    } catch {
      show("We couldn't update your notifications. Please try again.", true);
    }
  }

  const all = loaded?.records ?? [];
  const records = all.filter(({ deleted }) => !deleted);
  const deleted = all.filter((record) => record.deleted);

  return (
    <ThemeProvider theme={mode === 'dark' ? darkTheme : theme}>
      <Box
        sx={{
          color: 'text.primary',
          bgcolor: 'surface',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          minHeight: '100vh',
          height: { md: '100vh' },
        }}
      >
        <Sidebar issueCount={getUrgent(records).length} />
        <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <Box
            component="header"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              minHeight: 56,
              px: { xs: 2, md: 3 },
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            <Typography sx={{ flexGrow: 1, fontSize: '1.125rem', fontWeight: 700 }}>
              Data Loader workspace
            </Typography>
            <IconButton
              aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggle}
              sx={{ color: 'text.primary' }}
            >
              <Icon name={mode === 'dark' ? 'sun' : 'moon'} size={22} />
            </IconButton>
            <NotificationsMenu
              notifications={loaded?.notifications ?? []}
              onRead={(ids) => void markRead(ids)}
            />
            <UserMenu user={state.user} />
          </Box>
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              minHeight: 0,
              overflowY: { md: 'auto' },
              bgcolor: 'surface',
              px: { xs: 2, md: 3 },
              py: 2,
            }}
          >
            {loadFailed && (
              <Alert
                severity="error"
                action={
                  <Button
                    color="inherit"
                    onClick={() => {
                      setLoadFailed(false);
                      setAttempt(attempt + 1);
                    }}
                  >
                    Try again
                  </Button>
                }
              >
                We couldn&apos;t load the records.
              </Alert>
            )}
            {!loaded && !loadFailed && <CircularProgress aria-label="Loading records" />}
            {loaded && <Outlet context={{ records, deleted, run } satisfies DataLoaderContext} />}
          </Box>
        </Box>
        <Snackbar
          open={noticeOpen}
          autoHideDuration={notice?.failed ? null : 6000}
          onClose={(_, reason) => reason !== 'clickaway' && setNoticeOpen(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            severity={notice?.failed ? 'error' : 'success'}
            role={notice?.failed ? 'alert' : 'status'}
            onClose={() => setNoticeOpen(false)}
            sx={{ border: 1, borderColor: 'divider', boxShadow: 3 }}
          >
            {notice?.text}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}
