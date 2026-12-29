import { Navigate, Outlet, useOutletContext } from 'react-router';
import { useBiomarkerAccess } from './useBiomarkerAccess';

/** Sends doctors who may not see Chicago lab results away. Use it inside DoctorLayout. */
export function RequireBiomarkerAccess() {
  const context = useOutletContext();
  if (!useBiomarkerAccess()) return <Navigate to="/unauthorized" replace />;
  return <Outlet context={context} />;
}
