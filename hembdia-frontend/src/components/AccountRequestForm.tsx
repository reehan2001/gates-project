import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type SubmitEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  trimAccountRequest,
  validateAccountRequest,
  type AccountRequest,
  type AccountRequestErrors,
} from '../auth/accountRequest';
import { useAuth } from '../auth/useAuth';

const fields = [
  { name: 'firstName', label: 'First name', type: 'text', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', type: 'text', autoComplete: 'family-name' },
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
] as const;

interface AccountRequestFormProps {
  onSent: (details: AccountRequest) => void;
}

export function AccountRequestForm({ onSent }: AccountRequestFormProps) {
  const { requestAccount } = useAuth();
  const [values, setValues] = useState<AccountRequest>({ firstName: '', lastName: '', email: '' });
  const [errors, setErrors] = useState<AccountRequestErrors>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const details = trimAccountRequest(values);
    const problems = validateAccountRequest(details);
    setErrors(problems);
    setFailed(false);

    const firstProblem = fields.find(({ name }) => problems[name]);
    if (firstProblem) {
      form.querySelector<HTMLInputElement>(`[name="${firstProblem.name}"]`)?.focus();
      return;
    }

    setSending(true);
    try {
      await requestAccount(details);
      onSent(details);
    } catch {
      setFailed(true);
      setSending(false);
    }
  }

  return (
    <Card>
      <Stack
        component="form"
        noValidate
        onSubmit={(event: SubmitEvent<HTMLFormElement>) => void handleSubmit(event)}
        spacing={2.5}
        sx={{ px: { xs: 3, sm: 5 }, py: { xs: 4, sm: 5 } }}
      >
        <Box>
          <Typography variant="h1">Create an account</Typography>
          <Typography sx={{ color: 'text.secondary', mt: 1 }}>
            Enter your details. An administrator will review them before you can sign in.
          </Typography>
        </Box>
        {failed && (
          <Alert severity="error">We couldn&apos;t send your details. Please try again.</Alert>
        )}
        {fields.map(({ name, label, type, autoComplete }) => (
          <TextField
            key={name}
            name={name}
            label={label}
            type={type}
            autoComplete={autoComplete}
            required
            fullWidth
            disabled={sending}
            value={values[name]}
            onChange={(event) => {
              setValues({ ...values, [name]: event.target.value });
              setErrors({ ...errors, [name]: undefined });
            }}
            error={Boolean(errors[name])}
            helperText={errors[name]}
            // Every field is required, so the asterisks would add nothing.
            slotProps={{ inputLabel: { required: false }, htmlInput: { maxLength: 254 } }}
          />
        ))}
        <Button
          type="submit"
          variant="contained"
          fullWidth
          loading={sending}
          loadingPosition="start"
          sx={{ minHeight: 52, fontSize: '1rem' }}
        >
          Send for approval
        </Button>
      </Stack>
      <Divider />
      <Box sx={{ px: { xs: 3, sm: 5 }, py: 3, bgcolor: 'surface' }}>
        <Typography>
          Already have an account?{' '}
          <Link component={RouterLink} to="/login" sx={{ fontWeight: 600 }}>
            Sign in
          </Link>
        </Typography>
      </Box>
    </Card>
  );
}
