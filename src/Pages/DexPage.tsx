import React from 'react';
import { useParams } from 'react-router';
import { idFromUrl, usePokedexData } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useGame } from '../Hooks/useGame';
import { useTypeMembers } from '../Hooks/useTypeMembers';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import PageHeader from '../Components/PageHeader';
import FilterPanel from '../Components/FilterPanel';
import { useSelection } from '../Utils/selection';
import PokemonGrid from '../Components/PokemonGrid';
import type { GridEntry } from '../Components/PokemonCard';
import { GridIcon, ListIcon } from '../Components/Icons';
import { Chip, Page, SearchInput, SelectBox } from '../Components/ui';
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
      <PageHeader
        eyebrow={
          regionName ? `${getDisplayName(regionName)} region` : 'All regions'
        }
        title={title}
        subtitle={`${all.length} Pokémon`}
      />

      <FilterPanel
        search={
          <SearchInput
            label="Filter this Pokédex"
            placeholder="Name or number"
            value={query}
            onChange={setQuery}
          />
        }
        active={selectedTypes.length + Number(sort !== 'number')}
        count={
          filtersActive
            ? `${entries.length} of ${all.length} shown`
            : `${all.length} Pokémon`
        }
        action={
          filtersActive && (
            <button
              type="button"
              onClick={() => clear('types')}
              className="t-small font-bold text-danger underline underline-offset-2"
            >
              Clear filters
            </button>
          )
        }
      >
        <SelectBox
          label="Sort by"
          value={sort}
          onChange={(value) =>
            setParam('sort', value === 'number' ? null : value)
          }
          className="min-w-0 flex-1 sm:w-40 sm:flex-none"
        >
          <option value="number">Number</option>
          <option value="name">Name A–Z</option>
        </SelectBox>
        <div className="flex overflow-hidden rounded-key border-2 border-line bg-surface">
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
                  ? 'bg-strong text-on-strong'
                  : 'text-ink hover:bg-sunken'
              )}
            >
              <ViewIcon className="size-5" />
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2">
          <span className="shrink-0 t-label text-muted">Type</span>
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
      </FilterPanel>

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
