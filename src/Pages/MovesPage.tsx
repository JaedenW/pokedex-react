import React from 'react';
import { moveIndexPath, useApi } from '../api/pokeapi';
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
import { matches } from '../Utils/search';
import { TYPES } from '../Utils/typeChart';
import { typesInGeneration } from '../Utils/teamPlan';
import {
  hasShadowMoves,
  useGame,
  useIntroducedByGame,
  useMovesOfClass,
  useMovesOfType,
} from '../Hooks/useGame';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import { cn } from '../Utils/cn';
import type { NamedAPIResourceList } from '../types/pokeapi';

const CLASSES = ['physical', 'special', 'status'];

export default function MovesPage() {
  useDocumentTitle('Moves');
  const index = useApi<NamedAPIResourceList>(moveIndexPath);
  const {
    params,
    deferredParams,
    query,
    deferredQuery,
    setQuery,
    setParam,
    isPending,
  } = useUrlFilters();
  const { game, generation } = useGame();
  const types: string[] = [
    ...(generation ? typesInGeneration(generation) : TYPES),
    ...(hasShadowMoves(game) ? ['shadow'] : []),
  ];
  // a filter the address got wrong, or that this game doesn't have, is ignored
  const read = (from: URLSearchParams) => {
    const type = from.get('type') ?? '';
    const damageClass = from.get('class') ?? '';
    return {
      type: types.includes(type) ? type : '',
      damageClass: CLASSES.includes(damageClass) ? damageClass : '',
      sort: from.get('sort') === 'name' ? 'name' : 'id',
      showAll: from.has('all'),
    };
  };
  const { type, damageClass, sort, showAll } = read(params);
  const listed = read(deferredParams);

  const inType = useMovesOfType(listed.type, generation);
  const inClass = useMovesOfClass(listed.damageClass, generation);
  const introduced = useIntroducedByGame('moves', listed.showAll);

  const items = React.useMemo(() => {
    let list = index.results.filter(
      (move) =>
        (!inType || inType.has(move.name)) &&
        (!inClass || inClass.has(move.name)) &&
        (!introduced || introduced.has(move.name)) &&
        matches(deferredQuery, move.name)
    );
    if (listed.sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list.map((move) => ({ name: move.name }));
  }, [index, inType, inClass, deferredQuery, listed.sort, introduced]);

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
              {types.map((t) => (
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
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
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
                <span className="truncate">
                  Up to {versionGroupLabel(game)}
                </span>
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
          resetKey={`${deferredQuery}|${Object.values(listed)}|${game}`}
          emptyTitle="No moves match these filters"
        />
      </div>
    </Page>
  );
}
