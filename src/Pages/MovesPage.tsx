import React from 'react';
import { moveIndexPath, useApi, useOptionalApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import MoveRowList from '../Components/MoveRowList';
import PageHeader from '../Components/PageHeader';
import SectionTabs, { MOVE_TABS } from '../Components/SectionTabs';
import {
  Chip,
  Page,
  Panel,
  ResultCount,
  SearchInput,
  SelectBox,
} from '../Components/ui';
import { rankMatch } from '../Utils/search';
import { TYPES } from '../Utils/typeChart';
import {
  useGame,
  useIntroducedByGame,
  useMovesOfClass,
} from '../Hooks/useGame';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import { cn } from '../Utils/cn';
import type { NamedAPIResourceList, Type } from '../types/pokeapi';

const CLASSES = ['physical', 'special', 'status'];

export default function MovesPage() {
  useDocumentTitle('Moves');
  const index = useApi<NamedAPIResourceList>(moveIndexPath);
  const { params, query, deferredQuery, setQuery, setParam, isPending } =
    useUrlFilters();
  const type = params.get('type') ?? '';
  const damageClass = params.get('class') ?? '';
  const sort = params.get('sort') ?? 'id';

  // names of moves of the chosen type and class, from PokeAPI's own lists
  const typeMoves = useOptionalApi<Type>(type && `type/${type}`)?.moves;
  const { game, generation } = useGame();
  const inClass = useMovesOfClass(damageClass, generation);

  const showAll = params.has('all');
  const introduced = useIntroducedByGame('moves', showAll);

  const items = React.useMemo(() => {
    const inType = typeMoves && new Set(typeMoves.map((m) => m.name));
    let list = index.results.filter(
      (move) =>
        (!inType || inType.has(move.name)) &&
        (!inClass || inClass.has(move.name)) &&
        (!introduced || introduced.has(move.name)) &&
        (!deferredQuery || rankMatch(deferredQuery, move.name) !== Infinity)
    );
    if (sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list.map((move) => ({ name: move.name }));
  }, [index, typeMoves, inClass, deferredQuery, sort, introduced]);

  return (
    <Page>
      <PageHeader title="Moves" subtitle={`${index.count} moves`} />
      <SectionTabs tabs={MOVE_TABS} />

      <Panel className="mb-5" bodyClassName="space-y-3 sm:space-y-4">
        <div className="flex flex-wrap gap-3">
          <SearchInput
            label="Search moves"
            placeholder="Search moves…"
            value={query}
            onChange={setQuery}
            className="min-w-52 flex-1"
          />
          {/* side by side on phones, so the list starts on the first screen */}
          <div className="flex w-full gap-3 sm:w-auto">
            <SelectBox
              label="Type"
              value={type}
              onChange={(value) => setParam('type', value || null)}
              className="min-w-0 flex-1 sm:w-44 sm:flex-none"
            >
              <option value="">All types</option>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {getDisplayName(t)}
                </option>
              ))}
            </SelectBox>
            <SelectBox
              label="Sort by"
              value={sort}
              onChange={(value) =>
                setParam('sort', value === 'id' ? null : value)
              }
              className="min-w-0 flex-1 sm:w-40 sm:flex-none"
            >
              <option value="id">Oldest first</option>
              <option value="name">Name A–Z</option>
            </SelectBox>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* narrow enough for all four to share a row on phones */}
            <Chip
              active={!damageClass}
              onClick={() => setParam('class', null)}
              className="max-sm:px-2.5"
            >
              Any
            </Chip>
            {CLASSES.map((c) => (
              <Chip
                key={c}
                active={damageClass === c}
                className="max-sm:px-2.5"
                onClick={() => setParam('class', damageClass === c ? null : c)}
              >
                {getDisplayName(c)}
              </Chip>
            ))}
            {game && (
              <Chip
                active={!showAll}
                onClick={() => setParam('all', showAll ? null : '1')}
              >
                Up to {versionGroupLabel(game)}
              </Chip>
            )}
          </div>
          <ResultCount className="ml-auto shrink-0">
            {items.length} shown
          </ResultCount>
        </div>
      </Panel>

      <div className={cn('transition-opacity', isPending && 'opacity-60')}>
        <MoveRowList
          items={items}
          resetKey={`${deferredQuery}|${type}|${damageClass}|${sort}|${game}|${showAll}`}
          emptyTitle="No moves match these filters"
        />
      </div>
    </Page>
  );
}
