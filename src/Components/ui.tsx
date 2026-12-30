import React, { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Spinner from './Spinner';
import { CloseIcon, SearchIcon } from './Icons';
import { useDialog } from '../Hooks/useDialog';
import { cn } from '../Utils/cn';
import { textOn } from '../Utils/typeColours';

/* ---------- layout ---------- */

export function Page({
  children,
  className,
  wide = false,
}: {
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-[min(1rem,4vw)] py-5 sm:px-6 sm:py-8 lg:px-8',
        wide ? 'max-w-7xl' : 'max-w-6xl',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Panel({
  title,
  children,
  className,
  bodyClassName,
  actions,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cn('ds-frame', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          {title && (
            <h2 className="inline-flex items-center gap-2 rounded-full border-[3px] border-pk-navy-deep ds-gloss px-4 pt-0.5 pb-0 t-h3 text-white shadow-[inset_0_0_0_2px_rgb(255_255_255/0.35)] ds-text-dark">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rotate-45 bg-pk-yellow"
              />
              {title}
            </h2>
          )}
          {actions}
        </div>
      )}
      <div
        className={cn(
          'p-4 sm:p-6',
          Boolean(title || actions) && 'pt-3 sm:pt-4',
          bodyClassName
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** Text that may hold several paragraphs. */
export function Prose({ children }: { children: string }) {
  return (
    <div className="space-y-3 t-body">
      {children.split('\n\n').map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}

export function Loading({ className }: { className?: string }) {
  return (
    <div
      className={cn('flex items-center justify-center', className ?? 'h-48')}
    >
      <Spinner />
    </div>
  );
}

/**
 * The button under a list shown in parts. Once the last part is out the button
 * goes, so focus moves on to the first entry it added.
 */
export function ShowMore({
  shown,
  total,
  onMore,
  className = 'mt-4',
}: {
  shown: number;
  total: number;
  onMore: () => void;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  if (shown >= total) return null;

  function more() {
    const list = ref.current?.previousElementSibling;
    onMore();
    requestAnimationFrame(() => {
      if (ref.current?.isConnected) return;
      list?.children[shown]
        ?.querySelector<HTMLElement>('a, button')
        ?.focus({ preventScroll: true });
    });
  }

  return (
    <div ref={ref} className={cn('text-center', className)}>
      <button
        type="button"
        onClick={more}
        className={buttonClass('primary', 'md')}
      >
        Show more ({total - shown} left)
      </button>
    </div>
  );
}

/** How many results a filter leaves, read aloud when it changes. */
export function ResultCount({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p role="status" className={cn('t-small text-pk-muted', className)}>
      {children}
    </p>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border-2 border-dashed border-pk-line px-4 py-12 text-center">
      <p className="t-h3 text-pk-ink">{title}</p>
      {children && <div className="mt-2 t-body text-pk-muted">{children}</div>}
    </div>
  );
}

/* ---------- controls ---------- */

const BUTTON_BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition max-w-full motion-safe:active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-40';
const BUTTON_VARIANT = {
  primary: 'ds-gloss ds-key ds-text-dark text-white hover:brightness-110',
  accent: 'ds-gloss-yellow ds-key text-pk-navy hover:brightness-105',
  secondary: 'ds-gloss-silver ds-key text-pk-ink hover:brightness-105',
};
const BUTTON_SIZE = {
  sm: 'h-10 px-4 t-small',
  md: 'h-12 px-6 t-small',
  lg: 'h-14 px-8 t-body',
};

/** Class names for a button or a link that should look like one. */
export function buttonClass(
  variant: keyof typeof BUTTON_VARIANT = 'secondary',
  size: keyof typeof BUTTON_SIZE = 'md',
  className?: string
) {
  return cn(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], className);
}

export function Chip({
  active,
  onClick,
  children,
  colour,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  colour?: string;
  className?: string;
}) {
  // a coloured chip takes whichever text colour reads on it
  const text = active && colour ? textOn(colour) : null;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      style={
        active && colour
          ? {
              color: text ?? undefined,
              backgroundColor: colour,
              backgroundImage:
                'linear-gradient(to bottom, rgb(255 255 255 / 0.35) 50%, transparent 50%)',
            }
          : undefined
      }
      className={cn(
        'inline-flex h-10 max-w-full shrink-0 items-center rounded-full px-4 t-small font-bold whitespace-nowrap ds-key transition',
        active
          ? cn(
              'ds-gloss',
              text === null || text === '#ffffff'
                ? 'text-white ds-text-dark'
                : ''
            )
          : 'ds-gloss-silver text-pk-ink hover:brightness-105',
        className
      )}
    >
      {children}
    </button>
  );
}

interface TabItem<T extends string> {
  id: T;
  label: ReactNode;
}

/** Capsule tabs; the active one is the lit yellow key. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
  id,
  label,
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
  /** Ties the tabs to their <TabPanel> */
  id: string;
  label: string;
}) {
  const listRef = React.useRef<HTMLDivElement>(null);

  // on phones the row scrolls sideways; keep the active tab in sight
  React.useEffect(() => {
    const list = listRef.current;
    const tab = document.getElementById(`${id}-tab-${value}`);
    if (!list || !tab) return;
    const middle = tab.offsetLeft + tab.offsetWidth / 2 - list.offsetLeft;
    list.scrollLeft = middle - list.clientWidth / 2;
  }, [id, value]);

  function onKeyDown(event: React.KeyboardEvent) {
    // leave the browser its own shortcuts, such as Alt+← for Back
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const index = tabs.findIndex((tab) => tab.id === value);
    const target = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onChange(tabs[target].id);
    document.getElementById(`${id}-tab-${tabs[target].id}`)?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('flex gap-2 overflow-x-auto px-1 pt-1 pb-2', className)}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`${id}-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          aria-controls={`${id}-panel`}
          tabIndex={tab.id === value ? 0 : -1}
          onClick={() => onChange(tab.id)}
          className={cn(
            'h-11 shrink-0 rounded-full px-5 t-body font-bold whitespace-nowrap ds-key transition',
            tab.id === value
              ? 'ds-gloss-yellow text-pk-navy'
              : 'ds-gloss-silver text-pk-muted hover:text-pk-ink'
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** What the active one of the <Tabs> with the same id shows. */
export function TabPanel({
  id,
  value,
  children,
  className,
}: {
  id: string;
  value: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      id={`${id}-panel`}
      role="tabpanel"
      aria-labelledby={`${id}-tab-${value}`}
      className={className}
    >
      {children}
    </div>
  );
}

const FIELD =
  'h-12 w-full rounded-full border-[3px] border-pk-navy-deep bg-white font-sans text-pk-ink shadow-[inset_0_3px_0_rgb(10_40_95/0.18)] transition placeholder:text-pk-muted focus:border-pk-gold focus:ring-3 focus:ring-pk-yellow focus:outline-none';

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  label: string;
}) {
  return (
    <label className={cn('relative block', className)}>
      <span className="sr-only">{label}</span>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-pk-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        enterKeyHint="search"
        className={cn(FIELD, 'pr-4 pl-11')}
      />
    </label>
  );
}

export function SelectBox({
  value,
  onChange,
  children,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <label className={cn('block max-w-full', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(FIELD, 'cursor-pointer px-3.5')}
      >
        {children}
      </select>
    </label>
  );
}

export function Pill({
  children,
  colour = '#8a8fa0',
  className,
}: {
  children: ReactNode;
  colour?: string;
  className?: string;
}) {
  return (
    <span
      style={{ backgroundColor: colour }}
      className={cn(
        'inline-flex h-7 items-center rounded-md px-2.5 t-label font-bold text-white ring-1 ring-black/20 ring-inset',
        className
      )}
    >
      {children}
    </span>
  );
}

/** A labelled number, used for move and item facts. */
export function StatTile({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-xl border-[3px] border-pk-navy-deep/70 bg-white p-3 text-center shadow-[inset_0_0_0_2px_#fff,0_2px_0_rgb(6_26_64/0.2)]">
      <dt className="t-label text-pk-muted">{label}</dt>
      <dd className="mt-1.5 t-h3 text-pk-ink">{value}</dd>
    </div>
  );
}

/* ---------- overlay ---------- */

/** A dialog: a bottom sheet on phones and a centred card from sm up. */
export function Modal({
  open,
  onClose,
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  useDialog(open, onClose, overlayRef, panelRef);

  if (!open) return null;

  // a portal, so the dialog covers the header and tab bar too
  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[60] bg-pk-navy-deep/60 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        className={cn(
          'absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col overflow-hidden rounded-t-3xl border-[3px] border-b-0 border-pk-navy-deep bg-pk-cream shadow-2xl outline-none sm:inset-x-auto sm:top-[8vh] sm:bottom-auto sm:left-1/2 sm:w-[min(52rem,calc(100%-3rem))] sm:-translate-x-1/2 sm:rounded-3xl sm:border-b-[3px]',
          className
        )}
      >
        <div className="on-dark flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-pk-navy-deep ds-gloss px-5 py-2 text-white shadow-[inset_0_-3px_0_var(--color-pk-yellow)]">
          <h2 className="t-h3 ds-text-dark">{label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-10 items-center justify-center rounded-full hover:bg-white/15"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
