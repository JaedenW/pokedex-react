import type { ComponentProps, MouseEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { settleAddress } from '../Hooks/useUrlFilters';
import { alongside, withTrail } from '../data/trail';

const here = () => {
  settleAddress(); // what was just typed belongs to the page being left
  return window.location.pathname + window.location.search;
};

/** Opens a page from a script as a link on this one would. */
export function useFollow() {
  const navigate = useNavigate();
  return (to: string, beside = false) =>
    navigate(beside ? alongside(to, here()) : withTrail(to, here()));
}

/**
 * A link between pages. Following it keeps the page it was on in reach, on the
 * trail; the address shown, copied or opened in a new tab stays plain.
 */
export default function Link({
  to,
  beside = false,
  onClick,
  ...props
}: Omit<ComponentProps<typeof RouterLink>, 'to'> & {
  to: string;
  /** Takes the place of this page, as the next Pokémon does */
  beside?: boolean;
}) {
  const follow = useFollow();
  function onFollow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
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
    event.preventDefault();
    follow(to, beside);
  }
  return <RouterLink to={to} onClick={onFollow} {...props} />;
}
