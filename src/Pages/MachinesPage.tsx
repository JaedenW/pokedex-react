import React from 'react';
import { Link } from 'react-router';
import { useQueries } from '@tanstack/react-query';
import {
  apiQuery,
  pathFromUrl,
  useApi,
  useVersionGroups,
} from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import MoveRowList from '../Components/MoveRowList';
import PageHeader from '../Components/PageHeader';
import SectionTabs, { MOVE_TABS } from '../Components/SectionTabs';
import {
  EmptyState,
  Loading,
  Page,
  Panel,
  ResultCount,
  SearchInput,
  SelectBox,
  buttonClass,
} from '../Components/ui';
import { DEFAULT_GAME, baseGame } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { matches } from '../Utils/search';
import { compareVersionGroups, plural, versionGroupLabel } from '../Utils/text';
import type { Item, ItemCategory, Machine } from '../types/pokeapi';

const KIND_ORDER: Record<string, number> = { tm: 0, tr: 1, hm: 2 };

/** "tm24" -> [0, 24], so TMs sort by number and come before HMs. */
function machineOrder(item: string) {
  const [, kind = '', number = '0'] = /^([a-z]+)(\d+)$/.exec(item) ?? [];
  return [KIND_ORDER[kind] ?? 3, Number(number)] as const;
}

// enough lookups at once to keep the connection busy
const LOOKAHEAD = 48;

const byMachineOrder = (a: string, b: string) => {
  const [kindA, numberA] = machineOrder(a);
  const [kindB, numberB] = machineOrder(b);
  return kindA - kindB || numberA - numberB;
};

/**
 * PokeAPI can't list a game's machines directly: each machine item says which
 * record applies per game, and that record names the move. That is hundreds of
 * lookups, so they run in list order, some way ahead of the finished start of
 * the list, which `machines` holds and which grows as you read.
 */
function useGameMachines(game: string) {
  // how far down the list lookups may run
  const [reach, setReach] = React.useState(LOOKAHEAD);
  const category = useApi<ItemCategory>('item-category/all-machines');
  const names = React.useMemo(
    () => category.items.map((item) => item.name).sort(byMachineOrder),
    [category]
  );
  const items = useQueries({
    queries: names.map((name, index) => ({
      ...apiQuery<Item>(`item/${name}`),
      enabled: index < reach,
    })),
  });
  // DLC adds to its base game's machines
  const references = items.map((result) =>
    [game, baseGame(game)]
      .map((name) =>
        result.data?.machines.find((m) => m.version_group.name === name)
      )
      .find(Boolean)
  );
  const wanted = references.flatMap((reference) =>
    reference ? [pathFromUrl(reference.machine.url)] : []
  );
  const records = useQueries({
    queries: wanted.map((path) => apiQuery<Machine>(path)),
  });
  const recordOf = new Map(wanted.map((path, i) => [path, records[i]]));

  // one being tried again keeps its place, rather than hiding all after it
  const waiting = (r?: { isPending: boolean; errorUpdateCount: number }) =>
    Boolean(r?.isPending && !r.errorUpdateCount);

  const machines: Machine[] = [];
  let settled = 0;
  for (const [index, item] of items.entries()) {
    const reference = references[index];
    const record =
      reference && recordOf.get(pathFromUrl(reference.machine.url));
    if (waiting(item) || waiting(record)) break;
    settled++;
    if (record?.data) machines.push(record.data);
  }
  React.useEffect(() => setReach(settled + LOOKAHEAD), [settled]);
  const failed = [...items, ...records].filter(
    (r) => !r.data && r.errorUpdateCount > 0
  );

  return {
    progress: Math.round((settled / items.length) * 100),
    ready: settled === items.length,
    machines,
    failed: failed.length,
    retrying: failed.some((r) => r.isFetching),
    retry: () =>
      failed.filter((r) => r.isError).forEach((r) => void r.refetch()),
  };
}

function MachineList({ game, query }: { game: string; query: string }) {
  const { progress, ready, machines, failed, retrying, retry } =
    useGameMachines(game);

  const rows = machines
    .filter((machine) => matches(query, machine.move.name, machine.item.name))
    .map((machine) => ({ name: machine.move.name, label: machine.item.name }));

  const status = !ready && (
    <p className="mb-4 ds-frame px-4 py-3 t-body text-pk-muted">
      Still looking up this game’s machines: {progress}%
    </p>
  );
  const warning = ready && failed > 0 && (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 ds-frame px-4 py-3"
    >
      <p className="t-body">
        This list is incomplete: {plural(failed, 'lookup')} failed.
      </p>
      <button
        type="button"
        onClick={retry}
        aria-disabled={retrying}
        className={buttonClass('secondary', 'sm')}
      >
        {retrying ? 'Trying…' : 'Try again'}
      </button>
    </div>
  );

  if (!rows.length && !ready) {
    return (
      <>
        {status}
        <Loading className="h-24" />
      </>
    );
  }
  if (!machines.length) {
    if (warning) return warning;
    return (
      <EmptyState title="No machines are recorded for this game">
        <Link to="/games" className="underline underline-offset-2">
          Try another game
        </Link>
      </EmptyState>
    );
  }

  return (
    <>
      {status}
      {warning}
      {ready && (
        <ResultCount className="mb-3">
          {plural(rows.length, 'machine')}
        </ResultCount>
      )}
      <MoveRowList
        items={rows}
        game={game}
        resetKey={`${game}|${query}`}
        emptyTitle="No machines match"
      />
    </>
  );
}

export default function MachinesPage() {
  useDocumentTitle('TMs & HMs');
  const selection = useSelection();
  const groups = useVersionGroups();
  const {
    params,
    query,
    deferredQuery: deferred,
    setQuery,
    setParam,
  } = useUrlFilters();
  // a link's game wins until it has become the selected one
  const linked = groups.results.find(
    (g) => g.name === params.get('game')
  )?.name;
  const game = linked ?? selection.game ?? DEFAULT_GAME;
  const shownGame = linked ?? selection.shownGame ?? DEFAULT_GAME;
  const followLink = React.useEffectEvent(async () => {
    if (linked) await selection.chooseGame(linked);
    if (params.has('game')) setParam('game', null);
  });
  React.useEffect(() => void followLink(), []);
  const games = React.useMemo(
    () => groups.results.map((g) => g.name).sort(compareVersionGroups),
    [groups]
  );

  return (
    <Page>
      <PageHeader
        title="TMs & HMs"
        subtitle={`The machines in ${versionGroupLabel(game)}`}
      />
      <SectionTabs tabs={MOVE_TABS} />
      <Panel className="mb-5">
        <div className="flex flex-wrap gap-3">
          <SearchInput
            label="Filter machines"
            placeholder="Filter by move or TM number…"
            value={query}
            onChange={setQuery}
            className="min-w-52 flex-1"
          />
          <SelectBox
            label="Game"
            value={shownGame}
            onChange={(value) => void selection.chooseGame(value)}
            className="w-64"
          >
            {games.map((name) => (
              <option key={name} value={name}>
                {versionGroupLabel(name)}
              </option>
            ))}
          </SelectBox>
        </div>
      </Panel>
      <MachineList key={game} game={game} query={deferred} />
    </Page>
  );
}
