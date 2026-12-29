import { describe, expect, it } from 'vitest';
import { readAuthMode } from './env';
import { getLoginRequest } from './loginRequests';
import { isRole, ROLES } from './roles';

const scopes = ['openid', 'profile', 'email'];

describe('getLoginRequest', () => {
  it('sends the Microsoft hint only when one is set', () => {
    expect(getLoginRequest('microsoft', 'example.test')).toEqual({
      scopes,
      domainHint: 'example.test',
    });
    expect(getLoginRequest('microsoft', '')).toEqual({ scopes });
  });

  it('builds the Google, email and create account requests', () => {
    expect(getLoginRequest('google')).toEqual({ scopes, domainHint: 'Google' });
    expect(getLoginRequest('email', 'example.test')).toEqual({ scopes });
    expect(getLoginRequest('createAccount')).toEqual({ scopes, prompt: 'create' });
  });
});

describe('readAuthMode', () => {
  it('accepts mock mode', () => {
    expect(readAuthMode({ VITE_AUTH_MODE: 'mock' })).toBe('mock');
  });

  it('rejects a missing or unknown mode', () => {
    expect(() => readAuthMode({})).toThrow('VITE_AUTH_MODE');
    expect(() => readAuthMode({ VITE_AUTH_MODE: 'other' })).toThrow('VITE_AUTH_MODE');
  });

  it('names the settings missing in msal mode, including unchanged placeholders', () => {
    expect(() =>
      readAuthMode({
        VITE_AUTH_MODE: 'msal',
        VITE_ENTRA_AUTHORITY: 'https://<tenant-subdomain>.ciamlogin.com/',
        VITE_REDIRECT_URI: 'http://localhost:5173',
      }),
    ).toThrow('These settings are missing: VITE_ENTRA_CLIENT_ID, VITE_ENTRA_AUTHORITY.');
  });
});

describe('isRole', () => {
  it.each(ROLES)('accepts %s', (role) => {
    expect(isRole(role)).toBe(true);
  });

  it.each([undefined, null, '', 'admin', 'SuperUser', ['Admin']])('rejects %j', (value) => {
    expect(isRole(value)).toBe(false);
  });
});
