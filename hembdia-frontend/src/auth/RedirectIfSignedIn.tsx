import { Navigate, Outlet, useLocation } from 'react-router';
import { safeReturnPath } from './safeReturnPath';
import { useAuth } from './useAuth';

/** Keeps signed-in users away from the login page. */
export function RedirectIfSignedIn() {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'signedOut') return <Outlet />;
  if (!state.user.role) return <Navigate to="/pending" replace />;

  const from: unknown = (location.state as { from?: unknown } | null)?.from;
  return <Navigate to={safeReturnPath(from)} replace />;
}
