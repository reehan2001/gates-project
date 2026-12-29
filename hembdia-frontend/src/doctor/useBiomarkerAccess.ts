import { useAuth } from '../auth/useAuth';

/** The protocol shows Chicago lab results only to the Principal Investigator and co-investigators. */
export function useBiomarkerAccess(): boolean {
  const { state } = useAuth();
  return state.status === 'signedIn' && state.user.canSeeBiomarkers === true;
}
