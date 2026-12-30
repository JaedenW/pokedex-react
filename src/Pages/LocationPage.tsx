import React from 'react';
import { useLocation, useParams } from 'react-router';
import { useGameIndex } from '../data/load';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { PartBoundary } from '../Components/ErrorBoundary';
import { CheckIcon, PokeballIcon } from '../Components/Icons';
import { Heading, useCatch, useCaught } from '../Components/kit';
import PokemonSprite from '../Components/PokemonSprite';
import Link from '../Components/Link';
import { segment, useApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import AreaEncounters from '../Components/AreaEncounters';
import Screen from '../console/Screen';
import DetailBanner from '../Components/DetailBanner';
import { EmptyState, Loading, Page, buttonClass } from '../Components/ui';
import {
  areaLabel,
  englishName,
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { Location } from '../types/pokeapi';

/** Who lives here in the selected game, to be ticked off. */
function Residents({ slug }: { slug: string }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const caught = useCaught();
  const mark = useCatch();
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
  // the count is of the game's Pokédex, as it is everywhere else
  const listed = place.mons.filter((mon) => game.roster.includes(mon));
  const others = place.mons.length - listed.length;
  const left = listed.filter((mon) => !caught.has(mon.id));
  return (
    <section className="mb-8">
      <Heading
        title={
          left.length
            ? `${left.length} of ${listed.length} still to catch`
            : `All ${listed.length} caught`
        }
        note={`In ${versionGroupLabel(selected)}${others ? `, with ${others} more from outside its Pokédex` : ''}. Tap the ball once you have one.`}
        action={
          <button
            type="button"
            onClick={() => mark(listed, left.length > 0)}
            className={buttonClass('secondary', 'md')}
          >
            {left.length ? 'Mark them all caught' : 'Clear them all'}
          </button>
        }
      />
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {place.mons.map((mon) => {
          const has = caught.has(mon.id);
          return (
            <li key={mon.id} className="flex items-center row pr-2">
              <Link
                to={`/pokemon/${mon.slug}`}
                className="flex min-h-16 min-w-0 flex-1 items-center gap-2 pl-2"
              >
                <PokemonSprite id={mon.form} className="size-14 shrink-0" />
                <span className="t-body font-bold break-words">{mon.name}</span>
              </Link>
              <button
                type="button"
                aria-pressed={has}
                aria-label={`${mon.name} caught`}
                onClick={() => mark([mon], !has)}
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-full',
                  has ? 'bg-strong text-on-strong' : 'text-muted'
                )}
              >
                {has ? (
                  <CheckIcon className="size-5" />
                ) : (
                  <PokeballIcon className="size-6" />
                )}
              </button>
            </li>
          );
        })}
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
      .getElementById(decodeURIComponent(hash.slice(1)))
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
