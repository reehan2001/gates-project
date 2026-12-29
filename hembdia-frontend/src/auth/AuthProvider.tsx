import Typography from '@mui/material/Typography';
import { useEffect, useState, type ReactNode } from 'react';
import { FullPageLoader } from '../components/FullPageLoader';
import { MessagePage } from '../components/MessagePage';
import type { AuthService, AuthState, LoginMethod } from './AuthService';
import { ConfigError } from './env';
import { AuthContext, type AuthContextValue } from './useAuth';

interface AuthProviderProps {
  /** Must be the same promise on every render. */
  authService: Promise<AuthService>;
  children: ReactNode;
}

type Startup = { service: AuthService; state: AuthState } | { problem: string } | null;

async function start(authService: Promise<AuthService>): Promise<Startup> {
  let service: AuthService;
  try {
    service = await authService;
  } catch (error) {
    const problem = error instanceof ConfigError ? error.message : 'Please try again later.';
    return { problem };
  }
  try {
    return { service, state: await service.initialise() };
  } catch {
    return { service, state: { status: 'signedOut', error: 'failed' } };
  }
}

export function AuthProvider({ authService, children }: AuthProviderProps) {
  const [startup, setStartup] = useState<Startup>(null);
  const [pendingMethod, setPendingMethod] = useState<LoginMethod | null>(null);

  useEffect(() => {
    let active = true;
    void start(authService).then((result) => {
      if (active) setStartup(result);
    });
    return () => {
      active = false;
    };
  }, [authService]);

  if (!startup) return <FullPageLoader />;
  if ('problem' in startup) {
    return (
      <MessagePage heading="HeMBDia could not start">
        <Typography>{startup.problem}</Typography>
      </MessagePage>
    );
  }

  const { service, state } = startup;
  const setState = (next: AuthState) => setStartup({ service, state: next });

  const value: AuthContextValue = {
    state,
    pendingMethod,
    signIn: async (method) => {
      setState({ status: 'signedOut' });
      setPendingMethod(method);
      try {
        await service.signIn(method);
      } catch {
        setState({ status: 'signedOut', error: 'failed' });
      } finally {
        setPendingMethod(null);
      }
    },
    requestAccount: (details) => service.requestAccount(details),
    signOut: async () => {
      await service.signOut();
      setState({ status: 'signedOut' });
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
