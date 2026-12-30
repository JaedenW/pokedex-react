import React from 'react';
import { useSearchParams } from 'react-router';
import {
  idFromUrl,
  moveIndexPath,
  pokemonIndexPath,
  speciesIndexPath,
  useApi,
  useVersionGroup,
  useVersionGroups,
} from '../api/pokeapi';
import { useGameRoster } from '../Hooks/useGame';
import { useSelection } from '../Utils/selection';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { focusIsLost } from '../Hooks/useDialog';
import { announce } from '../Utils/announce';
import ErrorBoundary, { PartBoundary } from '../Components/ErrorBoundary';
import PageHeader from '../Components/PageHeader';
import { CheckIcon, LinkIcon, PlusIcon } from '../Components/Icons';
import MemberCard from '../Components/team/MemberCard';
import TeamAnalysis from '../Components/team/TeamAnalysis';
import { PokemonPicker } from '../Components/team/TeamPickers';
import {
  EmptyState,
  Loading,
  Page,
  Panel,
  SelectBox,
  buttonClass,
} from '../Components/ui';
import { DEFAULT_GAME, generationNumber } from '../Utils/games';
import {
  MAX_TEAM,
  knownTeam,
  parseTeam,
  serializeTeam,
  typesInGeneration,
  type TeamMember,
} from '../Utils/teamPlan';
import {
  compareVersionGroups,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { NamedAPIResourceList } from '../types/pokeapi';

const TEAM_LIST = 'team-list';
const COPY_FAILED =
  'The browser didn’t allow copying. The link is in the address bar.';

export default function TeamPage() {
  useDocumentTitle('Team planner');
  const [params, setParams] = useSearchParams();
  const [isPending, startTransition] = React.useTransition();
  const [picking, setPicking] = React.useState(false);

  const [copied, setCopied] = React.useState<'done' | 'failed' | null>(null);
  const copyTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(copyTimer.current), []);

  const selection = useSelection();
  const groups = useVersionGroups();
  const gameParam = params.get('game');
  const urlGame = groups.results.find(
    (g) => g.name === gameParam || String(idFromUrl(g.url)) === gameParam
  )?.name;
  // the link's game wins, then the selected one
  const game = urlGame ?? selection.game ?? DEFAULT_GAME;

  // a shared link's game becomes the selected game
  const { chooseGame } = selection;
  React.useEffect(() => {
    if (urlGame) void chooseGame(urlGame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const teamParam = params.get('team');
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
  const { team, unknown } = React.useMemo(
    () => readTeam(teamParam),
    [readTeam, teamParam]
  );
  // what Clear removed, until the team is started again
  const [cleared, setCleared] = React.useState<TeamMember[]>([]);

  const versionGroup = useVersionGroup(game);
  const generation = generationNumber(versionGroup.generation.name);
  const roster = useGameRoster(versionGroup.pokedexes.map((p) => p.name));
  const games = React.useMemo(
    () => groups.results.map((g) => g.name).sort(compareVersionGroups),
    [groups]
  );

  // moving or removing a member can take the button that did it away
  const focusAfter = React.useRef<string[]>(undefined);
  React.useEffect(() => {
    const ids = focusAfter.current;
    if (!ids) return;
    focusAfter.current = undefined;
    if (!focusIsLost()) return;
    ids
      .map((id) => document.getElementById(id))
      .find(Boolean)
      ?.focus();
  }, [team]);

  // Edits read the team from the live address: React Router hands the updater
  // the params of the last render, which lags behind quick successive edits
  function update(change: (current: TeamMember[]) => TeamMember[]) {
    startTransition(() => {
      setParams(
        () => {
          const updated = new URLSearchParams(window.location.search);
          updated.set('game', game);
          const value = serializeTeam(
            change(readTeam(updated.get('team')).team)
          );
          if (value) updated.set('team', value);
          else updated.delete('team');
          return updated;
        },
        { replace: true }
      );
    });
  }

  async function copyLink() {
    // whoever opens it may have another game selected
    const link = new URL(window.location.href);
    link.searchParams.set('game', game);
    clearTimeout(copyTimer.current);
    let done = true;
    try {
      await navigator.clipboard.writeText(link.href);
    } catch {
      done = false; // clipboard access can be blocked
      if (link.href !== window.location.href) {
        setParams(link.searchParams, { replace: true });
      }
    }
    setCopied(done ? 'done' : 'failed');
    announce(done ? 'Link copied' : COPY_FAILED);
    copyTimer.current = setTimeout(() => setCopied(null), done ? 2000 : 8000);
  }

  function shift(name: string, direction: -1 | 1) {
    focusAfter.current = [
      `${direction < 0 ? 'earlier' : 'later'}-${name}`,
      TEAM_LIST,
    ];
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
    const index = team.findIndex((m) => m.name === name);
    const next = team[index + 1] ?? team[index - 1];
    focusAfter.current = [next ? `remove-${next.name}` : '', 'add-pokemon'];
    update((current) => current.filter((m) => m.name !== name));
  }

  return (
    <Page wide>
      <PageHeader
        back="/guide"
        title="Team planner"
        subtitle="Theorycraft a team for one game. The team lives in the link, so you can share or bookmark it."
      />

      <Panel className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-60 flex-1">
            <p className="mb-1.5 t-label text-pk-muted">Game</p>
            <SelectBox
              label="Game"
              value={(selection.pending && selection.shownGame) || game}
              onChange={(value) => void chooseGame(value)}
            >
              {games.map((name) => (
                <option key={name} value={name}>
                  {versionGroupLabel(name)}
                </option>
              ))}
            </SelectBox>
          </div>
          <p className="flex-[2_1_16rem] t-small text-pk-muted">
            Uses the rules of{' '}
            <strong className="text-pk-ink">Generation {generation}</strong>:{' '}
            {typesInGeneration(generation).length} types,{' '}
            {roster
              ? `${roster.size} Pokémon in its regional Pokédex`
              : 'any Pokémon'}
            , and the moves each can learn in this game.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyLink}
              className={buttonClass('secondary', 'md')}
            >
              {copied === 'done' ? (
                <CheckIcon className="size-5 text-green-600" />
              ) : (
                <LinkIcon className="size-5" />
              )}
              {copied === 'done' ? 'Copied' : 'Copy link'}
            </button>
            <button
              type="button"
              disabled={!team.length && !cleared.length}
              onClick={() => {
                // the same button brings the team back
                const { team: current } = readTeam(
                  new URLSearchParams(window.location.search).get('team')
                );
                setCleared(current);
                update(() => (current.length ? [] : cleared));
              }}
              className={buttonClass('secondary', 'md')}
            >
              {!team.length && cleared.length ? 'Undo clear' : 'Clear'}
            </button>
          </div>
        </div>
        {copied === 'failed' && (
          <p className="mt-3 t-small text-pk-red">{COPY_FAILED}</p>
        )}
        {gameParam !== null && !urlGame && (
          <p role="status" className="mt-3 t-small text-pk-muted">
            The link names a game that doesn’t exist, so this uses{' '}
            {versionGroupLabel(game)}.
          </p>
        )}
      </Panel>

      <div
        className={
          isPending ? 'opacity-60 transition-opacity' : 'transition-opacity'
        }
      >
        <Panel
          className="mb-4"
          title={`Your team (${team.length}/${MAX_TEAM})`}
          actions={
            team.length < MAX_TEAM && (
              <button
                type="button"
                id="add-pokemon"
                onClick={() => setPicking(true)}
                className={buttonClass('primary', 'md')}
              >
                <PlusIcon className="size-5" />
                Add Pokémon
              </button>
            )
          }
        >
          {unknown.length > 0 && (
            <p role="status" className="mb-3 t-body text-pk-muted">
              Left out, as no Pokémon or move has that name:{' '}
              {unknown.map((name) => getDisplayName(name)).join(', ')}.
            </p>
          )}
          {team.length ? (
            <ul
              id={TEAM_LIST}
              aria-label="Your team"
              tabIndex={-1}
              className="grid grid-cols-1 gap-3 outline-none md:grid-cols-2 xl:grid-cols-3"
            >
              {team.map((member, index) => (
                <ErrorBoundary
                  key={member.name}
                  resetKey={game}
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
                      <li className="h-72 animate-pulse rounded-xl bg-pk-line/50" />
                    }
                  >
                    <MemberCard
                      member={member}
                      index={index}
                      count={team.length}
                      game={game}
                      generation={generation}
                      roster={roster}
                      onMoves={(change) =>
                        update((current) =>
                          current.map((m) =>
                            m.name === member.name
                              ? { ...m, moves: change(m.moves) }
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
          ) : (
            <EmptyState title="Start with your first Pokémon">
              Add up to six, then give each up to four moves. You'll see how the
              team holds up defensively and what it can hit.
            </EmptyState>
          )}
        </Panel>

        {team.length > 0 && (
          <PartBoundary resetKey={`${teamParam}|${game}`}>
            <React.Suspense fallback={<Loading />}>
              <TeamAnalysis team={team} game={game} generation={generation} />
            </React.Suspense>
          </PartBoundary>
        )}
      </div>

      <PokemonPicker
        open={picking}
        onClose={() => setPicking(false)}
        game={game}
        roster={roster}
        generation={generation}
        taken={team.map((m) => m.name)}
        onPick={(name) => {
          setCleared([]); // a new team has been started
          focusAfter.current = ['add-pokemon', TEAM_LIST];
          update((current) =>
            current.some((m) => m.name === name) || current.length >= MAX_TEAM
              ? current
              : [...current, { name, moves: [] }]
          );
          setPicking(false);
        }}
      />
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
    <li role="alert" className="ds-frame p-4">
      <p className="t-h3">{getDisplayName(name)}</p>
      <p className="mt-1 t-body text-pk-muted">This Pokémon didn’t load.</p>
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
