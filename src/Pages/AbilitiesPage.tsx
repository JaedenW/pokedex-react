import React from 'react';
import { Link } from 'react-router';
import { abilityIndexPath, idFromUrl, useApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import PageHeader from '../Components/PageHeader';
import SectionTabs, { MOVE_TABS } from '../Components/SectionTabs';
import {
  Chip,
  EmptyState,
  Page,
  Panel,
  ResultCount,
  SearchInput,
  ShowMore,
} from '../Components/ui';
import { matches } from '../Utils/search';
import { useGame, useIntroducedByGame } from '../Hooks/useGame';
import { hasAbilities } from '../Utils/history';
import { FIRST_FORM_ID } from '../Utils/forms';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import type { NamedAPIResourceList } from '../types/pokeapi';

const BATCH = 90;

export default function AbilitiesPage() {
  useDocumentTitle('Abilities');
  const index = useApi<NamedAPIResourceList>(abilityIndexPath);
  const {
    params,
    query,
    deferredQuery: deferred,
    setQuery,
    setParam,
  } = useUrlFilters();
  const { game, generation } = useGame();
  // no Pokémon game uses the ones numbered from here on
  const known = index.results.filter((a) => idFromUrl(a.url) < FIRST_FORM_ID);
  const showAll = params.has('all');
  const none = !showAll && !hasAbilities(game, generation);
  const [count, showMore] = useVisibleCount(
    BATCH,
    `${deferred}|${game}|${showAll}`
  );
  const introduced = useIntroducedByGame('abilities', showAll);

  const abilities = React.useMemo(
    () =>
      index.results
        .filter(
          (a) =>
            !none &&
            idFromUrl(a.url) < FIRST_FORM_ID &&
            (!introduced || introduced.has(a.name)) &&
            matches(deferred, a.name)
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [index, deferred, introduced, none]
  );

  return (
    <Page>
      <PageHeader title="Abilities" subtitle={`${known.length} abilities`} />
      <SectionTabs tabs={MOVE_TABS} />
      <Panel className="mb-5">
        <SearchInput
          label="Search abilities"
          placeholder="Search abilities…"
          value={query}
          onChange={setQuery}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {game && (
            <Chip
              active={!showAll}
              onClick={() => setParam('all', showAll ? null : '1')}
            >
              <span className="truncate">Up to {versionGroupLabel(game)}</span>
            </Chip>
          )}
          <ResultCount className="ml-auto">
            {abilities.length} shown
          </ResultCount>
        </div>
      </Panel>

      {abilities.length ? (
        <>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-2.5">
            {abilities.slice(0, count).map((ability) => (
              <li key={ability.name}>
                <Link
                  to={`/ability/${ability.name}`}
                  className="block ds-frame ds-frame-hover px-4 py-2.5 t-body font-bold transition"
                >
                  {getDisplayName(ability.name)}
                </Link>
              </li>
            ))}
          </ul>
          <ShowMore
            shown={count}
            total={abilities.length}
            onMore={showMore}
            className="mt-5"
          />
        </>
      ) : (
        <EmptyState
          title={none ? 'This game has no abilities' : 'No abilities match'}
        >
          {none &&
            (generation && generation < 3
              ? 'They arrived in Generation III.'
              : `${versionGroupLabel(game ?? '')} plays without them.`)}
        </EmptyState>
      )}
    </Page>
  );
}
