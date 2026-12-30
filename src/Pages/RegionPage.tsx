import React from 'react';
import { useParams } from 'react-router';
import { useRegionData } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import DetailBanner from '../Components/DetailBanner';
import LinkChips, { gameLinks } from '../Components/LinkChips';
import { Page, Panel, ResultCount, SearchInput } from '../Components/ui';
import { matches } from '../Utils/search';
import {
  englishName,
  formatGeneration,
  getDisplayName,
  locationLabel,
  plural,
} from '../Utils/text';

export default function RegionPage() {
  const { name: param = '' } = useParams();
  const region = useRegionData(param);
  const { name } = region; // the address may hold an id
  const title = englishName(region.names, name);
  useDocumentTitle(title);
  const { query, deferredQuery: deferred, setQuery } = useUrlFilters();

  const locations = React.useMemo(
    () =>
      region.locations
        .filter((l) => matches(deferred, l.name))
        .map((l) => ({
          to: `/location/${l.name}`,
          label: locationLabel(l.name, name),
        }))
        .sort((a, b) =>
          a.label.localeCompare(b.label, undefined, { numeric: true })
        ),
    [region, name, deferred]
  );

  return (
    <Page>
      <DetailBanner
        back="/regions"
        eyebrow={
          region.main_generation
            ? `Region · ${formatGeneration(region.main_generation.name)}`
            : 'Region'
        }
        title={title}
        subtitle={plural(region.locations.length, 'location')}
      />

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Games set here">
          <LinkChips
            emptyTitle="No main-series game is set here"
            items={gameLinks(region.version_groups)}
          />
        </Panel>
        <Panel title="Pokédexes">
          <LinkChips
            emptyTitle="This region has no Pokédex"
            items={region.pokedexes.map((p) => ({
              to: `/dex/${p.name}`,
              label: getDisplayName(p.name),
            }))}
          />
        </Panel>
      </div>

      <Panel title="Locations">
        <SearchInput
          label="Filter locations"
          placeholder="Filter locations…"
          value={query}
          onChange={setQuery}
          className="mb-3"
        />
        <ResultCount className="mb-3">{locations.length} shown</ResultCount>
        <LinkChips items={locations} emptyTitle="No locations match" />
      </Panel>
    </Page>
  );
}
