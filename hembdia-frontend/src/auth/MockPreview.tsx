import { Outlet, useNavigate } from 'react-router';
import type { Role } from './roles';
import { AuthContext, useAuth } from './useAuth';

/**
 * Lets a developer open a role's pages by address while real login is not connected.
 * It does nothing outside mock mode, and builds never use mock mode.
 */
export function MockPreview({ role }: { role: Role }) {
  const auth = useAuth();
  const navigate = useNavigate();

  if (import.meta.env.VITE_AUTH_MODE !== 'mock' || auth.state.status === 'signedIn') {
    return <Outlet />;
  }
  return (
    <AuthContext
      value={{
        ...auth,
        state: {
          status: 'signedIn',
          user: { name: 'Test user', role, canSeeBiomarkers: role === 'Doctor' },
        },
        signOut: async () => {
          await navigate('/login');
        },
      }}
    >
      <Outlet />
    </AuthContext>
  );
}
