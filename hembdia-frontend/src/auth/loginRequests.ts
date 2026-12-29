import type { LoginMethod } from './AuthService';

export interface LoginRequest {
  scopes: string[];
  domainHint?: string;
  prompt?: string;
}

const scopes = ['openid', 'profile', 'email'];

/** Every sign-in request is defined here so it can be changed in one place. */
export function getLoginRequest(method: LoginMethod, microsoftDomainHint = ''): LoginRequest {
  switch (method) {
    case 'microsoft': {
      const domainHint = microsoftDomainHint.trim();
      return domainHint ? { scopes, domainHint } : { scopes };
    }
    case 'google':
      return { scopes, domainHint: 'Google' };
    case 'email':
      return { scopes };
    case 'createAccount':
      return { scopes, prompt: 'create' };
  }
}
