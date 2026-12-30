import { useEffect, useEffectEvent, type RefObject } from 'react';

/**
 * Makes an overlay a proper dialog: everything behind it is inert, so Tab
 * stays inside; Escape closes it; and closing returns focus to where it was.
 *
 * `overlay` must be a direct child of <body>.
 */
export function useDialog(
  open: boolean,
  onClose: () => void,
  overlay: RefObject<HTMLElement | null>,
  initialFocus: RefObject<HTMLElement | null>
) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const element = overlay.current;
    if (!open || !element) return;

    const opener = document.activeElement as HTMLElement | null;
    const behind = [...document.body.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child !== element && !child.inert
    );
    behind.forEach((child) => (child.inert = true));
    initialFocus.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      // a dialog with another one on top is inert itself
      if (event.key === 'Escape' && !element?.inert) close();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      behind.forEach((child) => (child.inert = false));
      const target =
        opener?.isConnected && opener !== document.body
          ? opener
          : document.querySelector<HTMLElement>('[data-scroll-root]');
      target?.focus({ preventScroll: true });
    };
  }, [open, overlay, initialFocus]);
}

/** Whether what had the focus has gone, leaving keyboard users nowhere. */
export const focusIsLost = () =>
  !document.activeElement ||
  document.activeElement === document.body ||
  document.activeElement.matches('[data-scroll-root]');

/** Whether a dialog is covering the page. */
export const dialogOpen = () =>
  document.querySelector('[role="dialog"]') !== null;
