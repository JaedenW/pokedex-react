import React from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { apiUrl, idFromUrl, usePokemon } from '../api/pokeapi';
import { pokemonSpriteUrl } from '../api/sprites';
import { usePrevNext, type Neighbour } from '../Hooks/usePrevNext';
import { dialogOpen } from '../Hooks/useDialog';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { BackButton } from '../Components/PageHeader';
import { ChevronLeftIcon, ChevronRightIcon } from '../Components/Icons';
import { Loading, Page, TabPanel, Tabs, buttonClass } from '../Components/ui';
import PokemonHero from '../Components/pokemon/PokemonHero';
import OverviewTab from '../Components/pokemon/OverviewTab';
import GalleryTab from '../Components/pokemon/GalleryTab';
import EvolutionTab from '../Components/pokemon/EvolutionTab';
import MovesTab from '../Components/pokemon/MovesTab';
import LocationsTab from '../Components/pokemon/LocationsTab';
import { fetchJson, HttpError } from '../Utils/fetchJson';
import { pokemonHref } from '../Utils/dex';
import { learnsMovesIn } from '../Utils/history';
import { useSelection } from '../Utils/selection';
import { useGame, useGameRoster } from '../Hooks/useGame';
import { getDefaultVariety } from '../Utils/species';
import {
  formatDexNumber,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { Pokemon, PokemonSpecies } from '../types/pokeapi';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'evolution', label: 'Evolution' },
  { id: 'moves', label: 'Moves' },
  { id: 'locations', label: 'Locations' },
] as const;
type TabId = (typeof TABS)[number]['id'];

type Resolved =
  { species: PokemonSpecies } | { redirect: string; form: string | null };

// Links may name a species ("charizard"), a form ("charizard-mega-x") or an id
async function resolveSpecies(name: string): Promise<Resolved> {
  try {
    return {
      species: await fetchJson<PokemonSpecies>(
        apiUrl(`pokemon-species/${name}`)
      ),
    };
  } catch (error) {
    if (!(error instanceof HttpError && error.status === 404)) throw error;
    const pokemon = await fetchJson<Pokemon>(apiUrl(`pokemon/${name}`));
    // the default form ("deoxys-normal") is the species page as it is
    return {
      redirect: pokemon.species.name,
      form: pokemon.is_default ? null : pokemon.name,
    };
  }
}

function NeighbourLink({
  neighbour,
  direction,
}: {
  neighbour: Neighbour;
  direction: 'prev' | 'next';
}) {
  return (
    <Link
      to={pokemonHref(neighbour.species.name)}
      className="flex h-12 max-w-44 min-w-0 items-center gap-1 rounded-full ds-gloss-silver py-0.5 pr-3 pl-2 ds-key transition hover:brightness-105 sm:max-w-56"
    >
      {direction === 'prev' && <ChevronLeftIcon className="size-5 shrink-0" />}
      <img
        src={pokemonSpriteUrl(idFromUrl(neighbour.species.url))}
        alt=""
        className="hidden size-10 shrink-0 [image-rendering:pixelated] sm:block"
      />
      <span className="min-w-0 text-left">
        <span className="sr-only">
          {direction === 'prev' ? 'Previous:' : 'Next:'}{' '}
        </span>
        <span className="block t-label leading-none text-pk-muted">
          {formatDexNumber(neighbour.number)}
        </span>{' '}
        <span
          className="block truncate t-small leading-tight font-bold max-[24rem]:text-base"
          title={getDisplayName(neighbour.species.name)}
        >
          {getDisplayName(neighbour.species.name)}
        </span>
      </span>
      {direction === 'next' && <ChevronRightIcon className="size-5 shrink-0" />}
    </Link>
  );
}

function PokemonView({ species }: { species: PokemonSpecies }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { game, chooseGame } = useSelection();
  const { group, generation } = useGame();
  const roster = useGameRoster(group?.pokedexes.map((p) => p.name) ?? []);
  const defaultForm = getDefaultVariety(species).pokemon.name;
  const formName = params.get('form') ?? defaultForm;
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ??
    'overview') as TabId;
  const pokemon = usePokemon(formName);
  const { prev, next, number, pokedex } = usePrevNext(species.name);

  useDocumentTitle(getDisplayName(species.name));

  function setParam(key: string, value: string | null) {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (value) updated.set(key, value);
        else updated.delete(key);
        return updated;
      },
      { replace: true }
    );
  }

  // the tabs stick to the top; a new one starts from its beginning
  const tabsRef = React.useRef<HTMLDivElement>(null);
  function chooseTab(id: TabId) {
    setParam('tab', id === 'overview' ? null : id);
    const anchor = tabsRef.current;
    const scroller = anchor?.closest('[data-scroll-root]');
    if (!anchor || !scroller) return;
    const above =
      anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    if (above < 0) scroller.scrollTop += above;
  }

  // ← / → move through the Pokédex
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || dialogOpen()) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
        target.isContentEditable
      ) {
        return;
      }
      const neighbour =
        event.key === 'ArrowLeft'
          ? prev
          : event.key === 'ArrowRight'
            ? next
            : undefined;
      if (neighbour) navigate(pokemonHref(neighbour.species.name));
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prev, next, navigate]);

  // swipe the artwork sideways for the previous or next Pokémon
  const swipeStart = React.useRef<{ x: number; y: number } | null>(null);
  function onTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    swipeStart.current = { x: touch.clientX, y: touch.clientY };
  }
  function onTouchEnd(event: React.TouchEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
    const neighbour = dx > 0 ? prev : next;
    if (neighbour) navigate(pokemonHref(neighbour.species.name));
  }

  const dexLabel =
    pokedex === 'national'
      ? 'National Pokédex'
      : `${getDisplayName(pokedex)} Pokédex`;
  const teamHref = `/team?${game ? `game=${game}&` : ''}team=${species.name}`;

  return (
    <Page>
      <div className="mb-4 flex items-center gap-2">
        <BackButton fallback={`/dex/${pokedex}`} />
        <div className="ml-auto flex min-w-0 flex-wrap justify-end gap-2">
          {prev && <NeighbourLink neighbour={prev} direction="prev" />}
          {next && <NeighbourLink neighbour={next} direction="next" />}
        </div>
      </div>

      <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <PokemonHero
          species={species}
          pokemon={pokemon}
          // the National number is always shown, so don't repeat it
          dexNumber={pokedex === 'national' ? undefined : number}
          dexLabel={dexLabel}
          teamHref={teamHref}
          generation={generation}
        />
      </div>

      {game &&
        roster &&
        !roster.has(species.name) &&
        !learnsMovesIn(pokemon, game) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 ds-frame px-5 py-3">
            <p className="t-body">
              <strong>Not in {versionGroupLabel(game)}.</strong> Showing what
              the games say about it in general.
            </p>
            <button
              type="button"
              onClick={() => void chooseGame(null)}
              className={buttonClass('secondary', 'sm')}
            >
              Show all games
            </button>
          </div>
        )}

      <div ref={tabsRef} className="mt-6" />
      <div className="sticky top-0 z-30 -mx-[min(1rem,4vw)] bg-pk-cream/95 px-[min(1rem,4vw)] pt-1 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Tabs
          id="pokemon"
          label={`About ${getDisplayName(species.name)}`}
          tabs={TABS.map((t) => ({ id: t.id, label: t.label }))}
          value={tab}
          onChange={chooseTab}
        />
      </div>

      <TabPanel id="pokemon" value={tab} className="pt-5">
        <React.Suspense fallback={<Loading />}>
          {tab === 'overview' && (
            <OverviewTab species={species} pokemon={pokemon} />
          )}
          {tab === 'gallery' && (
            <GalleryTab
              species={species}
              pokemon={pokemon}
              formName={formName}
              onSelectForm={(name) =>
                setParam('form', name === defaultForm ? null : name)
              }
            />
          )}
          {tab === 'evolution' && <EvolutionTab species={species} />}
          {tab === 'moves' && (
            <MovesTab
              pokemon={pokemon}
              game={game}
              onGameChange={(name) => void chooseGame(name)}
            />
          )}
          {tab === 'locations' && <LocationsTab key={game} pokemon={pokemon} />}
        </React.Suspense>
      </TabPanel>
    </Page>
  );
}

export default function PokemonPage() {
  const { name = '' } = useParams();
  const { search } = useLocation();
  const { data } = useSuspenseQuery({
    queryKey: ['resolve-species', name],
    queryFn: () => resolveSpecies(name),
  });

  // an id or form name moves to the species page, keeping the rest of the link
  if ('redirect' in data) {
    const params = new URLSearchParams(search);
    if (data.form) params.set('form', data.form);
    else params.delete('form');
    const query = params.size ? `?${params}` : '';
    return <Navigate to={`/pokemon/${data.redirect}${query}`} replace />;
  }
  if (data.species.name !== name) {
    return <Navigate to={pokemonHref(data.species.name) + search} replace />;
  }
  return <PokemonView key={data.species.name} species={data.species} />;
}
