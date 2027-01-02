import React from 'react';

/**
 * The words of whatever has a `data-tip`, shown in the look of the page while a
 * mouse rests on it or the keyboard reaches it. One of these serves them all.
 * What it says must also be there for screen readers, which never see it.
 */
export default function Tooltip() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const tip = ref.current;
    if (!tip) return;
    let timer = 0;
    let shownFor: Element | null = null;
    const hide = () => {
      clearTimeout(timer);
      shownFor = null;
      tip.hidePopover();
    };
    const show = (target: Element) => {
      const text = target.getAttribute('data-tip');
      if (!text || !target.isConnected) return;
      tip.textContent = text;
      tip.showPopover();
      const box = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = tip;
      const middle = box.left + box.width / 2 - width / 2;
      const right = document.documentElement.clientWidth - width - 8;
      tip.style.left = `${Math.max(8, Math.min(middle, right))}px`;
      tip.style.top = `${box.top > height + 14 ? box.top - height - 6 : box.bottom + 6}px`;
    };
    const over = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerType !== 'mouse')
        return;
      const from = event.target instanceof Element ? event.target : null;
      const target = from?.closest('[data-tip]') ?? null;
      if (target === shownFor) return;
      hide();
      if (!target) return;
      if (event.type === 'focusin' && !target.matches(':focus-visible')) return;
      shownFor = target;
      timer = window.setTimeout(() => show(target), 350);
    };
    const events = ['pointerover', 'focusin'];
    const ends = ['pointerdown', 'keydown', 'wheel', 'focusout'];
    events.forEach((type) => document.addEventListener(type, over));
    ends.forEach((type) =>
      document.addEventListener(type, hide, { passive: true })
    );
    document.addEventListener('scroll', hide, true);
    return () => {
      hide();
      events.forEach((type) => document.removeEventListener(type, over));
      ends.forEach((type) => document.removeEventListener(type, hide));
      document.removeEventListener('scroll', hide, true);
    };
  }, []);
  return (
    <div
      ref={ref}
      popover="manual"
      aria-hidden="true"
      className="pointer-events-none fixed inset-auto m-0 max-w-64 rounded-[min(var(--row-corner,var(--row-radius)),0.625rem)] border-0 bg-strong px-2.5 py-1.5 t-small font-bold text-on-strong"
    />
  );
}
