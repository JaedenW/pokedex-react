import React, { type ReactNode } from 'react';
import { useLocation } from 'react-router';
import type { GameIndex, GameMove, Mon } from '../data/decode';
import { usePokemon } from '../api/pokeapi';
import { asForm } from '../data/team';
import { useGameIndex, useLearnsets } from '../data/load';
import type { Pokemon } from '../types/pokeapi';
import { cn } from '../Utils/cn';
import { baseGame } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import ErrorBoundary from './ErrorBoundary';
import Link from './Link';
import { Art, TypeDot, typeStyle } from './kit';
import { usePageBefore } from './Shell';
import TypeBadge from './TypeBadge';

const levelsOf = (form: Pokemon, game: string) =>
  form.moves.flatMap(({ move, version_group_details }) => {
    const levels = version_group_details
      .filter(
        (d) =>
          d.version_group.name === baseGame(game) &&
          d.move_learn_method.name === 'level-up'
      )
      .map((d) => d.level_learned_at);
    return levels.length ? [[move.name, Math.min(...levels)] as const] : [];
  });

/** What a Pokémon learns by level; undefined until that is known. */
export function useLevelMoves(
  mon: Mon,
  /** A form that isn't the game's usual one, with a list of its own */
  form?: Pokemon
) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const { learnsets, missing } = useLearnsets(selected);
  const learnt = learnsets?.get(mon.id);
  if (!learnsets && !missing) return undefined;
  const own = form && selected ? levelsOf(form, selected) : [];
  const levels = own.length
    ? own.flatMap(([slug, level]) => {
        const move = game.moveBySlug.get(slug);
        return move ? [{ move, level }] : [];
      })
    : [...(learnt?.level ?? [])].flatMap(([id, level]) => {
        const move = game.move.get(id);
        return move ? [{ move, level }] : [];
      });
  return levels
    .sort((a, b) => a.level - b.level)
    .map(({ move, level }) => ({ move, at: level ? `${level}` : '–' }));
}

/** Moves with the level of each, and the one being read marked. */
export function LevelMoves({
  rows,
  className,
}: {
  rows: { move: GameMove; at: string }[];
  className?: string;
}) {
  const { pathname } = useLocation();
  const open = /^\/move\/([^/]+)/.exec(pathname)?.[1];
  return (
    <ul className={cn('grid gap-1', className)}>
      {rows.map(({ move, at }) => (
        <li key={move.id}>
          <Link
            to={`/move/${move.slug}`}
            // from the pane, the next move takes the place of the last
            beside={Boolean(open)}
            aria-current={move.slug === open ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-row px-2 transition',
              move.slug === open
                ? 'bg-strong text-on-strong'
                : 'hover:bg-sunken'
            )}
          >
            <span
              className={cn(
                'min-w-7 shrink-0 t-small tabular-nums',
                move.slug !== open && 'text-muted'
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

interface PaneProps {
  name: string;
  to: string;
  /** The form its page was showing, when that was chosen */
  form: string | null;
}

function Pane({ name, to, form }: PaneProps) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const mon = game.monBySlug.get(name);
  if (!mon) return null;
  return form?.startsWith(`${name}-`) ? (
    <PaneOfForm game={game} mon={mon} to={to} name={form} />
  ) : (
    <PaneOf game={game} mon={mon} to={to} />
  );
}

function PaneOfForm({
  name,
  ...props
}: {
  game: GameIndex;
  mon: Mon;
  to: string;
  name: string;
}) {
  const form = usePokemon(name);
  return (
    <PaneOf {...props} mon={asForm(props.game, props.mon, form)} form={form} />
  );
}

function PaneOf({
  game,
  mon,
  to,
  form,
}: {
  game: GameIndex;
  mon: Mon;
  to: string;
  form?: Pokemon;
}) {
  const { game: selected } = useSelection();
  const { learnsets } = useLearnsets(selected);
  const { pathname } = useLocation();
  const rows = useLevelMoves(mon, form) ?? [];
  // the move being read, when it is learnt in some other way
  const open = /^\/move\/([^/]+)/.exec(pathname)?.[1];
  const current = open ? game.moveBySlug.get(open) : undefined;
  if (
    current &&
    learnsets?.get(mon.id)?.all.has(current.id) &&
    !rows.some((row) => row.move === current)
  ) {
    rows.push({ move: current, at: current.tm ?? '' });
  }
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
      {rows.length > 0 && (
        <>
          <h2 className="mt-5 mb-2 px-2 t-h3">Moves as it levels up</h2>
          <LevelMoves rows={rows} />
        </>
      )}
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
        <ErrorBoundary resetKey={shown.to} fallback={() => null}>
          <React.Suspense fallback={null}>
            <Pane {...shown} />
          </React.Suspense>
        </ErrorBoundary>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
