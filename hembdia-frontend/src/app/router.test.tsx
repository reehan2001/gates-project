import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RouteObject } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockAuthService } from '../auth/mockAuthService';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireRole } from '../auth/RequireRole';
import { roleLabels, ROLES, type Role } from '../auth/roles';
import { safeReturnPath } from '../auth/safeReturnPath';
import { renderApp } from '../test/renderApp';
import { routes } from './router';

const PENDING = 'Your account is waiting for approval';
const UNAUTHORIZED = "You don't have access to this page";

function serviceFor(role: Role | null) {
  return createMockAuthService({ status: 'signedIn', user: { name: 'Test user', role } });
}

const findHeading = (name: string) => screen.findByRole('heading', { level: 1, name });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('signed out', () => {
  it.each([
    ['/', 'Sign in', '/login'],
    ['/login', 'Sign in', '/login'],
    ['/create-account', 'Create an account', '/create-account'],
    ['/pending', 'Sign in', '/login'],
    ['/unauthorized', UNAUTHORIZED, '/unauthorized'],
    ['/no-such-page', 'Page not found', '/no-such-page'],
  ])('%s shows "%s"', async (path, heading, finalPath) => {
    const router = renderApp(path);
    expect(await findHeading(heading)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(finalPath);
  });
});

describe.each(ROLES)('signed in as %s', (role) => {
  const hasWorkspace = role === 'DataLoader' || role === 'Doctor';
  const home = hasWorkspace ? 'Overview' : 'Home';

  it.each([
    ['/', home],
    ['/login', home],
    ['/create-account', home],
    ['/pending', home],
    ['/unauthorized', UNAUTHORIZED],
    ['/no-such-page', 'Page not found'],
  ])('%s shows "%s"', async (path, heading) => {
    renderApp(path, serviceFor(role));
    expect(await findHeading(heading)).toBeInTheDocument();
  });

  it('shows the name and role, and signs out to the login page', async () => {
    // Mock mode would reopen the preview after signing out.
    vi.stubEnv('VITE_AUTH_MODE', 'msal');
    const router = renderApp('/', serviceFor(role));
    expect(await screen.findByText(/Test user$/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${roleLabels[role]}$`))).toBeInTheDocument();
    if (hasWorkspace) {
      await userEvent.click(screen.getByRole('button', { name: /Account menu/ }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    } else {
      await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    }
    expect(await findHeading('Sign in')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });
});

describe('signed in with no role', () => {
  it.each([
    ['/', PENDING],
    ['/login', PENDING],
    ['/pending', PENDING],
    ['/unauthorized', UNAUTHORIZED],
    ['/no-such-page', 'Page not found'],
  ])('%s shows "%s"', async (path, heading) => {
    renderApp(path, serviceFor(null));
    expect(await findHeading(heading)).toBeInTheDocument();
  });

  it('can sign out from the pending page', async () => {
    renderApp('/pending', serviceFor(null));
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await findHeading('Sign in')).toBeInTheDocument();
  });
});

describe('sign-out problems', () => {
  it.each(['Viewer', null] as const)(
    'tells role %s when sign-out fails, then retries',
    async (role) => {
      const signOut = vi.fn(async () => {});
      signOut.mockRejectedValueOnce(new Error('raw detail'));
      renderApp(role ? '/' : '/pending', { ...serviceFor(role), signOut });
      await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        "We couldn't sign you out. You are still signed in. Please try again.",
      );
      expect(screen.queryByText(/raw detail/)).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
      expect(await findHeading('Sign in')).toBeInTheDocument();
    },
  );
});

describe('RequireRole', () => {
  const withAdminPage: RouteObject[] = [
    {
      element: <RequireAuth allow="role" />,
      children: [
        {
          element: <RequireRole roles={['Admin']} />,
          children: [{ path: '/admin-test', element: <h1>Admin test page</h1> }],
        },
      ],
    },
    ...routes,
  ];

  it.each([
    ['Admin', 'Admin test page'],
    ['Doctor', UNAUTHORIZED],
    ['Viewer', UNAUTHORIZED],
    ['DataLoader', UNAUTHORIZED],
    [null, PENDING],
  ] as const)('role %s sees "%s"', async (role, heading) => {
    renderApp('/admin-test', serviceFor(role), withAdminPage);
    expect(await findHeading(heading)).toBeInTheDocument();
  });

  it('remembers the page first asked for when sending someone to login', async () => {
    const router = renderApp('/admin-test?a=1', createMockAuthService(), withAdminPage);
    await findHeading('Sign in');
    expect(router.state.location.state).toEqual({ from: '/admin-test?a=1' });
  });

  it.each([
    ['/admin-test', 'Admin test page'],
    ['https://evil.test/', 'Home'],
  ])('after signing in, return path %s leads to "%s"', async (from, heading) => {
    renderApp({ pathname: '/login', state: { from } }, serviceFor('Admin'), withAdminPage);
    expect(await findHeading(heading)).toBeInTheDocument();
  });
});

describe('safeReturnPath', () => {
  it('keeps paths inside the app', () => {
    expect(safeReturnPath('/pending?a=1#b')).toBe('/pending?a=1#b');
  });

  it.each([
    undefined,
    null,
    42,
    '',
    'pending',
    'https://evil.test/',
    '//evil.test',
    '/\\evil.test',
    '/\t/evil.test',
    '/.//evil.test',
    'javascript:alert(1)',
  ])('rejects %j', (value) => {
    expect(safeReturnPath(value)).toBe('/');
  });
});
