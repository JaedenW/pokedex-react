import React from 'react';
import { useLocation, useSearchParams } from 'react-router';

const liveSearch = () => new URLSearchParams(window.location.search).toString();

// Safari refuses more than 100 address changes in 30 seconds
const WRITE_EVERY_MS = 350;

/**
 * Filters kept in the address. They also live in state: the address updates in
 * a transition, and controls that waited for it would lose quick changes.
 */
export function useUrlFilters() {
  const [routerParams, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const [search, setSearch] = React.useState(liveSearch);
  const deferredSearch = React.useDeferredValue(search);
  // the newest filters, for changes made before the next render
  const latest = React.useRef(search);
  const lastWrite = React.useRef(0);
  const path = React.useRef(window.location.pathname);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  // follow the address when a link or Back changes it
  React.useEffect(() => {
    const moved = path.current !== window.location.pathname;
    if (timer.current && !moved) return; // a change is still on its way there
    clearTimeout(timer.current);
    timer.current = undefined;
    path.current = window.location.pathname;
    latest.current = liveSearch();
    setSearch(latest.current);
  }, [routerParams, pathname]);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  function write() {
    timer.current = undefined;
    // the reader may already be on the way to another page
    if (window.location.pathname !== path.current) return;
    lastWrite.current = Date.now();
    setParams(new URLSearchParams(latest.current), { replace: true });
  }

  function change(edit: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(latest.current);
    edit(params);
    latest.current = params.toString();
    setSearch(latest.current);
    clearTimeout(timer.current);
    const wait = lastWrite.current + WRITE_EVERY_MS - Date.now();
    if (wait <= 0) write();
    else timer.current = setTimeout(write, wait);
  }

  const setParam = (
    key: string,
    value: string | null | ((current: string) => string | null)
  ) =>
    change((params) => {
      const next =
        typeof value === 'function' ? value(params.get(key) ?? '') : value;
      if (next) params.set(key, next);
      else params.delete(key);
    });

  const params = React.useMemo(() => new URLSearchParams(search), [search]);
  const deferredParams = React.useMemo(
    () => new URLSearchParams(deferredSearch),
    [deferredSearch]
  );

  return {
    /** The filters as chosen, for the controls */
    params,
    /** The filters to list by, which may trail behind while lists load */
    deferredParams,
    isPending: search !== deferredSearch,
    query: params.get('q') ?? '',
    deferredQuery: deferredParams.get('q') ?? '',
    setQuery: (value: string) => setParam('q', value),
    setParam,
    /** Removes the search text and the filters named, keeping the rest */
    clear: (...keys: string[]) =>
      change((params) => ['q', ...keys].forEach((key) => params.delete(key))),
  };
}
