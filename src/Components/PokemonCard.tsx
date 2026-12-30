import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { pokemonHref } from '../Utils/dex';
import { formatDexNumber, getDisplayName } from '../Utils/text';
import { DEFAULT_TYPE_COLOUR, typeColours } from '../Utils/typeColours';
import { idFromUrl } from '../api/pokeapi';
import { officialArtworkUrl, pokemonSpriteUrl } from '../api/sprites';
import { cn } from '../Utils/cn';
import FallbackImage from './FallbackImage';
import TypeBadge from './TypeBadge';
import type { NamedAPIResource } from '../types/pokeapi';

export interface GridEntry {
  species: NamedAPIResource;
  /** The number shown on the card, in the Pokédex being browsed */
  number: number;
}

/**
 * One Pokémon on a tile of its type's colour. All but the types is known from
 * the list itself, so the tile is there at once and the colour follows.
 */
export default function PokemonCard({
  species,
  number,
  types,
  featured = false,
}: GridEntry & {
  /** Undefined until they have loaded */
  types: string[] | undefined;
  /** Drawn large, at the head of the list */
  featured?: boolean;
}) {
  const { name, url } = species;
  const id = idFromUrl(url);
  const colour = types && (typeColours[types[0]] ?? DEFAULT_TYPE_COLOUR);

  return (
    <Link
      to={pokemonHref(name)}
      className={cn(
        'group relative flex h-full min-h-44 flex-col overflow-hidden rounded-frame p-4 transition motion-safe:hover:-translate-y-1',
        types ? 'type-tile' : 'bg-sunken'
      )}
      style={
        {
          '--type': colour,
        } as CSSProperties
      }
    >
      <h2
        className={cn(
          'relative z-10 truncate',
          featured ? 't-h3 sm:t-h1' : 't-h3'
        )}
      >
        {getDisplayName(name)}
      </h2>
      <span className="relative z-10 mt-0.5 t-label">
        {formatDexNumber(number)}
      </span>
      <FallbackImage
        previews={[pokemonSpriteUrl(id)]}
        sources={[officialArtworkUrl(id)]}
        className={cn(
          'mt-auto ml-auto object-contain transition motion-safe:group-hover:scale-105',
          featured
            ? '-mr-2 size-24 sm:mr-0 sm:size-72'
            : '-mr-2 size-24 sm:mr-0 sm:size-32'
        )}
      />
      <span className="absolute bottom-3 left-3 z-10 flex flex-col items-start gap-1">
        {types?.map((type) => (
          <TypeBadge key={type} name={type} linked={false} size="sm" />
        ))}
      </span>
    </Link>
  );
}
