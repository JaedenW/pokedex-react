import { unescapePart } from '../Utils/unescape';
import React from 'react';
import { useLocation, useParams } from 'react-router';
import { useGameIndex } from '../data/load';
import { useSelection } from '../Utils/selection';
import { PartBoundary } from '../Components/ErrorBoundary';
import { Heading, MonRow } from '../Components/kit';
import Link from '../Components/Link';
import { segment, useApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import AreaEncounters from '../Components/AreaEncounters';
import Screen from '../console/Screen';
import DetailBanner from '../Components/DetailBanner';
import { EmptyState, Loading, Page } from '../Components/ui';
import {
  areaLabel,
  englishName,
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { Location } from '../types/pokeapi';

/** Who lives here in the selected game. */
function Residents({ slug }: { slug: string }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const place = game.placeBySlug.get(slug);
  if (!selected) return null;
  if (!place?.mons.length) {
    return (
      <p className="mb-6 frame px-5 py-3 t-body">
        {game.places.length
          ? `Nothing wild is recorded here in ${versionGroupLabel(selected)}.`
          : `Nobody has recorded where Pokémon live in ${versionGroupLabel(selected)}.`}
      </p>
    );
  }
  return (
    <section className="mb-10">
      <Heading
        title={`${place.mons.length} Pokémon live here`}
        note={`In ${versionGroupLabel(selected)}`}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {place.mons.map((mon) => (
          <li key={mon.id}>
            <MonRow mon={mon} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The place on the console's screens, if anything lives there. */
function PlaceOnScreen({ slug }: { slug: string }) {
  const { game: selected } = useSelection();
  const place = useGameIndex(selected).placeBySlug.get(slug);
  return place?.mons.length ? <Screen name="place" place={place} /> : null;
}

export default function LocationPage() {
  const { name: param = '' } = useParams();
  const location = useApi<Location>(`location/${segment(param)}`);
  const { name } = location; // the address may hold an id
  const title = englishName(location.names, name);
  const region = location.region?.name;
  useDocumentTitle(title);

  // a link to one area opens there
  const { hash } = useLocation();
  React.useEffect(() => {
    if (!hash) return;
    document
      .getElementById(unescapePart(hash.slice(1)))
      ?.scrollIntoView({ block: 'start' });
  }, [hash]);

  return (
    <Page>
      <PartBoundary resetKey={name}>
        <React.Suspense fallback={null}>
          <PlaceOnScreen slug={name} />
        </React.Suspense>
      </PartBoundary>
      <DetailBanner
        eyebrow={
          region ? (
            <Link
              to={`/region/${region}`}
              className="underline underline-offset-2"
            >
              {getDisplayName(region)}
            </Link>
          ) : (
            'Location'
          )
        }
        title={title}
        subtitle={
          location.game_indices.length > 0
            ? `Appears in ${[
                ...new Set(
                  location.game_indices.map((g) =>
                    formatGeneration(g.generation.name)
                  )
                ),
              ].join(', ')}`
            : undefined
        }
      />

      <PartBoundary resetKey={name}>
        <React.Suspense fallback={<Loading />}>
          <Residents slug={name} />
        </React.Suspense>
      </PartBoundary>

      {location.areas.length ? (
        <AreaEncounters
          key={name}
          areas={location.areas.map((area) => {
            const label = areaLabel(area.name, name);
            const only = location.areas.length === 1;
            return {
              name: area.name,
              title: only && label === 'Main area' ? 'Wild Pokémon' : label,
            };
          })}
        />
      ) : (
        <EmptyState title="No encounter data for this location">
          It may be a story location with no wild Pokémon.
        </EmptyState>
      )}
    </Page>
  );
}
