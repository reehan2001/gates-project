import Link from '@mui/material/Link';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { useGoToParent } from './parentHistory';

/** A link to the parent page. It does the same as the browser's back arrow. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  const goToParent = useGoToParent();
  return (
    <Link
      component={RouterLink}
      to={to}
      variant="body2"
      onClick={(event) => {
        // Leaves "open in a new tab" to the browser.
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        void goToParent(to);
      }}
    >
      {children}
    </Link>
  );
}
