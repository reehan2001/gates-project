import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

/** Saved with a page in the browser's history. It means the page before it is its parent. */
const PARENT_BELOW = { parentBelow: true };

const hasParentBelow = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'parentBelow' in state;

/** The pages above this one: the list for a record, and the list and record for a form. */
function getParents(pathname: string, recordsPath: string): string[] {
  if (!pathname.startsWith(`${recordsPath}/`)) return [];
  const [studyId, form] = pathname.slice(recordsPath.length + 1).split('/');
  if (!studyId) return [];
  return form ? [recordsPath, `${recordsPath}/${studyId}`] : [recordsPath];
}

/**
 * Makes the browser's back arrow do the same as the "Back to" links: from a form to its record,
 * and from a record to the list, however the page was opened. Without this, the arrow would go to
 * the page visited before, such as the overview, the bell or a form that was just saved.
 *
 * Returns false for a moment while it puts the parent pages into the history.
 */
export function useParentHistory(recordsPath: string): boolean {
  const location = useLocation();
  const type = useNavigationType();
  const navigate = useNavigate();
  const previous = useRef<string | null>(null);
  const working = useRef(false);
  /** The page being opened while its parents are added. It keeps them from flashing on screen. */
  const [target, setTarget] = useState<string | null>(null);

  const { pathname, search, hash, state } = location;
  const parents = getParents(pathname, recordsPath);
  const ready = parents.length === 0 || hasParentBelow(state);

  const arrived = pathname === target ? ready : !target?.startsWith(`${pathname}/`);
  if (target !== null && arrived) setTarget(null);

  useEffect(() => {
    if (target !== null) return;
    if (ready) {
      working.current = false;
      previous.current = pathname;
      return;
    }
    if (working.current) return;
    working.current = true;

    async function addParents() {
      setTarget(pathname);
      const here = { pathname, search, hash };
      if (type === 'PUSH' && previous.current === parents.at(-1)) {
        await navigate(here, { replace: true, state: PARENT_BELOW });
        return;
      }
      for (const [index, parent] of parents.entries()) {
        await navigate(parent, index === 0 ? { replace: true } : { state: PARENT_BELOW });
      }
      await navigate(here, { state: PARENT_BELOW });
    }
    void addParents();
  });

  return ready && target === null;
}

/** Goes to the parent page by going back, so the list keeps its filter. */
export function useGoToParent(): (parent: string) => Promise<void> {
  const navigate = useNavigate();
  const { state } = useLocation();
  return async (parent) => {
    if (hasParentBelow(state)) await navigate(-1);
    else await navigate(parent, { replace: true });
  };
}
