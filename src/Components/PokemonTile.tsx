import { Link } from 'react-router';
import { idFromUrl } from '../api/pokeapi';
import PokemonSprite from './PokemonSprite';
import { pokemonHref } from '../Utils/dex';
import { formatDexNumber, getDisplayName } from '../Utils/text';
import type { GridEntry } from './PokemonCard';

// A compact entry that needs no data requests: the sprite URL comes from the id
export default function PokemonTile({ species, number }: GridEntry) {
  return (
    <Link
      to={pokemonHref(species.name)}
      className="group flex flex-col items-center frame frame-hover px-2 pt-2 pb-3 text-center transition motion-safe:hover:-translate-y-0.5"
    >
      <PokemonSprite id={idFromUrl(species.url)} className="size-24" />
      <span className="t-label text-muted">{formatDexNumber(number)}</span>
      <span className="mt-0.5 w-full truncate t-small font-bold">
        {getDisplayName(species.name)}
      </span>
    </Link>
  );
}
