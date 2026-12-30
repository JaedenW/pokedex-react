import React from 'react';
import type { Mon } from '../data/decode';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import { matches } from '../Utils/search';
import { TypeDot } from './kit';
import Link from './Link';
import PokemonSprite from './PokemonSprite';
import { EmptyState, SearchInput, ShowMore } from './ui';

/** Any Pokémon in the game, to open something about it. */
export default function PickOne({
  mons,
  to,
}: {
  mons: Mon[];
  to: (mon: Mon) => string;
}) {
  const [query, setQuery] = React.useState('');
  const found = mons.filter((mon) => matches(query, mon.name));
  const [count, more] = useVisibleCount(48, query);
  return (
    <>
      <SearchInput
        label="Find a Pokémon"
        placeholder="Find a Pokémon"
        value={query}
        onChange={setQuery}
        className="mb-4 max-w-md"
      />
      {found.length ? (
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
          {found.slice(0, count).map((mon) => (
            <li key={mon.id}>
              <Link
                to={to(mon)}
                className="flex min-h-16 items-center gap-2 row row-hover px-2 transition"
              >
                <PokemonSprite id={mon.form} className="size-14 shrink-0" />
                <span className="min-w-0 flex-1 t-body font-bold break-words">
                  {mon.name}
                </span>
                <span className="flex gap-1 max-sm:hidden">
                  {mon.types.map((type) => (
                    <TypeDot key={type} type={type} />
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nobody by that name in this game" />
      )}
      <ShowMore shown={count} total={found.length} onMore={more} />
    </>
  );
}
