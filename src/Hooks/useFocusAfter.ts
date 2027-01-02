import { useEffect, useRef } from 'react';
import { focusIsLost } from './useDialog';

/**
 * For buttons that take themselves away. Call what it returns with the ids to
 * move to, best first; the focus goes there once `done` has changed, if the
 * change left it nowhere.
 */
export function useFocusAfter(done: unknown) {
  const ids = useRef<string[]>(undefined);
  useEffect(() => {
    const wanted = ids.current;
    if (!wanted) return;
    ids.current = undefined;
    if (!focusIsLost()) return;
    wanted
      .map((id) => document.getElementById(id))
      .find(Boolean)
      ?.focus();
  }, [done]);
  return (...wanted: string[]) => {
    ids.current = wanted;
  };
}
