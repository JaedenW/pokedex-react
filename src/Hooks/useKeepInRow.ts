import React from 'react';

/** Brings the chosen one of a row that scrolls sideways into the middle. */
export function useKeepInRow<T extends HTMLElement>(chosen: string) {
  const ref = React.useRef<T>(null);
  React.useLayoutEffect(() => {
    const row = ref.current;
    const own = row?.querySelector<HTMLElement>(
      '[aria-pressed="true"], [aria-selected="true"]'
    );
    if (!row || !own) return;
    // scrollIntoView would move the page as well
    row.scrollLeft +=
      own.getBoundingClientRect().left -
      row.getBoundingClientRect().left -
      (row.clientWidth - own.offsetWidth) / 2;
  }, [chosen]);
  return ref;
}
