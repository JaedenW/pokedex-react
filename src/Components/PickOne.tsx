import React from 'react';
import { Link as PlainLink } from 'react-router';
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
  all = mons,
  to,
  replace = false,
  onPick,
}: {
  /** Shown to begin with */
  mons: Mon[];
  /** What a search looks through */
  all?: Mon[];
  to: (mon: Mon) => string;
  /** It only changes this page, and is no step on the trail */
  replace?: boolean;
  onPick?: (mon: Mon) => void;
}) {
  const [query, setQuery] = React.useState('');
  const found = query.trim()
    ? all.filter((mon) => matches(query, mon.name))
    : mons;
  const Way = replace ? PlainLink : Link;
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
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {found.slice(0, count).map((mon) => (
            <li key={mon.id}>
              <Way
                to={to(mon)}
                replace={replace}
                onClick={() => {
                  setQuery('');
                  onPick?.(mon);
                }}
                className="flex min-h-16 items-center gap-2 row row-hover px-2 transition max-[22.5rem]:gap-1 max-[22.5rem]:pr-1"
              >
                <PokemonSprite
                  id={mon.form}
                  className="size-11 shrink-0 max-[25rem]:-mx-1 sm:size-14"
                />
                <span className="min-w-0 flex-1 t-body font-bold break-words max-[25rem]:t-small">
                  {mon.name}
                </span>
                <span className="flex gap-1 max-sm:hidden">
                  {mon.types.map((type) => (
                    <TypeDot key={type} type={type} />
                  ))}
                </span>
              </Way>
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
