import React, { type ReactNode } from 'react';
import { useLocation } from 'react-router';
import type { Mon } from '../data/decode';
import { useGameIndex, useLearnsets } from '../data/load';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import ErrorBoundary from './ErrorBoundary';
import Link from './Link';
import { Art, TypeDot, typeStyle } from './kit';
import { usePageBefore } from './Shell';
import TypeBadge from './TypeBadge';

/** The moves a Pokémon learns by level, with the one being read marked. */
export function LevelMoves({
  mon,
  className,
}: {
  mon: Mon;
  className?: string;
}) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const { learnsets } = useLearnsets(selected);
  const { pathname } = useLocation();
  const open = /^\/move\/([^/]+)/.exec(pathname)?.[1];
  const learnt = learnsets?.get(mon.id);
  if (!learnt) return null;

  const rows = [...learnt.level]
    .flatMap(([id, level]) => {
      const move = game.move.get(id);
      return move ? [{ move, at: level ? `${level}` : '–' }] : [];
    })
    .sort((a, b) => Number(a.at) - Number(b.at) || 0);
  const current = open && game.moveBySlug.get(open);
  if (
    current &&
    learnt.all.has(current.id) &&
    !rows.some((r) => r.move === current)
  ) {
    rows.push({ move: current, at: current.tm ?? '' });
  }
  return (
    <ul className={cn('grid gap-1', className)}>
      {rows.map(({ move, at }) => (
        <li key={move.id}>
          <Link
            to={`/move/${move.slug}`}
            // from the pane, the next move takes the place of the last
            beside={Boolean(open)}
            aria-current={move === current ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-row px-2 transition',
              move === current ? 'bg-strong text-on-strong' : 'hover:bg-sunken'
            )}
          >
            <span
              className={cn(
                'w-10 shrink-0 text-right t-small',
                move !== current && 'text-muted'
              )}
            >
              {at}
            </span>
            <TypeDot type={move.type} />
            <span className="min-w-0 t-body font-bold">{move.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Pane({ name, to }: { name: string; to: string }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const mon = game.monBySlug.get(name);
  if (!mon) return null;
  return (
    <aside
      aria-label={mon.name}
      className="hidden max-h-[calc(100vh-var(--header-h)-var(--dock-h))] w-80 shrink-0 overflow-y-auto pb-6 xl:sticky xl:top-0 xl:block modern:pt-8 game:pt-5"
    >
      <Link
        to={to}
        style={typeStyle(mon.types[0])}
        className="on-colour block overflow-hidden rounded-frame bg-(--type-deep) p-5 text-white transition hover:brightness-110"
      >
        <span className="block t-small">No. {mon.number || mon.id}</span>
        <span className="mt-1 block t-h2 break-words">{mon.name}</span>
        <span className="mt-3 flex gap-2">
          {mon.types.map((type) => (
            <TypeBadge key={type} name={type} linked={false} size="sm" />
          ))}
        </span>
        <Art mon={mon} className="mx-auto mt-1 -mb-4 size-48" />
      </Link>
      <h2 className="mt-5 mb-2 px-2 t-h3">Moves as it levels up</h2>
      <LevelMoves mon={mon} />
    </aside>
  );
}

/**
 * Keeps a Pokémon beside what was opened from its page, where there is room.
 * On anything narrower the newest page has the screen, with a way back.
 */
export default function EntryPane({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const before = usePageBefore();
  const shown = enabled ? before : null;
  return (
    <div
      className={cn(shown && 'mx-auto flex max-w-[100rem] items-start xl:pl-6')}
    >
      {shown && (
        <ErrorBoundary resetKey={shown.name} fallback={() => null}>
          <React.Suspense fallback={null}>
            <Pane {...shown} />
          </React.Suspense>
        </ErrorBoundary>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
