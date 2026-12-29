import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AuthService } from '../auth/AuthService';
import { renderApp } from '../test/renderApp';

const buttons = [
  ['Continue with Microsoft', 'microsoft'],
  ['Continue with Google', 'google'],
  ['Continue with email', 'email'],
] as const;

function fakeService(overrides: Partial<AuthService> = {}): AuthService {
  return {
    initialise: async () => ({ status: 'signedOut' }),
    signIn: async () => {},
    requestAccount: async () => {},
    signOut: async () => {},
    ...overrides,
  };
}

describe('login page', () => {
  it('shows a loader, not the login page, while login is starting', async () => {
    renderApp('/login', fakeService({ initialise: () => new Promise(() => {}) }));
    expect(await screen.findByRole('progressbar', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();
  });

  it.each(buttons)('"%s" does nothing in mock mode', async (name) => {
    const router = renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name }));
    expect(router.state.location.pathname).toBe('/login');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name })).toBeEnabled();
  });

  it.each(buttons)('"%s" disables every sign-in button while in progress', async (name, method) => {
    const signIn = vi.fn(() => new Promise<void>(() => {}));
    renderApp('/login', fakeService({ signIn }));
    await userEvent.click(await screen.findByRole('button', { name }));
    expect(signIn).toHaveBeenCalledExactlyOnceWith(method);
    for (const [label] of buttons) {
      expect(screen.getByRole('button', { name: new RegExp(label) })).toBeDisabled();
    }
  });

  it('shows a plain message, not the raw error, when sign-in fails', async () => {
    const signIn = () => Promise.reject(new Error('raw detail'));
    renderApp('/login', fakeService({ signIn }));
    await userEvent.click(await screen.findByRole('button', { name: 'Continue with email' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't sign you in. Please try again.",
    );
    expect(screen.queryByText(/raw detail/)).not.toBeInTheDocument();
  });

  it.each([
    ['cancelled', 'Sign-in was cancelled. Please try again.'],
    ['failed', "We couldn't sign you in. Please try again."],
  ] as const)('shows a message when sign-in was %s', async (error, message) => {
    renderApp('/login', fakeService({ initialise: async () => ({ status: 'signedOut', error }) }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('shows only the three sign-in buttons', async () => {
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(
      buttons.map(([label]) => label),
    );
  });
});
