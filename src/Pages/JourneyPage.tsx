import React from 'react';
import { baseGame } from '../Utils/games';
import type { GameIndex } from '../data/decode';
import { typeGaps } from '../data/battle';
import { useJournal } from '../data/journal';
import { useGameIndex } from '../data/load';
import { nextInLine, spotsOf, type Spot } from '../data/places';
import { useMyTeam } from '../data/team';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useSelection } from '../Utils/selection';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import Link from '../Components/Link';
import { Art, Heading, MonRow, typeStyle, useCaught } from '../Components/kit';
import { PokeballIcon } from '../Components/Icons';
import PokemonSprite from '../Components/PokemonSprite';
import { PartBoundary } from '../Components/ErrorBoundary';
import { Loading, Page, buttonClass } from '../Components/ui';
import { cn } from '../Utils/cn';
import Screen, { useDrawn } from '../console/Screen';

export const SpotRow = ({ spot }: { spot: Spot }) => (
  <Link
    to={`/location/${spot.place.slug}`}
    className="flex min-h-20 items-center gap-3 row row-hover py-2 pr-3 pl-5 transition"
  >
    <span className="min-w-0 flex-1">
      <span className="block t-h3">{spot.place.name}</span>
      <span className="mt-1 block t-small text-muted">
        {spot.left.length
          ? `${spot.left.length} of ${spot.all.length} still to catch`
          : `All ${spot.all.length} caught`}
      </span>
    </span>
    <span className="flex shrink-0">
      {(spot.left.length ? spot.left : spot.all).slice(0, 4).map((mon) => (
        <PokemonSprite
          key={mon.id}
          id={mon.form}
          className="-ml-4 size-14 max-[24rem]:nth-[n+4]:hidden"
        />
      ))}
    </span>
  </Link>
);

function Team({ game }: { game: GameIndex }) {
  const team = useMyTeam(game).map(({ mon }) => mon);
  if (!team.length) {
    return (
      <section>
        <Heading
          title="Your team"
          note="Pick up to six, and every page can tell you how they fare."
        />
        <Link to="/team" className={buttonClass('primary', 'md')}>
          Start a team
        </Link>
      </section>
    );
  }
  const [worst] = typeGaps(game, team);
  return (
    <section>
      <Heading title="Your team" />
      <ul className="grid grid-cols-3 gap-2.5">
        {team.map((mon) => (
          <li key={mon.id}>
            <Link
              to={`/pokemon/${mon.slug}`}
              style={typeStyle(mon.types[0])}
              className="type-tile flex h-full flex-col items-center rounded-row px-1 pt-2 pb-3 text-center transition hover:brightness-105"
            >
              <Art mon={mon} className="size-20 sm:size-24" />
              <span className="max-w-full truncate t-small font-bold">
                {mon.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {worst.weak.length > worst.safe.length && (
        <p className="mt-4 t-body text-muted">
          {getDisplayName(worst.type)} moves hit {worst.weak.length} of the{' '}
          {team.length} hard.
        </p>
      )}
      <Link to="/team" className={buttonClass('secondary', 'md', 'mt-3')}>
        Open your team
      </Link>
    </section>
  );
}

/** What a visitor who hasn't chosen a game sees. */
function Start() {
  const { recent } = useJournal();
  return (
    <>
      <section
        style={typeStyle('dragon')}
        className="on-colour grid items-center overflow-hidden rounded-frame bg-(--type-deep) text-white lg:grid-cols-[1.2fr_1fr]"
      >
        <div className="p-6 sm:p-10">
          <h1 className="t-display">Which game are you playing?</h1>
          <p className="mt-4 max-w-md t-body">
            Pick one and every page reads as it was in that game: who lives
            where, what they learn, and what you still have to catch.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/games" className={buttonClass('secondary', 'lg')}>
              Choose a game
            </Link>
            <Link to="/dex" className={buttonClass('secondary', 'lg')}>
              Just look around
            </Link>
          </div>
        </div>
        <div className="flex justify-center max-lg:-mt-4">
          <Art
            mon={{ id: 445, form: 445 }}
            lazy={false}
            className="size-60 lg:size-96"
          />
        </div>
      </section>
      <section className="mt-10">
        <Heading title="Or start with a question" />
        <div className="flex flex-wrap gap-2">
          {[
            'fast dragons',
            'who learns surf',
            'electric moves over 80 power',
          ].map((q) => (
            <Link
              key={q}
              to={`/ask?q=${encodeURIComponent(q)}`}
              className={buttonClass('secondary', 'md')}
            >
              {q}
            </Link>
          ))}
        </div>
      </section>
      <Recent pages={recent} />
    </>
  );
}

const Recent = ({
  pages,
}: {
  pages: ReturnType<typeof useJournal>['recent'];
}) =>
  pages.length > 0 && (
    <section className="mt-10">
      <Heading title="Pick up where you left off" />
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {pages.map((page) => (
          <li key={page.to}>
            <Link
              to={page.to}
              className="flex min-h-20 items-center gap-3 row row-hover px-4 transition"
            >
              {page.mon ? (
                <PokemonSprite id={page.mon} className="size-16 shrink-0" />
              ) : (
                <PokeballIcon className="mx-3 size-8 shrink-0 text-muted" />
              )}
              <span className="t-body font-bold">{page.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

function Journey({ selected }: { selected: string }) {
  const game = useGameIndex(selected);
  const caught = useCaught();
  const drawn = useDrawn();
  const { recent } = useJournal();
  const { roster } = game;
  const have = roster.filter((mon) => caught.has(mon.id)).length;
  const left = roster.length - have;
  const spots = React.useMemo(() => spotsOf(game, caught), [game, caught.size]);
  const next = spots.find((spot) => spot.left.length);
  const evolve = nextInLine(game, caught);
  const missing = roster.filter((mon) => !caught.has(mon.id));
  // a face for the page: someone from the place it sends you to
  const face =
    next?.left.toSorted((a, b) => b.total - a.total)[0] ??
    missing[0] ??
    roster.at(-1)!;
  const label = versionGroupLabel(selected);

  return (
    <>
      <Screen name="journey" />
      <section
        style={typeStyle(face.types[0])}
        className={cn(
          'on-colour grid overflow-hidden rounded-frame bg-(--type-deep) text-white',
          !drawn && 'lg:grid-cols-[1.1fr_1fr]'
        )}
      >
        <div className={drawn ? 'p-6 sm:p-8' : 'p-6 sm:p-10'}>
          <p className="t-body">{label}</p>
          <h1 className="mt-2 t-display">
            {left ? `${left} left to find` : 'You caught them all'}
          </h1>
          <p className="mt-4 max-w-md t-body">
            You have {have} of the {roster.length} Pokémon in this game.
            {next &&
              ` ${next.place.name} is a good next stop, with ${next.left.length} you still need.`}
          </p>
          <div
            className="mt-6 h-3 max-w-md overflow-hidden rounded-full bg-white/25"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${(100 * have) / roster.length}%` }}
            />
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            {next && (
              <Link
                to={`/location/${next.place.slug}`}
                className={buttonClass('secondary', 'md')}
              >
                Go to {next.place.name}
              </Link>
            )}
            <Link to="/caught" className={buttonClass('secondary', 'md')}>
              {have ? 'See what is missing' : 'Mark what you have caught'}
            </Link>
          </div>
        </div>
        {!drawn && (
          <div className="flex items-end justify-center max-lg:-mt-6">
            <Art mon={face} lazy={false} className="size-60 lg:size-96" />
          </div>
        )}
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        {spots.length ? (
          <section>
            <Heading
              title="Where to look next"
              note="Places with the most you have not caught"
            />
            <div className="grid gap-2.5">
              {spots.slice(0, 4).map((spot) => (
                <SpotRow key={spot.place.id} spot={spot} />
              ))}
            </div>
            <Link
              to="/places"
              className={buttonClass('secondary', 'md', 'mt-3')}
            >
              All {spots.length} places
            </Link>
          </section>
        ) : (
          <section>
            <Heading
              title={evolve.length ? 'Ready to evolve' : 'Next in the Pokédex'}
              note={`Nobody has recorded where Pokémon live in ${label}, so this goes by what you have.`}
            />
            <div className="grid gap-2.5">
              {(evolve.length ? evolve : missing).slice(0, 5).map((mon) => (
                <MonRow
                  key={mon.id}
                  mon={mon}
                  note={
                    mon.from && evolve.length
                      ? `From ${game.mon.get(mon.from)?.name}`
                      : `No. ${mon.number}`
                  }
                />
              ))}
            </div>
          </section>
        )}
        <PartBoundary resetKey={selected}>
          <React.Suspense fallback={<Loading />}>
            <Team game={game} />
          </React.Suspense>
        </PartBoundary>
      </div>
      <Recent pages={recent} />
    </>
  );
}

export default function JourneyPage() {
  useDocumentTitle();
  const { game } = useSelection();
  return (
    <Page wide>
      {game ? <Journey key={baseGame(game)} selected={game} /> : <Start />}
    </Page>
  );
}
