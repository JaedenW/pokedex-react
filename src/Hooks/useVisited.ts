import { useLayoutEffect, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { backTo, trailOf, withoutTrail } from '../data/trail';
import { settleAddress } from './useUrlFilters';

/** The pages at each step of this tab's history since the site was opened. */
const visited: (string | undefined)[] = [];
const step = () => (window.history.state as { idx?: number } | null)?.idx ?? 0;

export function useVisited() {
  const { pathname, search } = useLocation();
  useLayoutEffect(() => {
    visited[step()] = withoutTrail(pathname + search);
  }, [pathname, search]);
}

/** How many steps back a page is, or 0 when it isn't behind this one. */
export function stepsBackTo(page: string) {
  const wanted = withoutTrail(page);
  const now = step();
  for (let back = 1; back <= now; back++) {
    if (visited[now - back] === wanted) return back;
  }
  return 0;
}

/**
 * For links to a page that led here: going back to it, as the browser would,
 * finds it where it was left. Following it again would start at its top.
 */
export function useGoBack() {
  const navigate = useNavigate();
  return (event: MouseEvent, page: string) => {
    settleAddress(); // what was just typed is for Back
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const steps = stepsBackTo(page);
    if (!steps) return;
    event.preventDefault();
    void navigate(-steps);
  };
}

/** The page that led here, or `otherwise` when none did. */
export function useLedFrom(otherwise: string) {
  const pages = trailOf(useLocation().search);
  return pages.length ? backTo(pages, pages.length - 1) : otherwise;
}
