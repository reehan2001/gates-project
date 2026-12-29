import { useEffect, useState } from 'react';

export type ColourMode = 'light' | 'dark';

const KEY = 'hembdia-colour-mode';

// Storage can be blocked by the browser. The choice then lasts until the page is refreshed.
function readSaved(): ColourMode {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Light or dark, remembered in this browser. Only the colour choice is stored. */
export function useColourMode() {
  const [mode, setMode] = useState(readSaved);

  // Makes the browser's own parts match, such as scrollbars and date pickers.
  useEffect(() => {
    document.documentElement.style.colorScheme = mode;
    return () => {
      document.documentElement.style.colorScheme = '';
    };
  }, [mode]);

  function toggle() {
    const next = mode === 'light' ? 'dark' : 'light';
    setMode(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Nothing to do: the new colours still apply.
    }
  }

  return { mode, toggle };
}
