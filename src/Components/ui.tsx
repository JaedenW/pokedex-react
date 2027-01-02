import React, { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, SearchIcon } from './Icons';
import { useDialog } from '../Hooks/useDialog';
import { cn } from '../Utils/cn';
import { textOn } from '../Utils/typeColours';

/* ---------- layout ---------- */

export function Page({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="game:px-[min(0.5rem,2vw)] game:py-3 game:sm:px-4 game:sm:py-5">
      <div
        className={cn(
          'screen mx-auto w-full max-w-6xl px-[min(1rem,4vw)] py-5 sm:px-6 sm:py-8 lg:px-8',
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Panel({
  id,
  title,
  children,
  className,
  bodyClassName,
  actions,
}: {
  id?: string;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  actions?: ReactNode;
}) {
  return (
    <section id={id} className={cn('frame', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:gap-y-6 sm:px-6 sm:pt-5">
          {title && (
            <h2 className="inline-flex items-center gap-2 t-h3 text-ink game:key game:key-primary game:px-4 game:py-1">
              {title}
            </h2>
          )}
          {/* Taller than a title, so it must not push the title down */}
          {actions && <div className="sm:-my-3">{actions}</div>}
        </div>
      )}
      <div
        className={cn(
          'p-4 sm:p-6',
          Boolean(title || actions) && 'pt-3 sm:pt-4',
          Boolean(actions) && 'sm:pt-6',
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
      {children
        .trim()
        .split(/\n\s*\n/)
        .map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
    </div>
  );
}

/** The outline of a list or panel while it loads. */
export function Loading({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        'flex flex-col gap-2.5 overflow-hidden',
        className ?? 'h-48'
      )}
    >
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="min-h-9 flex-1 rounded-row bg-line/60 motion-safe:animate-pulse"
        />
      ))}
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
      const added = list?.children[shown] as HTMLElement | undefined;
      const to = added?.querySelector<HTMLElement>('a, button') ?? added;
      // one still loading has nothing to press yet, but can hold the focus
      if (to === added) added?.setAttribute('tabindex', '-1');
      to?.focus({ preventScroll: true });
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
    <p role="status" className={cn('t-small text-muted', className)}>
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
    <div className="rounded-row border-2 border-dashed border-line px-4 py-12 text-center">
      <p className="t-h3 text-ink">{title}</p>
      {children && <div className="mt-2 t-body text-muted">{children}</div>}
    </div>
  );
}

/* ---------- controls ---------- */

const BUTTON_BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 font-bold whitespace-nowrap transition max-w-full [&>svg]:shrink-0 motion-safe:active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-40';
const BUTTON_VARIANT = {
  primary: 'key-primary key hover:brightness-110',
  accent: 'key-accent key hover:brightness-105',
  secondary: 'key-plain key text-ink hover:brightness-105',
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
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  colour?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
      onClick={onClick}
      style={
        active && colour
          ? {
              // whichever text colour reads on it
              color: textOn(colour),
              backgroundColor: colour,
            }
          : undefined
      }
      className={cn(
        'inline-flex h-10 max-w-full shrink-0 items-center key px-4 t-small font-bold whitespace-nowrap transition disabled:opacity-45',
        active ? 'key-primary' : 'key-plain text-ink hover:brightness-105',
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
      className={cn('-mx-1 flex scroll-row gap-2 p-1', className)}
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
            'h-11 shrink-0 key px-5 t-body font-bold whitespace-nowrap transition',
            tab.id === value
              ? 'key-accent'
              : 'key-plain text-muted hover:text-ink'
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

const FIELD = 'field h-12 w-full transition placeholder:text-muted';

/** Empties the text field before it, and leaves the reader in it. */
export const ClearButton = ({
  onClear,
  className = 'absolute top-1/2 right-1 -translate-y-1/2',
}: {
  onClear: () => void;
  className?: string;
}) => (
  <button
    type="button"
    aria-label="Clear"
    onClick={(event) => {
      onClear();
      event.currentTarget.parentElement?.querySelector('input')?.focus();
    }}
    className={cn(
      'flex size-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-ink/10 hover:text-ink',
      className
    )}
  >
    <CloseIcon className="size-4" />
  </button>
);

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
  label,
  first = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  label: string;
  /** Ready to type into, except where that would bring up a keyboard */
  first?: boolean;
}) {
  const box = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (!first || !window.matchMedia('(pointer: fine)').matches) return;
    // after the dialog it is in has taken the focus
    const frame = requestAnimationFrame(() => box.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [first]);
  return (
    <div className={cn('relative', className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
      <input
        ref={box}
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className={cn(FIELD, 'pr-12 pl-11')}
      />
      {value && <ClearButton onClear={() => onChange('')} />}
    </div>
  );
}

export function Pill({
  children,
  colour,
  strong = false,
  className,
}: {
  children: ReactNode;
  colour?: string;
  /** Stands out in the main colour of the look */
  strong?: boolean;
  className?: string;
}) {
  return (
    <span
      style={{ backgroundColor: colour }}
      className={cn(
        'inline-flex h-7 items-center rounded-badge px-2.5 t-label font-bold whitespace-nowrap',
        colour
          ? 'text-white'
          : strong
            ? 'bg-strong text-on-strong'
            : 'bg-sunken text-ink',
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
    <div className="flex flex-col justify-center row p-3 text-center">
      <dt className="t-label text-muted">{label}</dt>
      <dd className="mt-1.5 t-h3 text-ink">{value}</dd>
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
  search = false,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  /** It opens with a search, which stays where it is as the results change */
  search?: boolean;
}) {
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  useDialog(open, onClose, overlayRef, panelRef);

  if (!open) return null;

  // a portal, so the dialog covers the header and tab bar too
  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[60] bg-overlay backdrop-blur-sm"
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
          search && 'max-sm:h-[88dvh]',
          'absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl border-(length:--frame-border) border-b-0 border-frame bg-page shadow-2xl outline-none sm:inset-x-auto sm:top-[8vh] sm:bottom-auto sm:left-1/2 sm:w-[min(52rem,calc(100%-3rem))] sm:-translate-x-1/2 sm:rounded-frame sm:border-b-(length:--frame-border)',
          className
        )}
      >
        <div className="on-bar flex shrink-0 items-center justify-between gap-3 border-b-(length:--bar-edge) bar px-5 py-2">
          <h2 className="t-h3">{label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-10 items-center justify-center rounded-full hover:bg-on-bar/15"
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
