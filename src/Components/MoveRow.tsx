import React from 'react';
import { Link } from 'react-router';
import { useMove, useOptionalApi } from '../api/pokeapi';
import { generationNumber } from '../Utils/games';
import type { VersionGroup } from '../types/pokeapi';
import { useGame } from '../Hooks/useGame';
import { damageClassIn, moveValuesIn } from '../Utils/history';
import {
  englishEffect,
  englishFlavorText,
  englishName,
  getDisplayName,
} from '../Utils/text';
import { cn } from '../Utils/cn';
import TypeBadge from './TypeBadge';
import { ChevronRightIcon } from './Icons';
import { Pill } from './ui';

const CLASS_COLOURS: Record<string, string> = {
  physical: '#C22E28',
  special: '#3D63C4',
  status: '#696969',
};

export function DamageClassPill({ name }: { name: string }) {
  return <Pill colour={CLASS_COLOURS[name]}>{getDisplayName(name)}</Pill>;
}

/** Fills in PokeAPI's "$effect_chance" placeholder. */
export const effectText = (text: string, chance: number | null) =>
  text.replace(/\$effect_chance/g, String(chance ?? ''));

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <span className="t-small text-pk-ink sm:w-14 sm:text-right">
      <span className="mr-1 t-label text-pk-muted sm:hidden">{label}</span>
      {value ?? '—'}
    </span>
  );
}

export function MoveRowSkeleton() {
  return (
    <li className="h-[6.375rem] animate-pulse rounded-xl bg-pk-line/50 sm:h-[3.875rem]" />
  );
}

/** One move with its type, class and numbers; tap to read what it does. */
export default function MoveRow({
  name,
  level,
  label,
  game: shownGame,
}: {
  name: string;
  /** Shown first when the move is learned by level */
  level?: number | null;
  /** Shown first instead, e.g. the TM number */
  label?: string;
  /** The game to give its values in, when not the selected one */
  game?: string;
}) {
  const move = useMove(name);
  const selected = useGame();
  const group = useOptionalApi<VersionGroup>(
    shownGame && `version-group/${shownGame}`
  );
  const game = shownGame ?? selected.game;
  const generation = group
    ? generationNumber(group.generation.name)
    : selected.generation;
  const values = moveValuesIn(move, game);
  const [open, setOpen] = React.useState(false);
  const title = englishName(move.names, name);
  const effect = englishEffect(move.effect_entries)?.short_effect;
  const description = effect
    ? effectText(effect, values.effect_chance)
    : englishFlavorText(move.flavor_text_entries).at(-1)?.flavor_text;

  return (
    <li className="rounded-xl border border-pk-line bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5 sm:px-4">
        {label ? (
          <span className="w-14 shrink-0 t-body font-bold text-pk-bronze uppercase">
            {label}
          </span>
        ) : (
          level !== undefined && (
            <span className="w-10 shrink-0 t-body font-bold text-pk-bronze">
              {level || 'Evo'}
            </span>
          )
        )}
        <Link
          to={`/move/${name}`}
          className="flex min-h-10 min-w-0 flex-1 items-center t-body leading-tight font-bold text-pk-navy underline-offset-2 hover:underline"
        >
          <span className="min-w-0 break-words">{title}</span>
        </Link>
        <TypeBadge name={values.type.name} size="sm" />
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${open ? 'Hide' : 'Show'} what ${title} does`}
          onClick={() => setOpen((value) => !value)}
          className="flex size-9 shrink-0 items-center justify-center rounded-full transition hover:bg-pk-yellow sm:order-last"
        >
          <ChevronRightIcon
            className={cn('size-5 transition-transform', open && 'rotate-90')}
          />
        </button>
        {/* phones: name and type on the first line, numbers on the second */}
        <span className="basis-full sm:hidden" />
        <DamageClassPill
          name={damageClassIn(move, values.type.name, generation)}
        />
        <Stat label="Pow" value={values.power} />
        <Stat label="Acc" value={values.accuracy} />
        <Stat label="PP" value={values.pp} />
      </div>
      {open && (
        <p className="border-t border-pk-line px-4 py-3 t-small text-pk-muted">
          {description || 'No description available.'}
        </p>
      )}
    </li>
  );
}
