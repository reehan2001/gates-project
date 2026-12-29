import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createAuthService } from '../auth/createAuthService';
import { Providers } from './providers';
import { routes } from './router';

const router = createBrowserRouter(routes);
const authService = createAuthService();

export function App() {
  return (
    <Providers authService={authService}>
      <RouterProvider router={router} />
    </Providers>
  );
}
