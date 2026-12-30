import { useNavigate, useSearchParams } from 'react-router';
import type { GameIndex } from '../data/decode';
import { useGameIndex } from '../data/load';
import { backTo, trailOf } from '../data/trail';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { generationNumber } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import {
  VERSION_GROUP_LABELS,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import { TYPES } from '../Utils/typeChart';
import { GAME_DESIGNS } from '../theme/games';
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
      `${game.roster.length} in its Pokédex${game.mons.length > game.roster.length ? `, and ${game.mons.length} in all` : ''}`,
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
      gen < 4
        ? `${game.moves.length}, physical or special by type`
        : `${game.moves.length}, each physical, special or status`,
    ],
    [
      'Places',
      game.places.length
        ? `${game.places.length} with wild Pokémon recorded`
        : 'Nobody has recorded where anything lives',
    ],
  ];
}

export default function GamesPage() {
  const { game: selected, shownGame, chooseGame } = useSelection();
  const game = useGameIndex(selected);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useDocumentTitle('Choose a game');

  async function choose(name: string | null) {
    await chooseGame(name);
    const led = trailOf(params);
    // back to what was being read, now as it was in that game
    void navigate(led.length ? backTo(led, led.length - 1) : '/', {
      replace: true,
    });
  }

  return (
    <Page wide>
      <Heading
        as="h1"
        title="Which game are you playing?"
        note="Every page then reads as it was in that game: types, moves, places and pictures. Changing it keeps you where you are."
      />
      <div className="mt-7 grid gap-6">
        {NUMERALS.map((numeral, index) => (
          <section
            key={numeral}
            aria-label={`Generation ${numeral}`}
            className="grid items-center gap-3 md:grid-cols-[12rem_1fr]"
          >
            <h2 className="flex items-center gap-1">
              <Link
                to={`/generation/generation-${numeral.toLowerCase()}`}
                aria-label={`About Generation ${numeral}`}
                className="flex items-center rounded-row pr-2 hover:bg-sunken"
              >
                <span className="w-12 pl-1 t-h3">{numeral}</span>
                {[0, 3, 6].map((step) => (
                  <PokemonSprite
                    key={step}
                    id={STARTERS[index] + step}
                    className="-ml-1 size-12"
                  />
                ))}
              </Link>
            </h2>
            <ul className="flex flex-wrap gap-2">
              {GAMES.filter((name) => generationOf(name) === index + 1).map(
                (name) => {
                  const { backdrop, bar, accent } =
                    GAME_DESIGNS[name as keyof typeof GAME_DESIGNS].tokens;
                  return (
                    <li key={name} className="max-w-full">
                      <button
                        type="button"
                        aria-pressed={shownGame === name}
                        onClick={() => void choose(name)}
                        className={buttonClass(
                          shownGame === name ? 'primary' : 'secondary',
                          'md',
                          'px-4'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="size-4 shrink-0 rounded-full ring-1 ring-ink/40"
                          style={{
                            background: `conic-gradient(${backdrop} 0 33%, ${accent} 33% 66%, ${bar} 66%)`,
                          }}
                        />
                        <span className="truncate">
                          {VERSION_GROUP_LABELS[name]}
                        </span>
                      </button>
                    </li>
                  );
                }
              )}
            </ul>
          </section>
        ))}
        <div className="md:pl-[12.75rem]">
          <button
            type="button"
            aria-pressed={shownGame === null}
            onClick={() => void choose(null)}
            className={buttonClass(
              shownGame === null ? 'primary' : 'secondary',
              'md'
            )}
          >
            Every game together
          </button>
        </div>
      </div>
      {selected && (
        <section className="mt-12">
          <Heading
            title={`Reading as ${versionGroupLabel(selected)}`}
            action={
              <Link
                to={`/game/${selected}`}
                className={buttonClass('secondary', 'md')}
              >
                More about it
              </Link>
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
      )}
    </Page>
  );
}
