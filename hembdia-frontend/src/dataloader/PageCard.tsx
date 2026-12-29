import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import { useId, type ReactNode } from 'react';

interface PageCardProps {
  title: string;
  /** Sits at the right of the title. */
  action?: ReactNode;
  /** Adds padding. Leave it out for lists and tables that run edge to edge. */
  padded?: boolean;
  /** Fills the space left on wide screens, and scrolls inside when it is too long. */
  fill?: boolean;
  children: ReactNode;
}

export function PageCard({ title, action, padded = false, fill = false, children }: PageCardProps) {
  const id = useId();
  return (
    <Card
      component="section"
      aria-labelledby={id}
      sx={{
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        ...(fill && { flex: { md: '1 1 0' } }),
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          px: 2,
          minHeight: 46,
          flexShrink: 0,
        }}
      >
        <Typography variant="h2" id={id} sx={{ fontSize: '1rem' }}>
          {title}
        </Typography>
        {action}
      </Box>
      <Box
        // Lets keyboard users scroll a card that has nothing to focus inside it.
        {...(fill && { tabIndex: 0, role: 'group', 'aria-labelledby': id })}
        sx={{
          ...(padded && { px: 2, pb: 2 }),
          ...(fill && { flex: { md: '1 1 0' }, minHeight: 0, overflowY: { md: 'auto' } }),
        }}
      >
        {children}
      </Box>
    </Card>
  );
}
