/** A setup mistake. Its message is written by us, so it is safe to show on screen. */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

const REQUIRED_FOR_MSAL = [
  'VITE_ENTRA_CLIENT_ID',
  'VITE_ENTRA_AUTHORITY',
  'VITE_REDIRECT_URI',
] as const;

export type AuthEnv = Partial<
  Record<(typeof REQUIRED_FOR_MSAL)[number] | 'VITE_AUTH_MODE', string | undefined>
>;

/** Checks the login settings and stops with a clear message if any are wrong. */
export function readAuthMode(env: AuthEnv): 'mock' | 'msal' {
  const mode = env.VITE_AUTH_MODE;
  if (mode === 'mock') return mode;
  if (mode !== 'msal') {
    throw new ConfigError('Set VITE_AUTH_MODE to "mock" or "msal" in .env.local.');
  }

  // A value that still contains "<" is the placeholder from .env.example.
  const missing = REQUIRED_FOR_MSAL.filter((key) => !env[key]?.trim() || env[key].includes('<'));
  if (missing.length > 0) {
    throw new ConfigError(`These settings are missing: ${missing.join(', ')}.`);
  }
  return mode;
}
