import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { Icon, type IconName } from './Icon';

interface CountCardProps {
  to: string;
  icon: IconName;
  colour: 'warning' | 'error' | 'success' | 'primary';
  label: string;
  count: number;
}

/** A number on an overview page. It opens the matching list. */
export function CountCard({ to, icon, colour, label, count }: CountCardProps) {
  return (
    <Card
      sx={{
        boxShadow: 'none',
        transition: 'border-color 150ms, box-shadow 150ms',
        '&:hover': { borderColor: 'primary.main', boxShadow: 2 },
      }}
    >
      <CardActionArea
        component={RouterLink}
        to={to}
        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.75, height: '100%' }}
      >
        <Box
          aria-hidden
          sx={(theme) => ({
            display: 'grid',
            placeItems: 'center',
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: 2,
            color: `${colour}.dark`,
            bgcolor: alpha(theme.palette[colour].main, 0.12),
          })}
        >
          <Icon name={icon} />
        </Box>
        <Box sx={{ flexGrow: 1 }}>
          <Typography component="span" variant="body2" sx={{ display: 'block' }}>
            {label}
          </Typography>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: '1.5rem', fontWeight: 600, lineHeight: 1.2 }}
          >
            {count}
          </Typography>
        </Box>
      </CardActionArea>
    </Card>
  );
}
