import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import logo from '../assets/hembdia-logo.svg';
import panelArt from '../assets/panel-art.svg';

/** Navy panel beside the sign-in card, or a small header above it on narrow screens. */
export function BrandPanel() {
  return (
    <Box
      component="header"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        display: 'flex',
        flexDirection: 'column',
        px: { xs: 3, md: 6, lg: 8 },
        py: { xs: 2.5, md: 6 },
      }}
    >
      <Box
        component="img"
        src={panelArt}
        alt=""
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '100%',
        }}
      />
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box component="img" src={logo} alt="" sx={{ height: { xs: 44, md: 60 } }} />
        <Box>
          <Typography
            sx={{ fontSize: { xs: '1.375rem', md: '1.75rem' }, fontWeight: 600, lineHeight: 1.2 }}
          >
            HeMBDia
          </Typography>
          <Typography sx={{ display: { md: 'none' }, fontSize: '0.875rem' }}>
            Heavy menstrual bleeding research platform
          </Typography>
        </Box>
      </Box>
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'relative',
          mt: '14vh',
          // Short laptop screens need the headline higher, clear of the artwork.
          '@media (max-height: 700px)': { mt: '5vh' },
          maxWidth: 480,
        }}
      >
        <Typography
          sx={{ fontSize: { md: '2rem', lg: '2.75rem' }, fontWeight: 600, lineHeight: 1.2 }}
        >
          Heavy menstrual bleeding research platform
        </Typography>
        <Box sx={{ width: 56, height: 4, mt: 3, borderRadius: 1, bgcolor: 'secondary.main' }} />
      </Box>
    </Box>
  );
}
