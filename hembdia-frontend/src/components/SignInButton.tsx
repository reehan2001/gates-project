import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

interface SignInButtonProps {
  label: string;
  logo: string;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

export function SignInButton({ label, logo, loading, disabled, onClick }: SignInButtonProps) {
  return (
    <Button
      fullWidth
      variant="outlined"
      loading={loading}
      loadingPosition="start"
      disabled={disabled}
      onClick={onClick}
      startIcon={<Box component="img" src={logo} alt="" sx={{ width: 20, height: 20 }} />}
      sx={{
        minHeight: 52,
        fontSize: '1rem',
        color: 'text.primary',
        borderColor: 'outline',
        bgcolor: 'background.paper',
        '&:hover': { borderColor: 'primary.main', bgcolor: 'surface' },
      }}
    >
      {label}
    </Button>
  );
}
