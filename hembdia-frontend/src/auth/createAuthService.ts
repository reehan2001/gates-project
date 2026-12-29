import type { AuthService } from './AuthService';
import { ConfigError, readAuthMode } from './env';

export async function createAuthService(): Promise<AuthService> {
  readAuthMode(import.meta.env);

  // Vite replaces this value when building, which removes the mock from msal builds.
  if (import.meta.env.VITE_AUTH_MODE === 'mock') {
    const { createMockAuthService } = await import('./mockAuthService');
    return createMockAuthService();
  }

  throw new ConfigError('Microsoft sign-in is not available yet. Use VITE_AUTH_MODE=mock.');
}
