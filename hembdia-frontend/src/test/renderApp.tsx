import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Providers } from '../app/providers';
import { routes } from '../app/router';
import type { AuthService } from '../auth/AuthService';
import { createMockAuthService } from '../auth/mockAuthService';

/** Renders the whole app at a path, signed out unless another service is given. */
export function renderApp(
  path: string | { pathname: string; state: unknown },
  service: AuthService = createMockAuthService(),
  routeList = routes,
) {
  const router = createMemoryRouter(routeList, { initialEntries: [path] });
  const authService = Promise.resolve(service);
  render(
    <Providers authService={authService}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}
