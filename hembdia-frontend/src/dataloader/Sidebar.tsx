import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { NavLink } from 'react-router';
import logo from '../assets/hembdia-logo.svg';
import { Icon, type IconName } from './Icon';

const links: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/dataloader', label: 'Overview', icon: 'overview', end: true },
  { to: '/dataloader/participants', label: 'Participants', icon: 'participants' },
  { to: '/dataloader/issues', label: 'Issues', icon: 'issues' },
  { to: '/dataloader/import', label: 'Import', icon: 'import' },
  { to: '/dataloader/recycle-bin', label: 'Recycle bin', icon: 'trash' },
];

/** Navy menu at the side, or across the top on narrow screens. */
export function Sidebar({ issueCount }: { issueCount: number }) {
  return (
    <Box
      component="nav"
      aria-label="Data Loader"
      sx={{
        bgcolor: 'menu',
        color: 'common.white',
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 1, md: 3 },
        width: { md: 208 },
        flexShrink: 0,
        px: 1.5,
        py: { xs: 1, md: 2 },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1 }}>
        <Box component="img" src={logo} alt="" sx={{ height: { xs: 28, md: 38 } }} />
        <Typography sx={{ fontSize: '1.125rem', fontWeight: 600 }}>HeMBDia</Typography>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(5, 1fr)', md: '1fr' },
          gap: 0.5,
        }}
      >
        {links.map(({ to, label, icon, end }) => (
          <ButtonBase
            key={to}
            component={NavLink}
            to={to}
            end={end}
            sx={(theme) => ({
              justifyContent: { xs: 'center', md: 'flex-start' },
              flexDirection: { xs: 'column', md: 'row' },
              gap: { xs: 0.25, md: 1.5 },
              px: { xs: 0.5, md: 1.5 },
              minHeight: 44,
              borderRadius: 1.5,
              fontSize: { xs: '0.6875rem', md: '0.9375rem' },
              fontWeight: 500,
              transition: 'background-color 150ms',
              '&:hover': { bgcolor: alpha(theme.palette.common.white, 0.08) },
              '&.active': { bgcolor: alpha(theme.palette.common.white, 0.16), fontWeight: 600 },
              '&.Mui-focusVisible': { outlineColor: theme.palette.common.white },
            })}
          >
            <Icon name={icon} />
            {label}
            {to.endsWith('issues') && issueCount > 0 && (
              <Box
                component="span"
                sx={{
                  ml: { md: 'auto' },
                  display: { xs: 'none', md: 'inline' },
                  px: 1,
                  borderRadius: 5,
                  fontSize: '0.75rem',
                  bgcolor: 'secondary.main',
                  color: 'secondary.contrastText',
                }}
              >
                {issueCount}
              </Box>
            )}
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}
