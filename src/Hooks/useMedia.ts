import { useCallback, useSyncExternalStore } from 'react';

/** Whether the screen is one that a media query describes. */
export function useMedia(query: string) {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}
