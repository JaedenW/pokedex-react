import type { CSSProperties, ReactNode } from 'react';
import { officialArtworkUrl, pokemonSpriteUrl } from '../api/sprites';
import { change, useJournal } from '../data/journal';
import type { Mon } from '../data/decode';
import { announce } from '../Utils/announce';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import {
  DEFAULT_TYPE_COLOUR,
  typeColours,
  typeTextColour,
} from '../Utils/typeColours';
import { deepen } from '../theme/colour';
import { getDisplayName } from '../Utils/text';
import FallbackImage from './FallbackImage';
import { CheckIcon, PlusIcon } from './Icons';
import Link from './Link';
import PokemonSprite from './PokemonSprite';

/** Pieces the pages share. */

export const typeStyle = (type: string | undefined) =>
  ({
    '--type': typeColours[type ?? ''] ?? DEFAULT_TYPE_COLOUR,
    '--type-ink': typeTextColour(type ?? ''),
    '--type-deep': deepen(typeColours[type ?? ''] ?? DEFAULT_TYPE_COLOUR),
  }) as CSSProperties;

/** A type as a spot of its colour, beside words that already say more. */
export const TypeDot = ({
  type,
  className = 'size-3',
}: {
  type: string;
  className?: string;
}) => (
  <span
    title={getDisplayName(type)}
    style={typeStyle(type)}
    className={cn(
      'inline-block shrink-0 rounded-full bg-(--type) ring-1 ring-ink/20',
      className
    )}
  >
    <span className="sr-only">{getDisplayName(type)}</span>
  </span>
);

/** The large painting of a Pokémon, with its small picture until it comes. */
export const Art = ({
  mon,
  className,
  lazy,
}: {
  mon: Pick<Mon, 'id' | 'form'>;
  className?: string;
  lazy?: boolean;
}) => (
  <FallbackImage
    key={mon.form}
    lazy={lazy}
    previews={[pokemonSpriteUrl(mon.form)]}
    sources={[officialArtworkUrl(mon.form), officialArtworkUrl(mon.id)]}
    className={cn('object-contain', className)}
  />
);

export const Meter = ({
  share,
  className = 'h-2',
  fill = 'bg-accent-text',
}: {
  /** 0 to 1 */
  share: number;
  className?: string;
  fill?: string;
}) => (
  <div className={cn('meter', className)} aria-hidden="true">
    <div
      className={cn('h-full', fill)}
      style={{ width: `${Math.round(100 * Math.min(1, share))}%` }}
    />
  </div>
);

export const Heading = ({
  title,
  note,
  action,
  as: Tag = 'h2',
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  as?: 'h1' | 'h2';
}) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
    <div className="min-w-0">
      <Tag className={Tag === 'h1' ? 't-h1' : 't-h2'}>{title}</Tag>
      {note && <p className="mt-1.5 max-w-prose t-body text-muted">{note}</p>}
    </div>
    {action}
  </div>
);

/** A row that leads to a Pokémon, with whatever says why it is listed. */
export const MonRow = ({
  mon,
  note,
  end,
  className,
}: {
  mon: Mon;
  note?: ReactNode;
  end?: ReactNode;
  className?: string;
}) => (
  <Link
    to={`/pokemon/${mon.slug}`}
    className={cn(
      'flex min-h-20 items-center gap-3 row row-hover px-4 py-1.5 transition',
      className
    )}
  >
    <PokemonSprite id={mon.form} className="size-16 shrink-0" />
    <span className="min-w-0 flex-1">
      <span className="block t-h3 break-words">{mon.name}</span>
      {note && <span className="mt-0.5 block t-small text-muted">{note}</span>}
    </span>
    {end ?? (
      <span className="flex gap-1.5">
        {mon.types.map((type) => (
          <TypeDot key={type} type={type} className="size-4" />
        ))}
      </span>
    )}
  </Link>
);

/* ---------- what is kept ---------- */

export function useCaught() {
  const { game } = useSelection();
  const { caught } = useJournal();
  return new Set(caught[game ?? '']);
}

export function useCatch() {
  const { game } = useSelection();
  return (mons: Mon[], on: boolean) => {
    change({ do: 'catch', game: game ?? '', ids: mons.map((m) => m.id), on });
    if (mons.length === 1) {
      announce(`${mons[0].name} ${on ? 'caught' : 'not caught'}`);
    }
  };
}

/** Puts a Pokémon in the pocket, or takes it out. */
export function PocketButton({
  mon,
  className,
  children,
}: {
  mon: Pick<Mon, 'slug' | 'name'>;
  className?: string;
  /** Words beside the mark */
  children?: (inPocket: boolean) => ReactNode;
}) {
  const inPocket = useJournal().pocket.includes(mon.slug);
  const Mark = inPocket ? CheckIcon : PlusIcon;
  return (
    <button
      type="button"
      aria-pressed={inPocket}
      aria-label={children ? undefined : `${mon.name} in your pocket`}
      title={inPocket ? 'Take out of your pocket' : 'Put in your pocket'}
      onClick={() => {
        change({ do: 'pocket', slug: mon.slug });
        announce(
          `${mon.name} ${inPocket ? 'taken out of' : 'put in'} your pocket`
        );
      }}
      className={
        className ??
        cn(
          'flex size-11 items-center justify-center rounded-full',
          inPocket ? 'bg-strong text-on-strong' : 'bg-surface text-ink'
        )
      }
    >
      <Mark className="size-5 shrink-0" />
      {children?.(inPocket)}
    </button>
  );
}
