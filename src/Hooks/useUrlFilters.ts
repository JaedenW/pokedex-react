import React from 'react';
import { useLocation, useSearchParams } from 'react-router';

const liveSearch = () => new URLSearchParams(window.location.search).toString();

// Safari refuses more than 100 address changes in 30 seconds
const WRITE_EVERY_MS = 350;

// the change that is still waiting to be written
let waiting: (() => void) | undefined;
/** Writes it now, before the address is read or left. */
export const settleAddress = () => waiting?.();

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
  // the address as this last read or wrote it: any other is someone else's
  const seen = React.useRef(search);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  // follow the address when a link or Back changes it
  React.useEffect(() => {
    const live = liveSearch();
    const moved =
      path.current !== window.location.pathname || live !== seen.current;
    if (timer.current && !moved) return; // a change is still on its way there
    clearTimeout(timer.current);
    timer.current = waiting = undefined;
    path.current = window.location.pathname;
    seen.current = latest.current = live;
    setSearch(latest.current);
  }, [routerParams, pathname]);

  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
      waiting = undefined;
    },
    []
  );

  function write() {
    clearTimeout(timer.current);
    timer.current = waiting = undefined;
    // a link may have been followed since
    if (
      window.location.pathname !== path.current ||
      liveSearch() !== seen.current
    ) {
      return;
    }
    lastWrite.current = Date.now();
    seen.current = latest.current;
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
    else {
      timer.current = setTimeout(write, wait);
      waiting = write;
    }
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
