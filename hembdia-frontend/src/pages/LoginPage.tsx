import { AuthLayout } from '../components/AuthLayout';
import { SignInCard } from '../components/SignInCard';

export function LoginPage() {
  return (
    <AuthLayout title="Sign in">
      <SignInCard />
    </AuthLayout>
  );
}
