import React from 'react';
import { Link } from 'react-router';
import { abilityIndexPath, useApi } from '../api/pokeapi';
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
  buttonClass,
} from '../Components/ui';
import { rankMatch } from '../Utils/search';
import { useIntroducedByGame } from '../Hooks/useGame';
import { useSelection } from '../Utils/selection';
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
  const { game } = useSelection();
  const showAll = params.has('all');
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
            (!introduced || introduced.has(a.name)) &&
            (!deferred || rankMatch(deferred, a.name) !== Infinity)
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [index, deferred, introduced]
  );

  return (
    <Page>
      <PageHeader title="Abilities" subtitle={`${index.count} abilities`} />
      <SectionTabs tabs={MOVE_TABS} />
      <Panel className="mb-5">
        <SearchInput
          label="Search abilities"
          placeholder="Search abilities…"
          value={query}
          onChange={setQuery}
        />
        {(game || query) && (
          <div className="mt-3 flex items-center gap-2">
            {game && (
              <Chip
                active={!showAll}
                onClick={() => setParam('all', showAll ? null : '1')}
              >
                Up to {versionGroupLabel(game)}
              </Chip>
            )}
            <ResultCount className="ml-auto">
              {abilities.length} shown
            </ResultCount>
          </div>
        )}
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
          {count < abilities.length && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={showMore}
                className={buttonClass('primary', 'md')}
              >
                Show more ({abilities.length - count} left)
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState title="No abilities match" />
      )}
    </Page>
  );
}
