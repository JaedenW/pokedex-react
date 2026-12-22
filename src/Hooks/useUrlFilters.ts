import React from 'react';
import { useSearchParams } from 'react-router';

// React Router's params lag behind quick edits, so changes start from here
const liveParams = () => new URLSearchParams(window.location.search);

/**
 * Filters kept in the address. The search text also lives in state: the
 * address updates in a transition, and an input that waited for it would lose
 * letters typed in the meantime.
 */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const [isPending, startTransition] = React.useTransition();
  const [query, setText] = React.useState(() => params.get('q') ?? '');
  const deferredQuery = React.useDeferredValue(query);

  // follow the address when a link or Back changes it
  React.useEffect(() => setText(liveParams().get('q') ?? ''), [params]);

  function change(edit: (params: URLSearchParams) => URLSearchParams) {
    startTransition(() =>
      setParams(() => edit(liveParams()), { replace: true })
    );
  }

  function setParam(key: string, value: string | null) {
    change((next) => {
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  }

  return {
    params,
    isPending,
    /** The search text as typed */
    query,
    /** The search text to filter by, which may trail behind */
    deferredQuery,
    setQuery(value: string) {
      setText(value);
      setParam('q', value);
    },
    setParam,
    clear() {
      setText('');
      change(() => new URLSearchParams());
    },
  };
}
