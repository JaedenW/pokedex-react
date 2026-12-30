import type { CSSProperties, ReactNode } from 'react';
import { officialArtworkUrl, pokemonSpriteUrl } from '../api/sprites';
import type { Mon } from '../data/decode';
import { cn } from '../Utils/cn';
import {
  DEFAULT_TYPE_COLOUR,
  typeColours,
  typeTextColour,
} from '../Utils/typeColours';
import { deepen } from '../theme/colour';
import { getDisplayName } from '../Utils/text';
import FallbackImage from './FallbackImage';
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
    data-tip={getDisplayName(type)}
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
  <div
    className={cn(
      'mb-4 flex flex-wrap justify-between gap-x-4 gap-y-3',
      note ? 'items-end' : 'items-center'
    )}
  >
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
