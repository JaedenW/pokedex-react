import { useApi } from '../api/pokeapi';
import { useGameIndex } from '../data/load';
import { spotsOf } from '../data/places';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { matches } from '../Utils/search';
import { useSelection } from '../Utils/selection';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import LinkChips from '../Components/LinkChips';
import { Heading, useCaught } from '../Components/kit';
import { EmptyState, Page, SearchInput } from '../Components/ui';
import type { NamedAPIResourceList } from '../types/pokeapi';
import { SpotRow } from './JourneyPage';

export default function PlacesPage() {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const caught = useCaught();
  const regions = useApi<NamedAPIResourceList>('region?limit=100');
  const { query, deferredQuery, setQuery } = useUrlFilters();
  useDocumentTitle('Places');

  const all = selected ? spotsOf(game, caught) : [];
  const spots = all.filter(({ place }) => matches(deferredQuery, place.name));
  const label = selected && versionGroupLabel(selected);

  return (
    <Page wide>
      <Heading
        as="h1"
        title={all.length ? `${all.length} places in ${label}` : 'Places'}
        note={
          all.length
            ? 'Those with the most you have not caught come first.'
            : selected
              ? `Nobody has recorded where Pokémon live in ${label}, but every region can be read about.`
              : 'Choose a game to see where its Pokémon live, or read about a region.'
        }
      />
      {all.length > 0 && (
        <>
          <SearchInput
            label="Find a place"
            placeholder="Find a place"
            value={query}
            onChange={setQuery}
            className="mb-4 max-w-md"
          />
          {spots.length ? (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {spots.map((spot) => (
                <li key={spot.place.id}>
                  <SpotRow spot={spot} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No place by that name" />
          )}
        </>
      )}
      <section className="mt-10">
        <Heading title="Every region" />
        <LinkChips
          items={regions.results.map((region) => ({
            to: `/region/${region.name}`,
            label: getDisplayName(region.name),
          }))}
        />
      </section>
    </Page>
  );
}
