import type { AuthService, AuthState } from './AuthService';

/** Stands in for real login. Tests can pass a starting state, such as a signed-in user. */
export function createMockAuthService(
  initialState: AuthState = { status: 'signedOut' },
): AuthService {
  return {
    initialise: async () => initialState,
    // The sign-in buttons do nothing until real login is built.
    signIn: async () => {},
    // Nothing is sent or stored. This needs the backend.
    requestAccount: async () => {},
    signOut: async () => {},
  };
}
