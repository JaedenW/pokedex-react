import React from 'react';
import { cn } from '../Utils/cn';
import { CheckIcon, ChevronDownIcon } from './Icons';

export type Choice = [value: string, label: string];

/** Space between the button and its list, and between the list and the screen */
const GAP = 6;
const EDGE = 8;

/**
 * One choice from a list, drawn in the look of the page rather than the
 * browser's. It works as a native one does: arrows, Home, End, Enter, Escape
 * and typing the start of a name.
 */
export default function SelectBox({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Choice[];
  label: string;
  className?: string;
}) {
  const id = React.useId();
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const typed = React.useRef({ text: '', at: 0 });
  const [open, setOpen] = React.useState(false);
  // the keys may open it at another choice than the one in use
  const byKey = React.useRef(false);
  const chosen = Math.max(
    0,
    options.findIndex(([own]) => own === value)
  );
  const [at, setAt] = React.useState(chosen);

  // under the button, or over it where there is more room
  const place = () => {
    const button = buttonRef.current;
    const list = listRef.current;
    if (!button || !list) return;
    const box = button.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const below = window.innerHeight - box.bottom - GAP - EDGE;
    const above = box.top - GAP - EDGE;
    const up = below < Math.min(list.scrollHeight, 260) && above > below;
    list.style.minWidth = `${box.width}px`;
    list.style.maxWidth = `${width - 2 * EDGE}px`;
    list.style.maxHeight = `${Math.min(up ? above : below, 416)}px`;
    list.style.left = `${Math.max(EDGE, Math.min(box.left, width - list.offsetWidth - EDGE))}px`;
    list.style.top = up ? 'auto' : `${box.bottom + GAP}px`;
    list.style.bottom = up ? `${window.innerHeight - box.top + GAP}px` : 'auto';
    const row = list.querySelector<HTMLElement>('[data-at]');
    if (row)
      list.scrollTop =
        row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  };

  React.useLayoutEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const close = (event: Event) => {
      if (event.type === 'scroll' && event.target === list) return;
      list?.hidePopover();
    };
    // it would be left behind by the page moving under it
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const show = (index: number) => {
    setAt(index);
    byKey.current = true;
    listRef.current?.showPopover();
    byKey.current = false;
  };
  const pick = (index: number) => {
    listRef.current?.hidePopover();
    buttonRef.current?.focus();
    const next = options[index]?.[0];
    if (next !== undefined && next !== value) onChange(next);
  };
  const move = (index: number) => {
    const next = Math.max(0, Math.min(options.length - 1, index));
    setAt(next);
    listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
  };

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const now = event.timeStamp;
    const { text, at: last } = typed.current;
    const going = now - last < 700 ? text : '';
    // a space is part of a name only while one is being typed
    const letter = key.length === 1 && (key !== ' ' || going);
    if (letter && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      const word = going + key.toLowerCase();
      typed.current = { text: word, at: now };
      // one letter again and again goes through the names that start with it
      const same =
        word.length > 1 && word === key.repeat(word.length).toLowerCase();
      const start = same ? (open ? at : chosen) + 1 : 0;
      const wanted = same ? word[0] : word;
      const starts = ([, name]: Choice) =>
        name.toLowerCase().startsWith(wanted);
      const after = options.slice(start).findIndex(starts);
      const found = after < 0 ? options.findIndex(starts) : start + after;
      if (found >= 0) {
        if (open) move(found);
        else show(found);
      }
      return;
    }
    typed.current.text = '';
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        show(chosen);
      }
      return; // Enter and Space press the button
    }
    const to = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      PageDown: at + 8,
      PageUp: at - 8,
      Home: 0,
      End: options.length - 1,
    }[key];
    if (to !== undefined) {
      event.preventDefault();
      move(to);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      pick(at);
    } else if (key === 'Escape') {
      // only the list closes, not the dialog it may be in
      event.preventDefault();
      event.nativeEvent.stopImmediatePropagation();
      event.stopPropagation();
      listRef.current?.hidePopover();
    } else if (key === 'Tab') {
      listRef.current?.hidePopover();
    }
  }

  return (
    <div className={cn('max-w-full', className)}>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? `${id}-${at}` : undefined}
        popoverTarget={id}
        onKeyDown={onKeyDown}
        className="flex h-12 w-full cursor-pointer items-center justify-between gap-2 field pr-3.5 pl-4 text-left transition hover:brightness-[0.98]"
      >
        <span className="min-w-0 truncate">{options[chosen]?.[1]}</span>
        <ChevronDownIcon
          className={cn(
            'size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none',
            open && 'rotate-180'
          )}
        />
      </button>
      <ul
        ref={listRef}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={label}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return;
          if (!byKey.current) setAt(chosen);
          // `toggle` comes only after it has been painted once
          requestAnimationFrame(place);
        }}
        className="fixed inset-auto m-0 overflow-y-auto overscroll-contain menu p-1.5"
      >
        {options.map(([own, name], index) => (
          <li
            key={own}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === chosen}
            data-at={index === at || undefined}
            // the button keeps the focus, and with it the keys
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => pick(index)}
            onPointerMove={() => index !== at && setAt(index)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center gap-3 rounded-[calc(var(--row-corner,var(--row-radius))*0.7)] py-2 pr-3 pl-3 t-body',
              index === at && 'bg-strong text-on-strong',
              index === chosen && 'font-bold'
            )}
          >
            <span className="min-w-0 flex-1 break-words">{name}</span>
            <CheckIcon
              className={cn('size-5 shrink-0', index !== chosen && 'invisible')}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
