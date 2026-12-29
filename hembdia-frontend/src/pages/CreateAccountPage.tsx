import { useState } from 'react';
import type { AccountRequest } from '../auth/accountRequest';
import { AccountRequestForm } from '../components/AccountRequestForm';
import { AccountRequestSent } from '../components/AccountRequestSent';
import { AuthLayout } from '../components/AuthLayout';

export function CreateAccountPage() {
  // Kept in memory only, so the details never reach the URL or browser storage.
  const [sent, setSent] = useState<AccountRequest | null>(null);

  return (
    <AuthLayout title={sent ? 'Request sent' : 'Create an account'}>
      {sent ? <AccountRequestSent details={sent} /> : <AccountRequestForm onSent={setSent} />}
    </AuthLayout>
  );
}
