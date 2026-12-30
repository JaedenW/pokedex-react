import React from 'react';
import { useApi } from '../api/pokeapi';
import type { GameIndex, Place } from '../data/decode';
import { useSelection } from '../Utils/selection';
import { matches } from '../Utils/search';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import type { NamedAPIResourceList } from '../types/pokeapi';
import { Heading } from './kit';
import Link from './Link';
import LinkChips from './LinkChips';
import PokemonSprite from './PokemonSprite';
import { EmptyState } from './ui';

const PlaceRow = ({ place }: { place: Place }) => (
  <Link
    to={`/location/${place.slug}`}
    className="flex min-h-20 items-center gap-3 row row-hover py-2 pr-3 pl-5 transition"
  >
    <span className="min-w-0 flex-1">
      <span className="block t-h3">{place.name}</span>
      <span className="mt-1 block t-small text-muted">
        {place.mons.length} Pokémon
      </span>
    </span>
    <span className="flex shrink-0">
      {place.mons.slice(0, 4).map((mon) => (
        <PokemonSprite
          key={mon.id}
          id={mon.form}
          className="-ml-4 size-14 max-[24rem]:nth-[n+4]:hidden"
        />
      ))}
    </span>
  </Link>
);

/** Where the game's Pokémon live, and every region there is. */
export default function PlacesList({
  game,
  q,
}: {
  game: GameIndex;
  q: string;
}) {
  const { game: selected } = useSelection();
  const regions = useApi<NamedAPIResourceList>('region?limit=100');
  const all = React.useMemo(
    () =>
      game.places
        .filter((place) => place.mons.length)
        .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })),
    [game]
  );
  const shown = all.filter((place) => matches(q, place.name));
  const found = regions.results.filter((region) =>
    matches(q, getDisplayName(region.name))
  );
  return (
    <div className="grid gap-10">
      {shown.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((place) => (
            <li key={place.id}>
              <PlaceRow place={place} />
            </li>
          ))}
        </ul>
      )}
      {!all.length && (
        <p className="frame px-5 py-4 t-body">
          {selected
            ? `Nobody has recorded where Pokémon live in ${versionGroupLabel(selected)}, but every region can be read about.`
            : 'Choose a game to see where its Pokémon live, or read about a region.'}
        </p>
      )}
      {found.length > 0 && (
        <section>
          <Heading title={q ? 'Regions' : 'Every region'} />
          <LinkChips
            items={found.map((region) => ({
              to: `/region/${region.name}`,
              label: getDisplayName(region.name),
            }))}
          />
        </section>
      )}
      {!shown.length && !found.length && (
        <EmptyState title="No place by that name" />
      )}
    </div>
  );
}
