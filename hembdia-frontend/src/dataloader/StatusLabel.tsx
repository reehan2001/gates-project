import Box from '@mui/material/Box';
import { alpha } from '@mui/material/styles';

export type Tone = 'good' | 'waiting' | 'bad' | 'neutral';

const palette = { good: 'success', waiting: 'warning', bad: 'error', neutral: 'primary' } as const;

/** A tinted pill with words. The words carry the meaning, so colour is never needed. */
export function StatusLabel({ tone, children }: { tone: Tone; children: string }) {
  return (
    <Box
      component="span"
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        justifySelf: 'start',
        gap: 0.75,
        px: 1.25,
        py: 0.25,
        borderRadius: 5,
        fontSize: '0.8125rem',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        bgcolor: alpha(theme.palette[palette[tone]].main, 0.1),
      })}
    >
      <Box
        component="span"
        aria-hidden
        sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: `${palette[tone]}.main` }}
      />
      {children}
    </Box>
  );
}
