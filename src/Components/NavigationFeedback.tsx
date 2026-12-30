import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { prefetchPokemon } from '../Utils/prefetchPokemon';
import { holdImages } from '../Utils/imageLoads';
import { useSelection } from '../Utils/selection';
import ProgressIndicator from './ProgressIndicator';

// what can start a navigation
const STARTS = ['click', 'keydown', 'touchend', 'popstate'];
// resting on a link this long suggests it is about to be opened
const INTENT_MS = 80;

/**
 * Answers a tap at once. The router keeps the old page up until the new one is
 * ready, without saying so; meanwhile this marks the link, shows the progress
 * line and lets the new page's data go ahead of the old page's pictures.
 */
export default function NavigationFeedback() {
  const { pathname } = useLocation();
  const { pending: choosing } = useSelection();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = React.useState<{
    from: string;
    link: Element | null;
  }>();
  const loading = leaving?.from === pathname;

  const check = React.useEffectEvent((event: Event) => {
    if (window.location.pathname === pathname) {
      if (leaving) setLeaving(undefined); // came back, or never left
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    const link = event.type === 'click' ? target?.closest('a') : null;
    if (link || !loading) setLeaving({ from: pathname, link: link ?? null });
  });
  React.useEffect(() => {
    // once everything else listening has had its turn
    const listener = (event: Event) => void setTimeout(() => check(event));
    STARTS.forEach((type) => window.addEventListener(type, listener));
    return () =>
      STARTS.forEach((type) => window.removeEventListener(type, listener));
  }, []);

  const link = loading ? leaving.link : null;
  React.useEffect(() => {
    link?.setAttribute('data-opening', '');
    return () => link?.removeAttribute('data-opening');
  }, [link]);

  React.useEffect(() => {
    if (!loading) return;
    return holdImages(document.querySelector('[data-scroll-root]'));
  }, [loading]);

  // a mouse gives notice of where it is going
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function onPointerOver(event: PointerEvent) {
      clearTimeout(timer);
      if (event.pointerType !== 'mouse') return;
      const href = (event.target as Element)
        .closest?.('a[href^="/pokemon/"]')
        ?.getAttribute('href');
      if (href) {
        timer = setTimeout(() => prefetchPokemon(queryClient, href), INTENT_MS);
      }
    }
    window.addEventListener('pointerover', onPointerOver);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerover', onPointerOver);
    };
  }, [queryClient]);

  return loading || choosing ? <ProgressIndicator /> : null;
}
