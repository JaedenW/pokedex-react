import React from 'react';
import {
  Navigate,
  useLocation,
  useNavigationType,
  useParams,
} from 'react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import {
  pathFromUrl,
  segment,
  useApi,
  useApiQuery,
  useEvolutionChain,
  usePokemon,
} from '../api/pokeapi';
import { placesOf, type GameIndex, type Mon, type Place } from '../data/decode';
import { useGameIndex } from '../data/load';
import { neighbours } from '../data/neighbours';
import { asForm, isHere, useMyTeam } from '../data/team';
import { STATS } from '../data/filters';
import { useGame } from '../Hooks/useGame';
import { dialogOpen } from '../Hooks/useDialog';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { hasPosition } from '../Hooks/useScrollRestoration';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { evolutionWays, isBred } from '../Utils/evolution';
import { resolveQuery } from '../Utils/prefetchPokemon';
import { useSelection } from '../Utils/selection';
import { getDefaultVariety, varietyOf } from '../Utils/species';
import {
  compareVersionGroups,
  getDisplayName,
  versionGroupLabel,
  gameInWords,
} from '../Utils/text';
import EvolutionTab from '../Components/pokemon/EvolutionTab';
import GalleryTab from '../Components/pokemon/GalleryTab';
import LocationsTab from '../Components/pokemon/LocationsTab';
import MovesTab from '../Components/pokemon/MovesTab';
import OverviewTab from '../Components/pokemon/OverviewTab';
import PokemonHero from '../Components/pokemon/PokemonHero';
import { LevelMoves, useLevelMoves } from '../Components/EntryPane';
import { PartBoundary } from '../Components/ErrorBoundary';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '../Components/Icons';
import { Heading, Meter } from '../Components/kit';
import Link, { useFollow } from '../Components/Link';
import PokemonSprite from '../Components/PokemonSprite';
import { Matchups } from '../Components/TypeChart';
import { Loading, Page, Panel, buttonClass } from '../Components/ui';
import Screen from '../console/Screen';
import { cn } from '../Utils/cn';
import type { ChainLink, Pokemon, PokemonSpecies } from '../types/pokeapi';

/* ---------- how to get one ---------- */

/** The path through a family that ends at one species. */
function lineTo(link: ChainLink, name: string): ChainLink[] | null {
  if (link.species.name === name) return [link];
  for (const next of link.evolves_to) {
    const rest = lineTo(next, name);
    if (rest) return isBred(next.species.name) ? rest : [link, ...rest];
  }
  return null;
}

const PlacesLine = ({ says, places }: { says: string; places: Place[] }) =>
  places.length > 0 && (
    <p className="mt-0.5 t-small text-muted">
      {says}{' '}
      {places.slice(0, 3).map((place, index) => (
        <React.Fragment key={place.id}>
          {index > 0 && ', '}
          <Link
            to={`/location/${place.slug}`}
            className="font-bold text-link underline underline-offset-2"
          >
            {place.name}
          </Link>
        </React.Fragment>
      ))}
      {places.length > 3 && ` and ${places.length - 3} more`}
    </p>
  );

function GetOne({
  game,
  mon,
  species,
}: {
  game: GameIndex;
  mon: Mon;
  species: PokemonSpecies;
}) {
  const { game: selected, regions } = useGame();
  const chain = useEvolutionChain(
    species.evolution_chain
      ? pathFromUrl(species.evolution_chain.url)
      : 'evolution-chain/1'
  );
  const line = (species.evolution_chain && lineTo(chain.chain, mon.slug)) || [];
  const steps = line.flatMap((link, index) => {
    const step = game.monBySlug.get(link.species.name);
    if (!step) return []; // it came later than this game
    const places = placesOf(game, step);
    const before = line[index - 1]?.species.name;
    const from = before && game.monBySlug.get(before);
    const ways = from
      ? evolutionWays(
          link.evolution_details,
          link.species.name,
          before,
          selected,
          regions
        ).ways.map((way) => (way.form ? `${way.text} (${way.form})` : way.text))
      : [];
    return [{ step, ...places, from, ways }];
  });
  const shown = steps.length
    ? steps
    : [
        {
          step: mon,
          ...placesOf(game, mon),
          from: undefined,
          ways: [],
        },
      ];

  return (
    <ol className="grid gap-3">
      {shown.map(({ step, wild, given, from, ways }) => (
        <li key={step.id} className="flex items-center gap-3 row p-3 pr-4">
          <Link to={`/pokemon/${step.slug}`} aria-label={step.name}>
            <PokemonSprite id={step.form} className="size-20" />
          </Link>
          <div className="min-w-0">
            <Link
              to={`/pokemon/${step.slug}`}
              className="t-h3 underline-offset-2 hover:underline"
            >
              {step.name}
            </Link>
            {from && (
              <p className="mt-0.5 t-small text-muted">
                {from.name}
                {ways.length ? `: ${ways.join(', or ')}` : ' evolves'}
              </p>
            )}
            <PlacesLine says="Lives at" places={wild} />
            <PlacesLine says="Given or traded at" places={given} />
            {!from && !wild.length && !given.length && (
              <p className="mt-0.5 t-small text-muted">
                {!selected
                  ? 'Choose a game to see where it lives.'
                  : !game.name
                    ? `Not in ${versionGroupLabel(selected)}.`
                    : !game.places.length
                      ? 'Nobody has recorded where this one lives.'
                      : step.baby
                        ? 'Hatches from an Egg.'
                        : 'Not found in the wild in this game.'}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- in battle ---------- */

function TeamNote({ game, mon }: { game: GameIndex; mon: Mon }) {
  const team = useMyTeam(game);
  if (!team.length) return null;
  const strong = team.filter(({ mon: mine }) =>
    mine.types.some((type) => game.taken(type, mon) > 1)
  );
  return (
    <p className="mt-4 t-body text-muted">
      {strong.length
        ? `On your team, ${strong
            .map((t) => t.mon.name)
            .join(
              ' and '
            )} ${strong.length > 1 ? 'have' : 'has'} the type for it.`
        : 'Nobody on your team has a type it is weak to.'}
    </p>
  );
}

const StatList = ({ mon }: { mon: Mon }) => (
  <dl className="grid gap-3">
    {STATS.map(({ id, label }, index) => (
      <div
        key={id}
        className="grid grid-cols-[5.5rem_2.75rem_1fr] items-center gap-3"
      >
        <dt className="t-small text-muted">{label}</dt>
        <dd className="text-right t-body font-bold">{mon.stats[index]}</dd>
        <dd>
          <Meter share={mon.stats[index] / 180} className="h-2.5" />
        </dd>
      </div>
    ))}
    <div className="grid grid-cols-[5.5rem_2.75rem_1fr] gap-3">
      <dt className="t-small text-muted">Total</dt>
      <dd className="text-right t-body font-bold">{mon.total}</dd>
    </div>
  </dl>
);

/* ---------- everything else ---------- */

const EXTRAS = [
  { id: 'overview', label: 'Details, abilities and Pokédex entries' },
  { id: 'gallery', label: 'Forms and pictures' },
  { id: 'evolution', label: 'The whole family' },
  { id: 'moves', label: 'Every move, by how it is learned' },
  { id: 'locations', label: 'Every place, in every game' },
] as const;
type Extra = (typeof EXTRAS)[number]['id'];

function Extras({
  species,
  formName,
  open,
  onOpen,
  onForm,
}: {
  species: PokemonSpecies;
  formName: string;
  open: Extra | null;
  onOpen: (extra: Extra | null) => void;
  onForm: (name: string) => void;
}) {
  // the last form stays until the next has come, and the button keeps focus
  const pokemon = usePokemon(React.useDeferredValue(formName));
  const { game, chooseGame } = useSelection();
  // a link to one of them is there to be read, so bring it into view; going
  // back to one returns to where the reader was
  const ref = React.useRef<HTMLDivElement>(null);
  const returning =
    useNavigationType() === 'POP' && hasPosition(useLocation().key);
  const linked = React.useRef(open && !returning);
  React.useEffect(() => {
    if (linked.current) ref.current?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <div ref={ref} className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-3">
      {EXTRAS.map(({ id, label }) => {
        const isOpen = open === id;
        return (
          <section key={id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`extra-${id}`}
                onClick={() => onOpen(isOpen ? null : id)}
                className="flex min-h-14 w-full items-center justify-between gap-3 row row-hover px-5 py-2 text-left t-h3 transition"
              >
                {label}
                <ChevronDownIcon
                  className={cn(
                    'size-5 shrink-0 transition-transform',
                    isOpen && 'rotate-180'
                  )}
                />
              </button>
            </h3>
            <div id={`extra-${id}`} hidden={!isOpen} className="pt-3 pb-5">
              {isOpen && (
                <PartBoundary resetKey={`${id}|${formName}|${game}`}>
                  <React.Suspense fallback={<Loading />}>
                    {id === 'overview' && (
                      <OverviewTab species={species} pokemon={pokemon} />
                    )}
                    {id === 'gallery' && (
                      <GalleryTab
                        species={species}
                        pokemon={pokemon}
                        formName={formName}
                        onSelectForm={onForm}
                      />
                    )}
                    {id === 'evolution' && <EvolutionTab species={species} />}
                    {id === 'moves' && (
                      <MovesTab
                        species={species}
                        pokemon={pokemon}
                        game={game}
                        onGameChange={(name) => void chooseGame(name)}
                      />
                    )}
                    {id === 'locations' && <LocationsTab pokemon={pokemon} />}
                  </React.Suspense>
                </PartBoundary>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------- the page ---------- */

/** Says so when the game doesn't have it, and offers one that does. */
function NotHere({ mon, pokemon }: { mon: Mon; pokemon: Pokemon | undefined }) {
  const { game, chooseGame } = useSelection();
  const games = [
    ...new Set(
      pokemon?.moves.flatMap((move) =>
        move.version_group_details.map((d) => d.version_group.name)
      )
    ),
  ].sort(compareVersionGroups);
  // the next to have it, or the last that did
  const near =
    games.find((name) => compareVersionGroups(name, game ?? '') > 0) ??
    games.at(-1);
  return (
    <Notice
      says={`${mon.name} is not in ${versionGroupLabel(game ?? '')}.`}
      action={`Switch to ${gameInWords(near ?? null)}`}
      onAction={() => void chooseGame(near ?? null)}
    />
  );
}

const Notice = ({
  says,
  action,
  onAction,
}: {
  says: string;
  action: string;
  onAction: () => void;
}) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 frame px-5 py-3">
    <p className="min-w-0 flex-[1_1_14rem] t-body">
      <strong>{says}</strong> This is how it is elsewhere.
    </p>
    <button
      type="button"
      onClick={onAction}
      className={buttonClass('primary', 'sm')}
    >
      {action}
    </button>
  </div>
);

const Neighbour = ({ mon, by }: { mon: Mon | undefined; by: -1 | 1 }) =>
  mon && (
    <Link
      to={`/pokemon/${mon.slug}`}
      beside
      className={buttonClass(
        'secondary',
        'md',
        `max-w-[calc(50%-0.25rem)]! min-w-0 px-3! max-sm:gap-1 max-sm:px-2! ${by > 0 ? 'ml-auto' : ''}`
      )}
    >
      {by < 0 && <ChevronLeftIcon className="size-5 shrink-0" />}
      <span className="sr-only">{by < 0 ? 'Previous:' : 'Next:'}</span>
      <PokemonSprite
        id={mon.form}
        className="size-9 shrink-0 max-[22.5rem]:hidden"
      />
      <span className="truncate">{mon.name}</span>
      {by > 0 && <ChevronRightIcon className="size-5 shrink-0" />}
    </Link>
  );

function Entry({
  game,
  mon,
  elsewhere,
}: {
  game: GameIndex;
  mon: Mon;
  elsewhere: boolean;
}) {
  const { params, setParam } = useUrlFilters();
  const follow = useFollow();
  const species = useApiQuery<PokemonSpecies>(
    `pokemon-species/${segment(mon.slug)}`
  ).data;
  const varieties = species?.varieties.map((v) => v.pokemon.name) ?? [];
  const wanted = params.get('form');
  // the form the game has, as Legends: Arceus has Hisui's
  const own = species && varietyOf(species, mon.form).pokemon.name;
  const formName = wanted && varieties.includes(wanted) ? wanted : own;
  const pokemon = useApiQuery<Pokemon>(
    `pokemon/${segment(formName ?? mon.slug)}`,
    Boolean(formName)
  ).data;
  // what the page is about: the game's own form, or the one chosen
  const shown = pokemon && formName !== own ? asForm(game, mon, pokemon) : mon;
  const here = !elsewhere && isHere(game, shown);
  const tab = EXTRAS.find((t) => t.id === params.get('tab'))?.id ?? null;
  useDocumentTitle(mon.name);

  const { prev, next } = neighbours(game, mon.slug);
  const go = (direction: -1 | 1) => {
    const target = direction < 0 ? prev : next;
    if (target) void follow(`/pokemon/${target.slug}`, true);
  };
  const goByKey = React.useEffectEvent(go);

  // ← / → move through the Pokédex
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || event.repeat || dialogOpen()) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return;
      }
      if (
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
        target.role === 'combobox' ||
        target.isContentEditable
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') goByKey(-1);
      else if (event.key === 'ArrowRight') goByKey(1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // swipe the artwork sideways for the previous or next Pokémon
  const swipeStart = React.useRef<{ id: number; x: number; y: number } | null>(
    null
  );
  function onTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    // two fingers pinch, and one pans a page that is zoomed in
    const zooming =
      event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01;
    swipeStart.current = zooming
      ? null
      : { id: touch.identifier, x: touch.clientX, y: touch.clientY };
  }
  function onTouchEnd(event: React.TouchEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    const touch = Array.from(event.changedTouches).find(
      (t) => t.identifier === start?.id
    );
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
    go(dx > 0 ? -1 : 1);
  }

  return (
    <Page>
      {elsewhere && <NotHere mon={mon} pokemon={pokemon} />}
      {!elsewhere && !here && (
        <Notice
          says={`${shown.name} is not in ${versionGroupLabel(game.name ?? '')}.`}
          action={`Show ${mon.name} as it is there`}
          onAction={() => setParam('form', null)}
        />
      )}
      <Screen name="entry" mon={mon} />
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => (swipeStart.current = null)}
      >
        <PokemonHero
          game={game}
          mon={mon}
          species={species}
          pokemon={pokemon}
          here={here}
        />
      </div>

      <div className="mt-4 flex gap-2">
        <Neighbour mon={prev} by={-1} />
        <Neighbour mon={next} by={1} />
      </div>

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <Heading title="How to get one" />
          <PartBoundary resetKey={mon.slug}>
            <React.Suspense fallback={<Loading />}>
              <Family game={game} mon={mon} />
            </React.Suspense>
          </PartBoundary>
        </section>
        <section>
          <Heading title="In battle" note="What each type of move does to it" />
          <Matchups game={game} types={shown.types} />
          <PartBoundary resetKey={mon.slug}>
            <React.Suspense fallback={null}>
              <TeamNote game={game} mon={shown} />
            </React.Suspense>
          </PartBoundary>
          {here && (
            <Link
              to={`/battle/${shown === mon || !formName ? mon.slug : formName}`}
              className={buttonClass('secondary', 'md', 'mt-4')}
            >
              Find what beats it
            </Link>
          )}
        </section>
        <section>
          <Heading title="Stats" />
          <StatList mon={shown} />
        </section>
        <section>
          <Heading title="Moves as it levels up" />
          <Levels mon={mon} form={shown === mon ? undefined : pokemon} />
        </section>
      </div>

      <section className="mt-10">
        <Heading title={`Everything else on ${mon.name}`} />
        <PartBoundary resetKey={mon.slug}>
          <React.Suspense fallback={<Loading />}>
            <ExtrasOf
              mon={mon}
              formName={formName}
              open={tab}
              onOpen={(id) => setParam('tab', id)}
              onForm={(name) => {
                setParam('form', name === own ? null : name);
              }}
            />
          </React.Suspense>
        </PartBoundary>
      </section>
    </Page>
  );
}

const Family = ({ game, mon }: { game: GameIndex; mon: Mon }) => (
  <GetOne
    game={game}
    mon={mon}
    species={useApi<PokemonSpecies>(`pokemon-species/${segment(mon.slug)}`)}
  />
);

function Levels({ mon, form }: { mon: Mon; form: Pokemon | undefined }) {
  const { game } = useSelection();
  const rows = useLevelMoves(mon, form);
  return (
    <>
      {/* as far out as the rows' own padding, so the numbers meet the heading */}
      {rows && rows.length > 0 && (
        <LevelMoves rows={rows} className="-mx-2 mb-3 sm:grid-cols-2" />
      )}
      <p className="t-small text-muted">
        {!game
          ? 'Choose a game to see what it learns at each level.'
          : !rows
            ? 'Looking up what it learns…'
            : rows.length
              ? 'Open one to read it beside this page.'
              : `Nothing is recorded for ${versionGroupLabel(game)}.`}
      </p>
      {!game && (
        <Link to="/games" className={buttonClass('secondary', 'md', 'mt-3')}>
          Choose a game
        </Link>
      )}
    </>
  );
}

function ExtrasOf({
  mon,
  formName,
  ...props
}: { mon: Mon; formName: string | undefined } & Omit<
  React.ComponentProps<typeof Extras>,
  'species' | 'formName'
>) {
  const species = useApi<PokemonSpecies>(
    `pokemon-species/${segment(mon.slug)}`
  );
  return (
    <Extras
      species={species}
      formName={formName ?? getDefaultVariety(species).pokemon.name}
      {...props}
    />
  );
}

/** An id or a form's name leads to the species, keeping the rest of the link. */
function Elsewhere({ name }: { name: string }) {
  const { search } = useLocation();
  const { data } = useSuspenseQuery(resolveQuery(name));
  const params = new URLSearchParams(search);
  let slug: string;
  if ('redirect' in data) {
    slug = data.redirect;
    if (data.form) params.set('form', data.form);
    else params.delete('form');
  } else {
    slug = data.species.name;
  }
  // newer than the index, so there is only what PokéAPI itself says
  if (slug === name) {
    return (
      <Page>
        <Panel title={getDisplayName(name)}>
          <p className="t-body">
            This one is too new for the site’s own lists. They are brought up to
            date with each release.
          </p>
        </Panel>
      </Page>
    );
  }
  return (
    <Navigate
      to={`/pokemon/${slug}${params.size ? `?${params}` : ''}`}
      replace
    />
  );
}

/** Not in the selected game, but perhaps in another. */
function OtherGame({ name }: { name: string }) {
  const every = useGameIndex(null);
  const mon = every.monBySlug.get(name);
  return mon ? (
    <Entry key={mon.id} game={every} mon={mon} elsewhere />
  ) : (
    <Elsewhere name={name} />
  );
}

export default function PokemonPage() {
  const { name = '' } = useParams();
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const mon = game.monBySlug.get(name);
  return mon ? (
    <Entry key={mon.id} game={game} mon={mon} elsewhere={false} />
  ) : (
    <OtherGame name={name} />
  );
}
