import { createContext, useContext } from 'react';
import type { AccountRequest } from './accountRequest';
import type { AuthState, LoginMethod } from './AuthService';

export interface AuthContextValue {
  state: AuthState;
  /** The sign-in button in progress, if any. */
  pendingMethod: LoginMethod | null;
  signIn: (method: LoginMethod) => Promise<void>;
  requestAccount: (details: AccountRequest) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
