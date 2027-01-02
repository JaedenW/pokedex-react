import React from 'react';
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router';
import {
  idFromUrl,
  moveIndexPath,
  pokemonIndexPath,
  speciesIndexPath,
  useApi,
} from '../api/pokeapi';
import { coverFor, effectLabel, typeGaps } from '../data/battle';
import type { GameIndex, Mon } from '../data/decode';
import { currentTeam, saveTeam, useTeams } from '../data/teams';
import { useGameIndex } from '../data/load';
import { matesIn, pageOf, useTeammates, type Teammate } from '../data/team';
import { useSelection } from '../Utils/selection';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useFocusAfter } from '../Hooks/useFocusAfter';
import { announce } from '../Utils/announce';
import ErrorBoundary, { PartBoundary } from '../Components/ErrorBoundary';
import {
  CheckIcon,
  ChevronDownIcon,
  LinkIcon,
  PlusIcon,
  SwordsIcon,
} from '../Components/Icons';
import { Art, Heading, MonRow, TypeDot, typeStyle } from '../Components/kit';
import Link from '../Components/Link';
import PokemonSprite from '../Components/PokemonSprite';
import MemberCard from '../Components/team/MemberCard';
import TeamAnalysis from '../Components/team/TeamAnalysis';
import { PokemonPicker } from '../Components/team/TeamPickers';
import { EmptyState, Loading, Page, buttonClass } from '../Components/ui';
import { DEFAULT_GAME } from '../Utils/games';
import {
  MAX_TEAM,
  knownTeam,
  parseTeam,
  serializeTeam,
  type TeamMember,
} from '../Utils/teamPlan';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import { GAME_DESIGNS } from '../theme/games';
import Screen from '../console/Screen';
import { Effect } from './ComparePage';
import type { NamedAPIResourceList } from '../types/pokeapi';

const TEAM_LIST = 'team-list';
const COPY_FAILED = 'The browser didn’t allow copying the link.';

const count = (n: number) =>
  ['none', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);

/** What to say of a team in one line, and the type that troubles it most. */
function verdict(game: GameIndex, mons: Mon[]) {
  const [worst] = typeGaps(game, mons);
  const type = getDisplayName(worst.type);
  if (mons.length < 3) {
    return { title: 'A team in the making', worst: null, note: undefined };
  }
  if (worst.weak.length - worst.safe.length < 2) {
    return {
      title: 'No gaps to worry about',
      worst: null,
      note: 'Whatever hits some of them hard, others shrug off.',
    };
  }
  return {
    title: `${worst.weak.length > 3 ? 'In trouble against' : 'Solid, but weak to'} ${type}`,
    worst,
    note: `${worst.weak.length} of your ${count(mons.length)} take double or worse from ${type} moves${
      worst.safe.length
        ? `, and ${count(worst.safe.length)} shrug${worst.safe.length === 1 ? 's' : ''} them off`
        : ', and nobody shrugs them off'
    }.`,
  };
}

function Tiles({
  mates,
  full,
  onAdd,
}: {
  mates: Teammate[];
  full: boolean;
  onAdd: () => void;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {mates.map(({ member, mon }) => (
        <li key={mon.form}>
          <Link
            to={pageOf({ member, mon })}
            style={typeStyle(mon.types[0])}
            className="type-tile flex h-full min-h-52 flex-col rounded-frame p-4 transition hover:brightness-105 max-[25rem]:px-3"
          >
            <span className="t-h3 break-words max-[22.5rem]:t-body max-[22.5rem]:font-bold">
              {mon.name}
            </span>
            <span className="mt-1 flex gap-1.5">
              {mon.types.map((type) => (
                <TypeDot key={type} type={type} className="size-4" />
              ))}
            </span>
            <Art
              mon={mon}
              lazy={false}
              className="mt-auto -mr-3 size-32 self-end"
            />
          </Link>
        </li>
      ))}
      {!full && (
        <li>
          <button
            type="button"
            id="add-pokemon"
            onClick={onAdd}
            className="flex h-full min-h-52 w-full flex-col items-center justify-center gap-2 rounded-frame border-2 border-dashed border-line t-body font-bold transition hover:border-link hover:text-link"
          >
            <PlusIcon className="size-7" />
            Add a Pokémon
          </button>
        </li>
      )}
    </ul>
  );
}

const HitTable = ({ game, mons }: { game: GameIndex; mons: Mon[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-center">
      <thead>
        <tr>
          <th scope="col" className="p-1.5 text-left t-small text-muted">
            Attack
          </th>
          {mons.map((mon) => (
            <th key={mon.form} scope="col" className="p-1">
              <PokemonSprite id={mon.form} className="mx-auto size-12" />
              <span className="sr-only">{mon.name}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {game.types
          .filter((type) => mons.some((mon) => game.taken(type, mon) > 1))
          .map((type) => (
            <tr key={type} className="border-t border-line">
              <th scope="row" className="p-1.5 text-left t-small">
                {getDisplayName(type)}
              </th>
              {mons.map((mon) => (
                <td key={mon.form} className="p-1.5 t-small">
                  <Effect value={game.taken(type, mon)} />
                </td>
              ))}
            </tr>
          ))}
      </tbody>
    </table>
  </div>
);

function TeamView({
  game: selected,
  members,
  update,
  unknown = [],
  shared,
  replaces = false,
}: {
  game: string;
  members: TeamMember[];
  update: (change: (current: TeamMember[]) => TeamMember[]) => void;
  /** Names in a link that mean nothing */
  unknown?: string[];
  /** Keeps a team that came from a link */
  shared?: () => void;
  /** Keeping it would take the place of another */
  replaces?: boolean;
}) {
  const game = useGameIndex(selected);
  const label = versionGroupLabel(selected);
  const [picking, setPicking] = React.useState(false);
  const [closer, setCloser] = React.useState(false);
  // the team before the last one was taken off, or all of them
  const [before, setBefore] = React.useState<TeamMember[]>([]);
  const [copied, setCopied] = React.useState<'done' | 'failed' | null>(null);
  const copyTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(copyTimer.current), []);

  const here = matesIn(game, useTeammates(game, members));
  const mons = here.map(({ mon }) => mon);
  const roster = React.useMemo(
    () =>
      game.dexes.length ? new Set(game.roster.map((mon) => mon.slug)) : null,
    [game]
  );
  const inGame = React.useMemo(
    () => new Set(game.mons.map((mon) => mon.slug)),
    [game]
  );
  const { title, note, worst } = verdict(game, mons);
  const fixes = worst ? coverFor(game, mons, worst.type).slice(0, 4) : [];
  useDocumentTitle('Your team');

  // moving or removing a member can take the button that did it away
  const focusAfter = useFocusAfter(members);

  async function copyLink() {
    const link = new URL('/team', window.location.href);
    // whoever opens it may have another game selected
    link.searchParams.set('game', selected);
    link.searchParams.set('team', serializeTeam(members));
    clearTimeout(copyTimer.current);
    let done = true;
    try {
      await navigator.clipboard.writeText(link.href);
    } catch {
      done = false; // clipboard access can be blocked
    }
    setCopied(done ? 'done' : 'failed');
    announce(done ? 'Link copied' : COPY_FAILED);
    copyTimer.current = setTimeout(() => setCopied(null), done ? 2000 : 8000);
  }

  function shift(name: string, direction: -1 | 1) {
    focusAfter(`${direction < 0 ? 'earlier' : 'later'}-${name}`, TEAM_LIST);
    update((current) => {
      const index = current.findIndex((m) => m.name === name);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function remove(name: string) {
    const index = members.findIndex((m) => m.name === name);
    const next = members[index + 1] ?? members[index - 1];
    focusAfter(next ? `remove-${next.name}` : '', 'add-pokemon');
    setBefore(members);
    announce(`${getDisplayName(name)} is off your team`);
    update((current) => current.filter((m) => m.name !== name));
  }

  const add = (name: string) => {
    setBefore([]); // the team has moved on
    focusAfter('add-pokemon', TEAM_LIST);
    update((current) =>
      current.some((m) => m.name === name) || current.length >= MAX_TEAM
        ? current
        : [...current, { name, moves: [] }]
    );
  };

  return (
    <>
      {shared && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 frame px-5 py-3">
          <p className="min-w-0 flex-[1_1_14rem] t-body">
            This team came from a link, for {label}.
            {replaces && ' Keeping it replaces the team you have there now.'}
          </p>
          <button
            type="button"
            onClick={shared}
            className={buttonClass('primary', 'md')}
          >
            {replaces ? 'Replace my team' : 'Keep it as my team'}
          </button>
        </div>
      )}
      {unknown.length > 0 && (
        <p role="status" className="mb-4 t-body text-muted">
          Left out, as no Pokémon or move has that name:{' '}
          {unknown.map((name) => getDisplayName(name)).join(', ')}.
        </p>
      )}
      <Screen name="team" mons={mons} />
      <Heading
        as="h1"
        title={
          mons.length
            ? title
            : members.length
              ? `Nobody here is in ${label}`
              : 'Who is on your team?'
        }
        note={
          mons.length
            ? note
            : `Add up to six for ${label}, and see what they can take and what they can beat.`
        }
        action={
          <div className="flex flex-wrap gap-2">
            {members.length > 0 && (
              <button
                type="button"
                onClick={copyLink}
                className={buttonClass('secondary', 'md')}
              >
                {copied === 'done' ? (
                  <CheckIcon className="size-5 text-good" />
                ) : (
                  <LinkIcon className="size-5" />
                )}
                {copied === 'done' ? 'Copied' : 'Copy link'}
              </button>
            )}
            {before.length > 0 && (
              <button
                type="button"
                id="undo"
                onClick={() => {
                  focusAfter('clear');
                  setBefore([]);
                  update(() => before);
                }}
                className={buttonClass('secondary', 'md')}
              >
                {members.length ? 'Undo remove' : 'Undo clear'}
              </button>
            )}
            {members.length > 0 && (
              <button
                type="button"
                id="clear"
                onClick={() => {
                  focusAfter('undo');
                  setBefore(members);
                  update(() => []);
                }}
                className={buttonClass('secondary', 'md')}
              >
                Clear
              </button>
            )}
          </div>
        }
      />
      {copied === 'failed' && (
        <p className="mb-4 t-small text-danger">{COPY_FAILED}</p>
      )}

      <div className="mt-6">
        <Tiles
          mates={here}
          full={members.length >= MAX_TEAM}
          onAdd={() => setPicking(true)}
        />
      </div>

      {mons.length > 0 && (
        <>
          {/* battles use the team that is kept */}
          {!shared && (
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/battle" className={buttonClass('primary', 'md')}>
                <SwordsIcon className="size-5" />
                Try this team in a battle
              </Link>
            </div>
          )}

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            {worst && (
              <section>
                <Heading
                  title={`Who could cover ${getDisplayName(worst.type)}`}
                  note={`In ${label}, and strong enough to keep up`}
                />
                <ul className="grid grid-cols-1 gap-3">
                  {fixes.map((mon) => (
                    <li key={mon.id} className="flex items-center gap-2">
                      <MonRow
                        mon={mon}
                        note={`Takes ${effectLabel(game.taken(worst.type, mon))} from ${getDisplayName(worst.type)}`}
                        className="min-w-0 flex-1"
                      />
                      {members.length < MAX_TEAM && (
                        <button
                          type="button"
                          aria-label={`Add ${mon.name} to your team`}
                          onClick={() => {
                            add(mon.slug);
                            announce(`${mon.name} is on your team`);
                          }}
                          className={buttonClass(
                            'secondary',
                            'md',
                            'w-12 px-0!'
                          )}
                        >
                          <PlusIcon className="size-5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {!fixes.length && (
                  <p className="t-body text-muted">
                    Nobody in its Pokédex does it without making things worse.
                  </p>
                )}
              </section>
            )}
            <section className="min-w-0">
              <Heading title="How each type hits you" />
              <HitTable game={game} mons={mons} />
            </section>
          </div>
        </>
      )}

      {/* whoever the game lacks is here too, to be taken off */}
      {members.length > 0 && (
        <section className="mt-10">
          <Heading
            title="Moves and order"
            note="Give each up to four moves, and battles use those."
          />
          <ul
            id={TEAM_LIST}
            aria-label="Your team"
            tabIndex={-1}
            className="grid grid-cols-1 gap-3 outline-none md:grid-cols-2 xl:grid-cols-3"
          >
            {members.map((member, index) => (
              <ErrorBoundary
                key={member.name}
                resetKey={selected}
                fallback={(_, retry) => (
                  <FailedMember
                    name={member.name}
                    onRetry={retry}
                    onRemove={() => remove(member.name)}
                  />
                )}
              >
                <React.Suspense
                  fallback={
                    <li className="h-72 animate-pulse rounded-row bg-line/50" />
                  }
                >
                  <MemberCard
                    member={member}
                    index={index}
                    count={members.length}
                    game={selected}
                    generation={game.generation}
                    roster={roster}
                    onMoves={(next) =>
                      update((current) =>
                        current.map((m) =>
                          m.name === member.name
                            ? { ...m, moves: next(m.moves) }
                            : m
                        )
                      )
                    }
                    onRemove={() => remove(member.name)}
                    onShift={(direction) => shift(member.name, direction)}
                  />
                </React.Suspense>
              </ErrorBoundary>
            ))}
          </ul>
        </section>
      )}

      {mons.length > 0 && (
        <>
          <section className="mt-10">
            <h2>
              <button
                type="button"
                aria-expanded={closer}
                onClick={() => setCloser((open) => !open)}
                className="flex min-h-14 w-full items-center justify-between gap-3 row row-hover px-5 py-2 text-left t-h3 transition"
              >
                A closer look: every type, what your moves hit, and stats
                <ChevronDownIcon
                  className={`size-5 shrink-0 transition-transform ${closer ? 'rotate-180' : ''}`}
                />
              </button>
            </h2>
            {closer && (
              <div className="mt-4">
                <PartBoundary
                  resetKey={`${serializeTeam(members)}|${selected}`}
                >
                  <React.Suspense fallback={<Loading />}>
                    <TeamAnalysis
                      team={here.map(({ member }) => member)}
                      game={selected}
                      generation={game.generation}
                    />
                  </React.Suspense>
                </PartBoundary>
              </div>
            )}
          </section>
        </>
      )}

      <PokemonPicker
        open={picking}
        onClose={() => setPicking(false)}
        roster={roster}
        inGame={inGame}
        gameForms={game.forms}
        taken={members.map((m) => m.name)}
        // one the game has in a form of its own goes by either name
        isTaken={(id) => {
          const form = game.mon.get(id)?.form ?? id;
          return mons.some((mon) => mon.form === form);
        }}
        numberOf={(id) => game.mon.get(id)?.number ?? 0}
        onPick={(name) => {
          add(name);
          setPicking(false);
        }}
      />
    </>
  );
}

function MyTeam({ game }: { game: string }) {
  const kept = useTeams()[game] ?? '';
  const members = React.useMemo(() => parseTeam(kept), [kept]);
  return (
    <TeamView
      game={game}
      members={members}
      update={(edit) =>
        // read afresh, as quick edits outrun the page
        saveTeam(game, serializeTeam(edit(parseTeam(currentTeam(game)))))
      }
    />
  );
}

/** A team in the address, as links to one have always been. */
function SharedTeam({ game }: { game: string }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [, startTransition] = React.useTransition();
  const { chooseGame } = useSelection();
  const speciesIndex = useApi<NamedAPIResourceList>(speciesIndexPath);
  const formIndex = useApi<NamedAPIResourceList>(pokemonIndexPath);
  const moveIndex = useApi<NamedAPIResourceList>(moveIndexPath);
  // a mistyped name in a link must not take the rest of the team with it
  const readTeam = React.useMemo(() => {
    const names = (list: NamedAPIResourceList) =>
      list.results.flatMap((x): [string, string][] => [
        [x.name, x.name],
        [String(idFromUrl(x.url)), x.name],
      ]);
    const species = new Map(names(speciesIndex));
    const pokemon = new Map([
      // a default form, such as deoxys-normal, is the species itself
      ...formIndex.results.flatMap((p): [string, string][] => {
        const id = idFromUrl(p.url);
        const name = species.get(String(id)) ?? p.name;
        return [
          [p.name, name],
          [String(id), name],
        ];
      }),
      ...species,
    ]);
    const moves = new Map(names(moveIndex));
    return (value: string | null) =>
      knownTeam(parseTeam(value), pokemon, moves);
  }, [speciesIndex, formIndex, moveIndex]);
  const teamParam = params.get('team');
  const kept = useTeams()[game];
  const { team, unknown } = React.useMemo(
    () => readTeam(teamParam),
    [readTeam, teamParam]
  );

  return (
    <TeamView
      game={game}
      members={team}
      unknown={unknown}
      // Edits read the team from the live address: React Router hands the
      // updater the params of the last render, which lags behind quick edits
      update={(edit) =>
        startTransition(() => {
          setParams(
            () => {
              const updated = new URLSearchParams(window.location.search);
              updated.set('game', game);
              updated.set(
                'team',
                serializeTeam(edit(readTeam(updated.get('team')).team))
              );
              return updated;
            },
            { replace: true }
          );
        })
      }
      replaces={Boolean(kept) && kept !== serializeTeam(team)}
      shared={async () => {
        // it is kept under its game, so that has to be the one in use
        if (!(await chooseGame(game))) return;
        saveTeam(game, serializeTeam(team));
        announce('Kept as your team');
        void navigate('/team');
      }}
    />
  );
}

/** The link that the site was opened with, once its game has been chosen. */
let followed: string | undefined;

export default function TeamPage() {
  const [params, setParams] = useSearchParams();
  const { game: selected, chooseGame } = useSelection();
  const gameParam = params.get('game');
  const linked =
    gameParam && Object.hasOwn(GAME_DESIGNS, gameParam) ? gameParam : undefined;
  const hasTeam = params.has('team');

  // a shared link's game becomes the selected game; coming back to one later
  // must not undo what has been chosen since
  const { key, search } = useLocation();
  const back = useNavigationType() === 'POP';
  const [returning] = React.useState(
    // the first page opened has no key of its own
    () => back && (key !== 'default' || followed === search)
  );
  React.useEffect(() => {
    if (!linked || returning) return;
    followed = search;
    void chooseGame(linked);
    // once is enough: left there, it would undo a game chosen later
    if (gameParam && !hasTeam) {
      setParams(
        (now) => {
          const rest = new URLSearchParams(now);
          rest.delete('game');
          return rest;
        },
        { replace: true }
      );
    }
  }, []);

  if (hasTeam) {
    return (
      <Page>
        <SharedTeam
          game={
            (returning ? (selected ?? linked) : (linked ?? selected)) ??
            DEFAULT_GAME
          }
        />
      </Page>
    );
  }
  return (
    <Page>
      {selected ? (
        <MyTeam key={selected} game={selected} />
      ) : (
        <EmptyState title="Choose a game first">
          A team is kept for each game, with the moves it has there.
          <span className="mt-4 block">
            <Link to="/games" className={buttonClass('primary', 'md')}>
              Choose a game
            </Link>
          </span>
        </EmptyState>
      )}
    </Page>
  );
}

function FailedMember({
  name,
  onRetry,
  onRemove,
}: {
  name: string;
  onRetry: () => void;
  onRemove: () => void;
}) {
  return (
    <li role="alert" className="frame p-4">
      <p className="t-h3">{getDisplayName(name)}</p>
      <p className="mt-1 t-body text-muted">This Pokémon didn’t load.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className={buttonClass('primary', 'sm')}
        >
          Try again
        </button>
        <button
          type="button"
          onClick={onRemove}
          className={buttonClass('secondary', 'sm')}
        >
          Remove
        </button>
      </div>
    </li>
  );
}
