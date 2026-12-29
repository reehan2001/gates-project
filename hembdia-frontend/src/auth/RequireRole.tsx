import { Navigate, Outlet } from 'react-router';
import type { Role } from './roles';
import { useAuth } from './useAuth';

/** Limits pages to certain roles. Use it inside RequireAuth. */
export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const { state } = useAuth();
  const role = state.status === 'signedIn' ? state.user.role : null;

  if (!role || !roles.includes(role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}
