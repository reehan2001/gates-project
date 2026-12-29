import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { NavLink } from 'react-router';
import logo from '../assets/hembdia-logo.svg';
import { Icon, type IconName } from './Icon';

export interface MenuLink {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  /** How many items need work. Shown beside the label when above zero. */
  count?: number;
}

/** Navy menu at the side, or across the top on narrow screens. */
export function Sidebar({ label: menuLabel, links }: { label: string; links: MenuLink[] }) {
  return (
    <Box
      component="nav"
      aria-label={menuLabel}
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
          gridTemplateColumns: { xs: `repeat(${links.length}, 1fr)`, md: '1fr' },
          gap: 0.5,
        }}
      >
        {links.map(({ to, label, icon, end, count = 0 }) => (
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
            {count > 0 && (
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
                {count}
              </Box>
            )}
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}
