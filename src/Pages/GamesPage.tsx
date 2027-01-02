import { stepsBackTo } from '../Hooks/useVisited';
import React from 'react';
import { useNavigate, useNavigationType, useSearchParams } from 'react-router';
import type { GameIndex } from '../data/decode';
import { useGameIndex } from '../data/load';
import { withoutGame, backTo, trailOf } from '../data/trail';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { generationNumber } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import {
  VERSION_GROUP_LABELS,
  getDisplayName,
  gameInWords,
  NATIONAL_DEX,
} from '../Utils/text';
import { TYPES } from '../Utils/typeChart';
import { GAME_DESIGNS } from '../theme/games';
import { cn } from '../Utils/cn';
import { CheckIcon } from '../Components/Icons';
import { Heading } from '../Components/kit';
import Link from '../Components/Link';
import PokemonSprite from '../Components/PokemonSprite';
import { Page, buttonClass } from '../Components/ui';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const STARTERS = [1, 152, 252, 387, 495, 650, 722, 810, 906];
const GAMES = Object.keys(VERSION_GROUP_LABELS);
// pictured with the art of a neighbour, though they belong to the next one
const GENERATION: Record<string, number> = { champions: 9, 'legends-za': 9 };
const generationOf = (game: string) =>
  GENERATION[game] ??
  generationNumber(
    GAME_DESIGNS[game as keyof typeof GAME_DESIGNS].sprites.generation
  );

/** What reading as this game changes, in its own numbers. */
function facts(game: GameIndex): [string, string][] {
  const absent = TYPES.filter((type) => !game.types.includes(type));
  const { generation: gen } = game;
  return [
    [
      'Pokémon',
      !game.name
        ? `All ${game.mons.length.toLocaleString('en')}, by their National numbers`
        : !game.dexes.length
          ? `${game.mons.length} in all, with no Pokédex of its own`
          : `${game.roster.length} in its Pokédex${game.mons.length > game.roster.length ? `, and ${game.mons.length} in all` : ''}`,
    ],
    [
      'Types',
      absent.length
        ? `No ${absent
            .map((t) => getDisplayName(t))
            .join(', ')
            .replace(/, ([^,]*)$/, ' or $1')} yet`
        : `All ${game.types.length}, Fairy included`,
    ],
    [
      'Moves',
      !game.name
        ? `${game.moves.length}, as they are in the newest games`
        : gen < 4
          ? `${game.moves.length}, physical or special by type`
          : `${game.moves.length}, each physical, special or status`,
    ],
    [
      'Places',
      !game.name
        ? 'Each game has its own: choose one to see where Pokémon live'
        : game.places.length
          ? `${game.places.length} with wild Pokémon recorded`
          : 'Nobody has recorded where anything lives',
    ],
  ];
}

function Tile({
  name,
  about,
  game,
  chosen,
  onChoose,
  children,
}: {
  name: string;
  about?: string;
  /** Whose colours it shows */
  game?: string;
  chosen: boolean;
  onChoose: () => void;
  children?: React.ReactNode;
}) {
  const colours =
    game && GAME_DESIGNS[game as keyof typeof GAME_DESIGNS].tokens;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      data-chosen={chosen || undefined}
      onClick={onChoose}
      className={cn(
        'flex h-full min-h-14 w-full items-center gap-2.5 key px-4 py-2 text-left t-small font-bold transition',
        chosen ? 'key-primary' : 'key-plain hover:brightness-105'
      )}
    >
      {colours && (
        <span
          aria-hidden="true"
          className="size-4 shrink-0 rounded-full ring-1 ring-ink/40"
          style={{
            background: `conic-gradient(${colours.backdrop} 0 33%, ${colours.accent} 33% 66%, ${colours.bar} 66%)`,
          }}
        />
      )}
      <span className="min-w-0 flex-1 text-balance break-words">
        {name}
        {about && <span className="block font-normal opacity-80">{about}</span>}
      </span>
      {children}
      {chosen && <CheckIcon className="size-5 shrink-0" />}
    </button>
  );
}

export default function GamesPage() {
  const { game: selected, shownGame, chooseGame } = useSelection();
  const game = useGameIndex(selected);
  const navigate = useNavigate();
  const way = useNavigationType();
  const [params] = useSearchParams();
  useDocumentTitle('Choose a game');

  // the game in use is in view from the start; the page is put at its top as it
  // opens, so this comes just after
  React.useEffect(() => {
    if (way === 'POP') return;
    const frame = requestAnimationFrame(() =>
      document
        .querySelector('[data-chosen]')
        ?.scrollIntoView({ block: 'center', behavior: 'instant' })
    );
    return () => cancelAnimationFrame(frame);
  }, [way]);

  async function choose(name: string | null) {
    const chosen = await chooseGame(name);
    // it may have failed, or the reader may have gone on somewhere else
    if (!chosen || !/^\/games\/*$/.test(window.location.pathname)) return;
    const led = trailOf(params);
    // back to what was being read, now as it was in that game
    const last = led.at(-1);
    const steps = last && withoutGame(last) === last ? stepsBackTo(last) : 0;
    if (steps) {
      void navigate(-steps);
      return;
    }
    void navigate(
      led.length ? withoutGame(backTo(led, led.length - 1)) : '/dex',
      {
        replace: true,
      }
    );
  }

  return (
    <Page>
      <Heading
        as="h1"
        title="Which game are you playing?"
        note="Every page then reads as it was in that game: types, moves, places and pictures. Or take the National Dex for all of them at once. Changing it keeps you where you are."
      />
      <Tile
        name={NATIONAL_DEX}
        about="Every Pokémon from every game"
        chosen={shownGame === null}
        onChoose={() => void choose(null)}
      >
        <span aria-hidden="true" className="flex max-md:hidden">
          {STARTERS.map((id) => (
            <PokemonSprite key={id} id={id} className="-ml-1 size-12" />
          ))}
        </span>
      </Tile>
      {/* on a phone the list is long: this goes straight to a generation */}
      <nav
        aria-label="Generations"
        className="sticky -top-px z-10 -mx-2 mt-4 grid grid-cols-9 gap-1 bg-page px-2 py-2 md:hidden"
      >
        {NUMERALS.map((numeral, index) => (
          <button
            key={numeral}
            type="button"
            aria-label={`Generation ${numeral}`}
            onClick={() =>
              document
                .getElementById(`gen-${index + 1}`)
                ?.scrollIntoView({ block: 'start' })
            }
            className={cn(
              'h-11 min-w-0 rounded-[min(var(--key-radius),0.75rem)] t-small font-bold',
              shownGame && generationOf(shownGame) === index + 1
                ? 'bg-strong text-on-strong'
                : 'bg-sunken'
            )}
          >
            {numeral}
          </button>
        ))}
      </nav>
      <div className="mt-4 grid gap-8 md:mt-8 md:gap-6">
        {NUMERALS.map((numeral, index) => (
          <section
            key={numeral}
            id={`gen-${index + 1}`}
            aria-label={`Generation ${numeral}`}
            className="grid scroll-mt-18 items-start gap-x-6 gap-y-2 md:grid-cols-[13rem_1fr]"
          >
            <h2>
              <Link
                to={`/generation/generation-${numeral.toLowerCase()}`}
                aria-label={`About Generation ${numeral}`}
                className="flex min-h-14 items-center justify-between gap-2 rounded-row hover:bg-sunken"
              >
                <span className="t-h3">
                  <span className="md:hidden">Generation </span>
                  {numeral}
                </span>
                <span className="flex">
                  {[0, 3, 6].map((step) => (
                    <PokemonSprite
                      key={step}
                      id={STARTERS[index] + step}
                      className="-ml-1 size-12"
                    />
                  ))}
                </span>
              </Link>
            </h2>
            <ul className="grid gap-2 min-[22rem]:grid-cols-2 lg:grid-cols-3">
              {GAMES.filter((name) => generationOf(name) === index + 1).map(
                (name) => (
                  <li key={name}>
                    <Tile
                      // a line may end with the slash, never start with it
                      name={VERSION_GROUP_LABELS[name].replace(' /', '\u00a0/')}
                      game={name}
                      chosen={shownGame === name}
                      onChoose={() => void choose(name)}
                    />
                  </li>
                )
              )}
            </ul>
          </section>
        ))}
      </div>
      <section className="mt-10">
        <Heading
          title={`Reading as ${gameInWords(selected)}`}
          action={
            selected && (
              <Link
                to={`/game/${selected}`}
                className={buttonClass('secondary', 'md')}
              >
                More about it
              </Link>
            )
          }
        />
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {facts(game).map(([name, text]) => (
            <div key={name} className="row p-5">
              <dt className="t-small text-muted">{name}</dt>
              <dd className="mt-1 t-h3">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  );
}
