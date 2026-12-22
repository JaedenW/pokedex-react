import React from 'react';
import { useLocation } from 'react-router';

// How far each list had loaded per history entry, so Back shows it again
const counts = new Map<string, number>();

/**
 * How many entries of a long list to show. `listKey` names the list and its
 * filters: a different one starts again from the first batch.
 */
export function useVisibleCount(batch: number, listKey: string) {
  const { key } = useLocation();
  const storageKey = `${key}|${listKey}`;
  const [count, setCount] = React.useState(
    () => counts.get(storageKey) ?? batch
  );
  const [previousKey, setPreviousKey] = React.useState(listKey);
  if (listKey !== previousKey) {
    setPreviousKey(listKey);
    setCount(counts.get(storageKey) ?? batch);
  }

  React.useEffect(() => {
    counts.set(storageKey, count);
  }, [storageKey, count]);

  const showMore = React.useCallback(
    () => setCount((current) => current + batch),
    [batch]
  );
  return [count, showMore] as const;
}
