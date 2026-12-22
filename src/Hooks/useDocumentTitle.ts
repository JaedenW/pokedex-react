import { useEffect } from 'react';
import { announce } from '../Utils/announce';

const BASE_TITLE = 'Pokédex';

/** Names the page in the tab, and aloud for screen readers. */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE_TITLE}` : BASE_TITLE;
    announce(title ?? BASE_TITLE);
    return () => {
      document.title = BASE_TITLE;
    };
  }, [title]);
}
