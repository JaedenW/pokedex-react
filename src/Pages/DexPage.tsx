import React from 'react';
import { useParams } from 'react-router';
import { idFromUrl, usePokedexData } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useGame } from '../Hooks/useGame';
import { useTypeMembers } from '../Hooks/useTypeMembers';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import DexPicker from '../Components/DexPicker';
import { useSelection } from '../Utils/selection';
import PokemonGrid from '../Components/PokemonGrid';
import type { GridEntry } from '../Components/PokemonCard';
import { GridIcon, ListIcon, PokeballOutline } from '../Components/Icons';
import {
  Chip,
  Page,
  Panel,
  ResultCount,
  SearchInput,
  SelectBox,
} from '../Components/ui';
import { matches, matchesNumber } from '../Utils/search';
import { TYPES } from '../Utils/typeChart';
import { typesInGeneration } from '../Utils/teamPlan';
import { typeColours } from '../Utils/typeColours';
import { getDisplayName, getPokedexLabel } from '../Utils/text';
import { cn } from '../Utils/cn';

type Sort = 'number' | 'name';

const readTypes = (value: string | null) =>
  (value ?? '')
    .split(',')
    .filter((type) => (TYPES as readonly string[]).includes(type));

export default function DexPage() {
  const { pokedex = 'national' } = useParams();
  const {
    params,
    deferredParams,
    query,
    deferredQuery,
    setQuery,
    setParam,
    clear,
    isPending,
  } = useUrlFilters();
  const { generation } = useGame();

  const dex = usePokedexData(pokedex);
  // only a Pokédex that loaded can become the selection
  const { adoptDex } = useSelection();
  React.useEffect(() => adoptDex(pokedex), [adoptDex, pokedex]);
  const read = (from: URLSearchParams) => ({
    types: readTypes(from.get('types')),
    sort: (from.get('sort') === 'name' ? 'name' : 'number') as Sort,
    view:
      from.get('view') === 'compact'
        ? ('compact' as const)
        : ('cards' as const),
  });
  const { types: selectedTypes, sort, view } = read(params);
  const listed = read(deferredParams);

  const regionName = dex.region?.name;
  const label = regionName
    ? getDisplayName(getPokedexLabel(pokedex, regionName).toLowerCase(), ' ')
    : pokedex === 'national'
      ? 'National'
      : getDisplayName(pokedex);
  const title = `${label} Pokédex`;
  useDocumentTitle(
    regionName ? `${getDisplayName(regionName)} ${title}` : title
  );

  function toggleType(type: string) {
    setParam('types', (current) => {
      const chosen = readTypes(current);
      return (
        chosen.includes(type)
          ? chosen.filter((t) => t !== type)
          : [...chosen, type].slice(-2)
      ) // a Pokémon has at most two types
        .join(',');
    });
  }

  const all = React.useMemo<GridEntry[]>(
    () =>
      dex.pokemon_entries.map((entry) => ({
        species: entry.pokemon_species,
        number: entry.entry_number,
      })),
    [dex]
  );
  const ids = React.useMemo(
    () => new Set(all.map(({ species }) => idFromUrl(species.url))),
    [all]
  );
  const typeMembers = useTypeMembers(listed.types, generation, ids);
  const existingTypes: readonly string[] = generation
    ? typesInGeneration(generation)
    : TYPES;

  const entries = React.useMemo(() => {
    let list = all;
    const needle = deferredQuery.trim();
    if (needle) {
      list = list.filter(
        ({ species, number }) =>
          matchesNumber(needle, number) ?? matches(needle, species.name)
      );
    }
    if (typeMembers.length) {
      list = list.filter(({ species }) =>
        typeMembers.every((members) => members.has(idFromUrl(species.url)))
      );
    }
    if (listed.sort === 'name') {
      list = [...list].sort((a, b) =>
        a.species.name.localeCompare(b.species.name)
      );
    }
    return list;
  }, [all, deferredQuery, typeMembers, listed.sort]);

  const filtersActive = Boolean(query || selectedTypes.length);

  return (
    <Page wide>
      <section className="relative mb-6 overflow-hidden rounded-[1.125rem] border-[3px] border-pk-navy-deep ds-gloss-yellow px-5 py-6 text-pk-navy shadow-[inset_0_0_0_2px_rgb(255_255_255/0.6),0_3px_0_rgb(6_26_64/0.28)] sm:px-8 sm:py-8">
        <PokeballOutline
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -bottom-14 size-56 text-pk-navy/10 sm:size-72"
        />
        <p className="t-label text-pk-navy/70">
          {regionName ? `${getDisplayName(regionName)} region` : 'All regions'}
        </p>
        <h1 className="mt-1 t-h1 ds-text">{title}</h1>
        <p className="mt-1 t-body text-pk-navy/80">{all.length} Pokémon</p>
        <div className="relative mt-5">
          <DexPicker />
        </div>
      </section>

      <Panel className="mb-5" bodyClassName="space-y-3 sm:space-y-4">
        <div className="flex flex-wrap gap-3">
          <SearchInput
            label="Filter this Pokédex"
            placeholder="Filter by name or number…"
            value={query}
            onChange={setQuery}
            className="min-w-52 flex-1"
          />
          <SelectBox
            label="Sort by"
            value={sort}
            onChange={(value) =>
              setParam('sort', value === 'number' ? null : value)
            }
            className="w-40"
          >
            <option value="number">Number</option>
            <option value="name">Name A–Z</option>
          </SelectBox>
          <div className="flex overflow-hidden rounded-xl border-2 border-pk-line bg-white">
            {(
              [
                ['cards', 'Card view', GridIcon],
                ['compact', 'Compact view', ListIcon],
              ] as const
            ).map(([id, viewLabel, ViewIcon]) => (
              <button
                key={id}
                type="button"
                aria-label={viewLabel}
                aria-pressed={view === id}
                onClick={() => setParam('view', id === 'cards' ? null : id)}
                className={cn(
                  'flex w-12 items-center justify-center transition',
                  view === id
                    ? 'bg-pk-navy text-white'
                    : 'text-pk-ink hover:bg-pk-cream'
                )}
              >
                <ViewIcon className="size-5" />
              </button>
            ))}
          </div>
        </div>

        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
          <span className="shrink-0 t-label text-pk-muted">Type</span>
          {TYPES.filter(
            (type) =>
              existingTypes.includes(type) || selectedTypes.includes(type)
          ).map((type) => (
            <Chip
              key={type}
              active={selectedTypes.includes(type)}
              colour={typeColours[type]}
              onClick={() => toggleType(type)}
            >
              <span
                className="mr-2 inline-block size-2.5 rounded-full"
                style={{ backgroundColor: typeColours[type] }}
              />
              {getDisplayName(type)}
            </Chip>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <ResultCount>
            {filtersActive
              ? `${entries.length} of ${all.length} shown`
              : `${all.length} Pokémon`}
          </ResultCount>
          {filtersActive && (
            <button
              type="button"
              onClick={() => clear('types')}
              className="t-small font-bold text-pk-red underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </Panel>

      <div className={cn('transition-opacity', isPending && 'opacity-60')}>
        <PokemonGrid
          entries={entries}
          view={listed.view}
          resetKey={`${pokedex}|${deferredQuery}|${Object.values(listed).join('|')}`}
          emptyTitle="No Pokémon match these filters"
          emptyHint="Try clearing a filter or searching for something else."
        />
      </div>
    </Page>
  );
}
