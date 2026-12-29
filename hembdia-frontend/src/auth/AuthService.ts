import type { AccountRequest } from './accountRequest';
import type { Role } from './roles';

export type LoginMethod = 'microsoft' | 'google' | 'email' | 'createAccount';

export type LoginError = 'cancelled' | 'failed';

export interface AuthUser {
  name: string;
  /** Null means the account has no recognised role and is waiting for approval. */
  role: Role | null;
  /**
   * True only for the Principal Investigator and co-investigators, who alone may see the Chicago
   * lab results. It comes from the login token, and the backend must check it again.
   */
  canSeeBiomarkers?: boolean;
}

export type AuthState =
  { status: 'signedOut'; error?: LoginError } | { status: 'signedIn'; user: AuthUser };

export interface AuthService {
  /** Finishes any sign-in in progress and reports who is signed in. */
  initialise: () => Promise<AuthState>;
  signIn: (method: LoginMethod) => Promise<void>;
  /** Sends a new person's details to the administrators. */
  requestAccount: (details: AccountRequest) => Promise<void>;
  signOut: () => Promise<void>;
}
