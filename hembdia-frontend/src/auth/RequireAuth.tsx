import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './useAuth';

interface RequireAuthProps {
  /** "role" is for approved users. "noRole" is for users waiting for approval. */
  allow: 'role' | 'noRole';
}

/** Controls what is shown only. The backend must enforce access. */
export function RequireAuth({ allow }: RequireAuthProps) {
  const { state } = useAuth();
  const { pathname, search, hash } = useLocation();

  if (state.status === 'signedOut') {
    return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />;
  }
  if (allow === 'role' && !state.user.role) return <Navigate to="/pending" replace />;
  if (allow === 'noRole' && state.user.role) return <Navigate to="/" replace />;
  return <Outlet />;
}
