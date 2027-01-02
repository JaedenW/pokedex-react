import React from 'react';
import { useFocusAfter } from '../Hooks/useFocusAfter';
import { useNavigate, useParams } from 'react-router';
import type { GameIndex, GameMove, Mon } from '../data/decode';
import {
  DEX_PARTS,
  STATS,
  filterMons,
  filterMoves,
  listTitle,
  sortOf,
  statOf,
  tokensOf,
  type Filters,
  type Kind,
} from '../data/filters';
import {
  hasItem,
  useCore,
  useOneDex,
  useGameIndex,
  useLearnsets,
  useMore,
} from '../data/load';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useKeepInRow } from '../Hooks/useKeepInRow';
import { useLoadMoreOnVisible } from '../Hooks/useLoadMoreOnVisible';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import { GUIDE_GROUPS, GUIDE_RESOURCES } from '../Utils/guide';
import { closest } from '../data/ask';
import { useSelection } from '../Utils/selection';
import { hasAbilities } from '../Utils/history';
import { matches } from '../Utils/search';
import { getDisplayName, versionGroupLabel, NATIONAL_DEX } from '../Utils/text';
import { cn } from '../Utils/cn';
import { useTheme } from '../theme/ThemeProvider';
import { CloseIcon, FilterIcon } from '../Components/Icons';
import ItemImage from '../Components/ItemImage';
import Link from '../Components/Link';
import { Art, Heading, TypeDot, typeStyle } from '../Components/kit';
import PokemonSprite from '../Components/PokemonSprite';
import TypeBadge from '../Components/TypeBadge';
import TypeChart from '../Components/TypeChart';
import {
  Chip,
  EmptyState,
  Page,
  SearchInput,
  buttonClass,
} from '../Components/ui';
import SelectBox, { type Choice } from '../Components/Select';
import PlacesList from '../Components/PlacesList';
import Screen, { type Answer as ConsoleAnswer } from '../console/Screen';

type AnyKind = (typeof DEX_PARTS)[number]['id'];
// they say where to look, or what led here, and are not filters
const NOT_FILTERS = new Set(['kind', 'from', 'sort', 'view']);

const SORTS: Partial<Record<Kind, [id: string, label: string][]>> = {
  pokemon: [
    ['number', 'By number'],
    ['name', 'By name'],
    ['total', 'Best stats first'],
    ...STATS.map((s): [string, string] => [s.id, `Highest ${s.label} first`]),
  ],
  moves: [
    ['power', 'Strongest first'],
    ['accuracy', 'Most accurate first'],
    ['pp', 'Most PP first'],
    ['tm', 'By TM number'],
    ['name', 'By name'],
  ],
};

/** A choice beside the search: half a row on a phone */
const TOOL = 'min-w-0 flex-1 sm:w-56 sm:flex-none';

/* ---------- the list, a screenful at a time ---------- */

function useBatches<T>(items: T[], batch: number, listKey: string) {
  const [count, more] = useVisibleCount(batch, listKey);
  const ref = useLoadMoreOnVisible(more, count < items.length, count);
  return {
    shown: items.slice(0, count),
    foot: count < items.length && (
      <div ref={ref} className="py-6 text-center t-small text-muted">
        {items.length - count} more as you scroll
      </div>
    ),
  };
}

const MonCard = ({
  mon,
  note,
  first,
}: {
  mon: Mon;
  note: string;
  first: boolean;
}) => (
  <li
    style={typeStyle(mon.types[0])}
    className={cn(
      'group type-tile relative flex flex-col overflow-hidden rounded-frame',
      first && 'col-span-2 md:row-span-2'
    )}
  >
    <Link
      to={`/pokemon/${mon.slug}`}
      className="flex h-full min-h-44 flex-col p-4"
    >
      <span className={cn('block break-words', first ? 't-h1' : 't-h3')}>
        {mon.name}
      </span>
      <span className="mt-0.5 block t-small">{note}</span>
      <span className="mt-auto flex justify-end">
        <Art
          mon={mon}
          lazy={!first}
          className={cn(
            'transition motion-safe:group-hover:scale-105',
            first
              ? '-mb-3 size-44 md:size-72'
              : '-mr-3 -mb-2 size-24 sm:size-32'
          )}
        />
      </span>
    </Link>
  </li>
);

/** In a game's look: a list down the page, as its own Pokédex is. */
const MonLine = ({ mon, note }: { mon: Mon; note: string }) => (
  <li className="flex items-center gap-1 row row-hover pr-2 transition">
    <Link
      to={`/pokemon/${mon.slug}`}
      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 pl-2"
    >
      <PokemonSprite id={mon.form} className="size-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block t-body font-bold break-words">{mon.name}</span>
        <span className="flex items-center gap-2 t-small text-muted">
          {note}
          {mon.types.map((type) => (
            <TypeDot key={type} type={type} />
          ))}
        </span>
      </span>
    </Link>
  </li>
);

function MonList({
  mons,
  sort,
  listKey,
}: {
  mons: Mon[];
  sort: string;
  listKey: string;
}) {
  const { look } = useTheme();
  const { shown, foot } = useBatches(mons, look === 'game' ? 48 : 24, listKey);
  const stat = STATS.find((s) => s.id === sort)?.label;
  const note = (mon: Mon) =>
    stat
      ? `${stat} ${statOf(mon, sort)}`
      : sort === 'total'
        ? `Stats ${mon.total}`
        : `${mon.number ? 'No.' : 'National'} ${String(mon.number || mon.id).padStart(3, '0')}`;
  return (
    <>
      {look === 'game' ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((mon) => (
            <MonLine key={mon.id} mon={mon} note={note(mon)} />
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {shown.map((mon, index) => (
            <MonCard
              key={mon.id}
              mon={mon}
              note={note(mon)}
              first={index === 0 && mons.length > 6}
            />
          ))}
        </ul>
      )}
      {foot}
    </>
  );
}

export const moveFacts = (move: GameMove) =>
  [
    getDisplayName(move.damageClass),
    move.accuracy ? `${move.accuracy}% accuracy` : 'never misses',
    move.tm,
  ]
    .filter(Boolean)
    .join(', ');

function MoveList({ moves, listKey }: { moves: GameMove[]; listKey: string }) {
  const { shown, foot } = useBatches(moves, 40, listKey);
  return (
    <>
      <ul className="grid gap-3 lg:grid-cols-2">
        {shown.map((move) => (
          <li key={move.id}>
            <Link
              to={`/move/${move.slug}`}
              className="flex min-h-16 items-center gap-4 row row-hover px-5 py-2 transition"
            >
              <TypeDot type={move.type} className="size-4" />
              <span className="min-w-0 flex-1">
                <span className="block t-h3">{move.name}</span>
                <span className="t-small text-muted">{moveFacts(move)}</span>
              </span>
              <span className="t-h2">
                {move.power || <span className="text-muted">–</span>}
                <span className="sr-only"> power</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {foot}
    </>
  );
}

/* ---------- narrowing it down ---------- */

const MINIMUMS = ['', '60', '80', '100', '120'];

function Narrow({
  kind,
  filters,
  game,
  set,
  count,
}: {
  kind: Kind;
  filters: Filters;
  game: GameIndex;
  set: (key: string, value: string | null) => void;
  /** How many are left; unknown while that is worked out */
  count: number | undefined;
}) {
  const { eggGroups } = useCore();
  const picked = (filters.type ?? '').split(',').filter(Boolean);
  // nothing is of three types at once
  const enough = kind === 'pokemon' && picked.length > 1;
  const toggle = (type: string) => {
    const next = picked.includes(type)
      ? picked.filter((t) => t !== type)
      : [...picked, type];
    set('type', next.join(',') || null);
  };
  const select = (
    key: string,
    label: string,
    options: [value: string, text: string][]
  ) => (
    <SelectBox
      label={label}
      value={filters[key] ?? ''}
      onChange={(value) => set(key, value || null)}
      options={[
        ['', label],
        // one from a question or a link that isn't among them
        ...(filters[key] && !options.some(([value]) => value === filters[key])
          ? [
              [
                filters[key],
                tokensOf({ [key]: filters[key] }, game)[0]?.label ??
                  filters[key],
              ] satisfies Choice,
            ]
          : []),
        ...options,
      ]}
    />
  );
  const types = game.types.map((t): [string, string] => [t, getDisplayName(t)]);

  return (
    <div className="grid gap-4 frame p-4 sm:p-5">
      <div
        className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2"
        role="group"
        aria-label="Type"
      >
        {game.types.map((type) => (
          <Chip
            key={type}
            active={picked.includes(type)}
            colour={typeStyleColour(type)}
            onClick={() => toggle(type)}
            disabled={enough && !picked.includes(type)}
            className="justify-center px-2!"
          >
            {getDisplayName(type)}
          </Chip>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {kind === 'pokemon' ? (
          <>
            {STATS.map((stat) => (
              <React.Fragment key={stat.id}>
                {select(
                  stat.id,
                  `Any ${stat.label}`,
                  MINIMUMS.filter(Boolean).map((n) => [
                    `${n}..`,
                    `${stat.label} ${n} or more`,
                  ])
                )}
              </React.Fragment>
            ))}
            {select(
              'resists',
              'Resists any type',
              types.map(([t, n]) => [t, `Resists ${n}`])
            )}
            {select(
              'weak',
              'Weak to any type',
              types.map(([t, n]) => [t, `Weak to ${n}`])
            )}
            {select(
              'egg',
              'Any egg group',
              eggGroups.map((g) => [g, `${getDisplayName(g)} egg group`])
            )}
            {select('rank', 'Any rank', [
              ['legendary', 'Legendary'],
              ['mythical', 'Mythical'],
              ['baby', 'Baby'],
              ['ordinary', 'Not Legendary'],
            ])}
            {select(
              'gen',
              'Any generation',
              Array.from({ length: game.generation }, (_, i) => [
                `${i + 1}`,
                `From Generation ${i + 1}`,
              ])
            )}
          </>
        ) : (
          <>
            {select('class', 'Any kind', [
              ['physical', 'Physical'],
              ['special', 'Special'],
              ['status', 'Status'],
            ])}
            {select(
              'power',
              'Any power',
              ['60', '80', '100', '120'].map((n) => [
                `${n}..`,
                `Power ${n} or more`,
              ])
            )}
            {select('accuracy', 'Any accuracy', [
              ['100', '100% accurate'],
              ['90..', '90% or more'],
            ])}
            {select('by', 'However it is taught', [['tm', 'Taught by a TM']])}
            {select('priority', 'Any speed', [['first', 'Goes first']])}
            {select(
              'gen',
              'Any generation',
              Array.from({ length: game.generation }, (_, i) => [
                `${i + 1}`,
                `From Generation ${i + 1}`,
              ])
            )}
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            const results = document.getElementById('results');
            results?.scrollIntoView({ block: 'start' });
            results?.focus({ preventScroll: true });
          }}
          className={buttonClass('primary', 'md')}
        >
          {count === undefined
            ? 'Show the list'
            : `Show ${count} ${kind !== 'moves' ? 'Pokémon' : count === 1 ? 'move' : 'moves'}`}
        </button>
        {enough && (
          <p className="t-small text-muted">A Pokémon has two types at most.</p>
        )}
      </div>
    </div>
  );
}

const typeStyleColour = (type: string) =>
  (typeStyle(type) as Record<string, string>)['--type'];

/** What stands in the way, and a way round it. */
function Nothing({
  kind,
  filters,
  game,
  clear,
}: {
  kind: Kind;
  filters: Filters;
  game: GameIndex;
  clear: (without: Filters) => void;
}) {
  const { chooseGame } = useSelection();
  const tokens = tokensOf(filters, game);
  const q = filters.q?.trim() ?? '';
  const near =
    tokens.length === 1 && q
      ? closest(
          q,
          (kind === 'moves' ? game.moves : game.mons).map(({ name }) => name)
        )
      : [];
  // each game numbers its own, so there is no list of every game's
  if (filters.by && !game.name)
    return (
      <EmptyState title="Every game has its own TMs">
        <span className="mt-3 flex flex-wrap justify-center gap-2">
          <Link to="/games" className={buttonClass('primary', 'sm')}>
            Choose a game
          </Link>
        </span>
      </EmptyState>
    );
  return (
    <EmptyState
      title={
        near.length
          ? 'Did you mean'
          : tokens.length > 1
            ? 'Nothing fits all of that'
            : 'Nothing like that here'
      }
    >
      <span className="mt-3 flex flex-wrap justify-center gap-2">
        {near.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => clear({ ...filters, q: name })}
            className={buttonClass('primary', 'sm')}
          >
            {name}
          </button>
        ))}
        {tokens.map((token) => (
          <button
            key={token.key}
            type="button"
            onClick={() => clear(token.without)}
            className={buttonClass('secondary', 'sm')}
          >
            {/* what was typed has quotes of its own */}
            Without{' '}
            {token.key.startsWith('q-') ? token.label : `“${token.label}”`}
          </button>
        ))}
        {game.name && (
          <button
            type="button"
            onClick={() => void chooseGame(null)}
            className={buttonClass(near.length ? 'secondary' : 'primary', 'sm')}
          >
            Look in the {NATIONAL_DEX}
          </button>
        )}
      </span>
    </EmptyState>
  );
}

/* ---------- the other kinds ---------- */

function NameList({
  rows,
  listKey,
}: {
  rows: { to: string; name: string; note?: string; item?: string }[];
  listKey: string;
}) {
  const { shown, foot } = useBatches(rows, 60, listKey);
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((row) => (
          <li key={row.to}>
            <Link
              to={row.to}
              className="flex h-full min-h-16 items-start gap-3 row row-hover px-4 py-3 transition"
            >
              {row.item && (
                <ItemImage
                  name={row.item}
                  className="size-9 shrink-0 self-center"
                />
              )}
              <span className="min-w-0">
                <span className="block t-body font-bold">{row.name}</span>
                {row.note && (
                  <span className="mt-0.5 block t-small text-muted">
                    {row.note}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {foot}
    </>
  );
}

type OtherKinds = 'abilities' | 'items' | 'natures';

/** What an ability, an item or a nature is listed as. */
function useOtherRows(kind: AnyKind, filters: Filters, game: GameIndex) {
  const { abilities } = useCore();
  const more = useMore();
  const q = filters.q ?? '';
  return React.useMemo(() => {
    if (kind === 'abilities') {
      return abilities
        .filter(([, , , gen]) => gen <= game.generation)
        .map(([id, slug, name]) => ({
          to: `/ability/${slug}`,
          name,
          note: more.abilityText[id],
        }))
        .filter((row) => matches(q, row.name));
    }
    if (kind === 'items') {
      return more.items
        .map(([slug, name, category, cost, generations]) => ({
          to: `/item/${slug}`,
          name,
          item: slug,
          generations,
          category: more.categories[category],
          note: [
            getDisplayName(more.categories[category]),
            cost && `₽${cost.toLocaleString('en')}`,
          ]
            .filter(Boolean)
            .join(', '),
        }))
        .filter(
          (row) =>
            matches(q, row.name) &&
            hasItem(game, row.generations) &&
            (!filters.category || row.category === filters.category)
        );
    }
    if (kind !== 'natures') return [];
    return more.natures
      .map(([slug, up, down]) => ({
        to: `/guide/nature/${slug}`,
        name: getDisplayName(slug),
        up: STATS[up - 1].id as string,
        down: STATS[down - 1].id as string,
        note:
          up === down
            ? 'Changes nothing'
            : `${STATS[up - 1].label} up, ${STATS[down - 1].label} down`,
      }))
      .filter(
        (row) =>
          matches(q, row.name) &&
          (!filters.up || row.up === filters.up) &&
          (!filters.down || row.down === filters.down)
      );
  }, [kind, abilities, more, game, q, filters]);
}

/** What every kind but the Pokémon themselves looks like on a console. */
function OtherScreen({
  kind,
  filters,
  game,
  moves,
  title,
  empty,
}: {
  kind: AnyKind;
  filters: Filters;
  game: GameIndex;
  moves: GameMove[];
  title: string;
  empty: string | undefined;
}) {
  const others = useOtherRows(kind, filters, game);
  const q = filters.q ?? '';
  const rows = React.useMemo((): ConsoleAnswer[] => {
    switch (kind) {
      case 'moves':
        return moves.map((move) => ({
          to: `/move/${move.slug}`,
          name: move.name,
          note: String(move.power > 1 ? move.power : '-'),
          type: move.type,
          about: moveFacts(move),
        }));
      case 'types':
        return game.types.map((type) => {
          const strong = game.types.filter((t) => game.effect(type, [t]) > 1);
          return {
            to: `/type/${type}`,
            name: getDisplayName(type),
            type,
            about: strong.length
              ? `Strong against ${strong.map((t) => getDisplayName(t)).join(', ')}.`
              : 'Strong against nothing.',
          };
        });
      case 'places':
        return game.places
          .filter((place) => matches(q, place.name))
          .map((place) => ({
            to: `/location/${place.slug}`,
            name: place.name,
            note: String(place.mons.length),
            about: place.mons.map((mon) => mon.name).join(', '),
          }));
      case 'more':
        return GUIDE_RESOURCES.map(({ id, title, blurb }) => ({
          to: `/guide/${id}`,
          name: title,
          about: blurb,
        }));
      default:
        return others.map(({ to, name, note }) => ({ to, name, about: note }));
    }
  }, [kind, moves, game, q, others]);
  return <Screen name="list" title={title} rows={rows} empty={empty} />;
}

function OtherKind({
  kind,
  filters,
  game,
  listKey,
}: {
  kind: OtherKinds;
  filters: Filters;
  game: GameIndex;
  listKey: string;
}) {
  const rows = useOtherRows(kind, filters, game);

  if (kind === 'abilities' && !hasAbilities(game.name, game.generation)) {
    return game.generation < 3 ? (
      <EmptyState title="No abilities yet">
        They arrived in Generation III.
      </EmptyState>
    ) : (
      <EmptyState title="No abilities here">
        Pokémon do without them in this game.
      </EmptyState>
    );
  }
  if (kind === 'natures' && game.generation < 3) {
    return (
      <EmptyState title="No natures yet">
        They arrived in Generation III.
      </EmptyState>
    );
  }
  return rows.length ? (
    <NameList rows={rows} listKey={listKey} />
  ) : (
    <EmptyState title="Nothing by that name" />
  );
}

/** What items and natures can be narrowed by, beside their search. */
function NameChoices({
  kind,
  filters,
  set,
}: {
  kind: 'items' | 'natures';
  filters: Filters;
  set: (key: string, value: string | null) => void;
}) {
  const more = useMore();
  const choice = (key: string, label: string, options: Choice[]) => (
    <SelectBox
      label={label}
      value={filters[key] ?? ''}
      onChange={(value) => set(key, value || null)}
      options={[['', label], ...options]}
      className={TOOL}
    />
  );
  const stats = (verb: string) =>
    STATS.slice(1).map((s): Choice => [s.id, `${verb} ${s.label}`]);
  return kind === 'items' ? (
    choice(
      'category',
      'Every category',
      [...more.categories]
        .sort()
        .map((name): Choice => [name, getDisplayName(name)])
    )
  ) : (
    <>
      {choice('up', 'Raises any', stats('Raises'))}
      {choice('down', 'Lowers any', stats('Lowers'))}
    </>
  );
}

const More = () => (
  <div className="grid gap-10">
    {GUIDE_GROUPS.map((group) => (
      <section key={group.title}>
        <h2 className="mb-4 t-h2">{group.title}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {group.resources.map((resource) => (
            <li key={resource.id}>
              <Link
                to={`/guide/${resource.id}`}
                className="block h-full row row-hover px-5 py-4 transition"
              >
                <span className="block t-h3">{resource.title}</span>
                <span className="mt-1 block t-small text-muted">
                  {resource.blurb}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

/* ---------- the page ---------- */

/** Narrows the roster to one regional Pokédex, with its own numbers. */
function useRoster(game: GameIndex, name: string | undefined) {
  const dex = useOneDex(name);
  return React.useMemo(() => {
    if (!dex) return game;
    const roster: Mon[] = [];
    for (let i = 0; i < dex.entries.length; i += 2) {
      const mon = game.mon.get(dex.entries[i + 1]);
      if (mon) roster.push({ ...mon, number: dex.entries[i] });
    }
    return { ...game, roster };
  }, [dex, game]);
}

export default function DexPage() {
  const { pokedex } = useParams();
  return useOneDex(pokedex) || !pokedex ? <Dex /> : <NoSuchDex />;
}

function NoSuchDex() {
  useDocumentTitle('No such Pokédex');
  return (
    <Page>
      <Heading as="h1" title="There is no Pokédex by that name" />
      <Link to="/dex" className={buttonClass('primary', 'md')}>
        Open the Dex
      </Link>
    </Page>
  );
}

function Dex() {
  const { pokedex } = useParams();
  const { game: selected } = useSelection();
  const whole = useGameIndex(selected);
  // the game's own Pokédex, or the one named in the address
  const game = useRoster(whole, pokedex);
  const { params, deferredParams, isPending, query, setQuery, setParam } =
    useUrlFilters();
  const navigate = useNavigate();
  const [narrowing, setNarrowing] = React.useState(false);

  const read = (from: URLSearchParams): Filters =>
    Object.fromEntries([...from].filter(([key]) => !NOT_FILTERS.has(key)));
  const kind: AnyKind =
    DEX_PARTS.find((k) => k.id === params.get('kind'))?.id ?? 'pokemon';
  const rowRef = useKeepInRow<HTMLDivElement>(kind);
  const filters = read(params);
  const shownFilters = read(deferredParams);
  const sorted = params.get('sort') ?? '';
  const withSort = (f: Filters): Filters => {
    const sort = deferredParams.get('sort');
    return sort ? { ...f, sort } : f;
  };
  const { learnsets, missing } = useLearnsets(
    selected,
    Boolean(filters.learns || filters.learner)
  );
  const waiting = Boolean(filters.learns || filters.learner) && !learnsets;
  const listKey = `${selected}|${pokedex}|${deferredParams}`;

  const mons = React.useMemo(
    () =>
      kind === 'pokemon'
        ? filterMons(withSort(shownFilters), {
            game,
            learnsets,
            named: Boolean(pokedex),
          })
        : [],
    [kind, listKey, game, learnsets]
  );
  const moves = React.useMemo(
    () =>
      kind === 'moves'
        ? filterMoves(withSort(shownFilters), { game, learnsets })
        : [],
    [kind, listKey, game, learnsets]
  );
  const count = kind === 'moves' ? moves.length : mons.length;
  const isList = kind === 'pokemon' || kind === 'moves';
  const tokens = kind === 'more' ? [] : tokensOf(filters, game);
  const dexName =
    pokedex && `${getDisplayName(pokedex).replace(/^Original /, '')} Pokédex`;
  const title = isList
    ? listTitle(kind, shownFilters, count)
    : (DEX_PARTS.find((k) => k.id === kind)?.label ?? '');
  useDocumentTitle(
    isList && !tokens.length
      ? (dexName ?? (kind === 'moves' ? 'Moves' : 'Dex'))
      : title
  );

  // keeps where the reader came from, and nothing else of the last list
  function go(next: AnyKind, wanted: Filters = {}, replace = false) {
    const to = new URLSearchParams();
    if (next !== 'pokemon') to.set('kind', next);
    for (const [key, value] of Object.entries(wanted)) to.set(key, value);
    for (const page of params.getAll('from')) to.append('from', page);
    void navigate(
      {
        pathname:
          next === 'pokemon' && pokedex && replace ? `/dex/${pokedex}` : '/dex',
        search: to.toString(),
      },
      { replace }
    );
  }
  const hasTools =
    kind !== 'more' &&
    kind !== 'types' &&
    // nothing to look through in a game without them
    !(kind === 'abilities' && !hasAbilities(game.name, game.generation)) &&
    !(kind === 'natures' && game.generation < 3);
  const spare =
    kind === 'pokemon' &&
    !filters.all &&
    !filters.q && // a search looks through them all as it is
    game.roster.length < whole.mons.length;
  const named = tokens.filter((token) => !token.key.startsWith('q-'));
  const chips = named.length > 0 || spare || (pokedex && kind === 'pokemon');
  const focusAfter = useFocusAfter(
    [pokedex, ...named.map(({ key }) => key)].join()
  );
  const clear = (without: Filters) =>
    go(kind, { ...without, ...(sorted && { sort: sorted }) }, true);

  // why the console has nothing to show
  const quiet = !(isList && waiting)
    ? undefined
    : !missing
      ? 'Looking…'
      : selected
        ? 'Nobody has recorded what they learn here.'
        : 'Choose a game first.';

  return (
    <Page>
      {kind === 'pokemon' ? (
        <Screen name="dex" mons={mons} empty={quiet} />
      ) : (
        <OtherScreen
          kind={kind}
          filters={shownFilters}
          game={game}
          moves={moves}
          title={DEX_PARTS.find((k) => k.id === kind)?.label ?? ''}
          empty={
            quiet ??
            (kind === 'places' && !game.places.length
              ? 'Nobody has recorded its places.'
              : undefined)
          }
        />
      )}
      <div
        ref={rowRef}
        className="-mx-1 mb-6 flex scroll-row gap-2 p-1"
        role="group"
        aria-label="What to look through"
      >
        {DEX_PARTS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={k.id === kind}
            onClick={() => k.id !== kind && go(k.id)}
            className={buttonClass(
              k.id === kind ? 'primary' : 'secondary',
              'sm',
              'h-11'
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="mb-6 grid gap-4">
        <h1 className="t-h1" aria-live="polite">
          {title}
        </h1>
        {hasTools && (
          <div className="flex flex-wrap gap-2">
            <SearchInput
              label={`Find among the ${DEX_PARTS.find((k) => k.id === kind)?.label}`}
              placeholder={kind === 'pokemon' ? 'Name or number' : 'Name'}
              value={query}
              onChange={setQuery}
              className="w-full sm:w-72"
            />
            {isList && (
              <>
                <SelectBox
                  label="Order"
                  value={sortOf(kind, {
                    ...filters,
                    ...(sorted && { sort: sorted }),
                  })}
                  onChange={(value) => setParam('sort', value)}
                  options={[
                    ...(filters.q
                      ? [['match', 'Closest first'] satisfies Choice]
                      : []),
                    ...(SORTS[kind] ?? []),
                  ]}
                  className={TOOL}
                />
                <button
                  type="button"
                  aria-expanded={narrowing}
                  onClick={() => setNarrowing((open) => !open)}
                  className={buttonClass(
                    narrowing ? 'primary' : 'secondary',
                    'md'
                  )}
                >
                  <FilterIcon className="size-5" />
                  Narrow<span className="-ml-1 max-sm:hidden">it down</span>
                </button>
              </>
            )}
            {(kind === 'items' || kind === 'natures') && (
              <NameChoices kind={kind} filters={filters} set={setParam} />
            )}
          </div>
        )}
        {narrowing && isList && (
          <Narrow
            kind={kind}
            filters={filters}
            game={game}
            set={setParam}
            count={waiting || isPending ? undefined : count}
          />
        )}
        {hasTools && chips && (
          <div className="flex flex-wrap items-center gap-2">
            {pokedex && kind === 'pokemon' && (
              <button
                type="button"
                onClick={() => {
                  focusAfter(`chip-${named[0]?.key}`, 'results');
                  void navigate(
                    { pathname: '/dex', search: params.toString() },
                    { replace: true }
                  );
                }}
                className={buttonClass('primary', 'sm', 'h-11 pr-3')}
              >
                {dexName}
                <CloseIcon className="size-4" />
                <span className="sr-only">, remove</span>
              </button>
            )}
            {named.map((token, index) => (
              <button
                key={token.key}
                id={`chip-${token.key}`}
                type="button"
                onClick={() => {
                  const next = named[index + 1] ?? named[index - 1];
                  focusAfter(next ? `chip-${next.key}` : '', 'results');
                  clear(token.without);
                }}
                className={buttonClass('primary', 'sm', 'h-11 pr-3')}
              >
                {token.label}
                <CloseIcon className="size-4" />
                <span className="sr-only">, remove</span>
              </button>
            ))}
            {spare && (
              <button
                type="button"
                onClick={() => setParam('all', '1')}
                className={buttonClass('secondary', 'sm', 'h-11')}
              >
                {selected
                  ? `All ${whole.mons.length} in ${versionGroupLabel(selected)}`
                  : `All ${whole.mons.length}`}
              </button>
            )}
          </div>
        )}
      </div>

      <div
        id="results"
        tabIndex={-1}
        className={cn(
          'transition-opacity outline-none',
          isPending && 'opacity-60'
        )}
        aria-busy={isPending}
      >
        {isList && waiting ? (
          missing ? (
            <EmptyState title="Nobody has recorded what they learn here">
              {selected
                ? `PokéAPI has no moves for ${versionGroupLabel(selected)}.`
                : 'Choose a game first: what a Pokémon learns depends on it.'}
              <span className="mt-4 block">
                <Link to="/games" className={buttonClass('primary', 'md')}>
                  Choose a game
                </Link>
              </span>
            </EmptyState>
          ) : (
            <p role="status" className="py-10 text-center t-body text-muted">
              Looking through what everything learns…
            </p>
          )
        ) : isList && !count ? (
          <Nothing kind={kind} filters={filters} game={whole} clear={clear} />
        ) : kind === 'pokemon' ? (
          <MonList
            mons={mons}
            sort={sortOf('pokemon', withSort(shownFilters))}
            listKey={listKey}
          />
        ) : kind === 'moves' ? (
          <MoveList moves={moves} listKey={listKey} />
        ) : kind === 'types' ? (
          <>
            <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
              {game.types.map((type) => (
                <TypeBadge
                  key={type}
                  name={type}
                  size="lg"
                  icon
                  className="px-2!"
                />
              ))}
            </div>
            <TypeChart game={game} />
          </>
        ) : kind === 'places' ? (
          <PlacesList game={whole} q={shownFilters.q ?? ''} />
        ) : kind === 'more' ? (
          <More />
        ) : (
          <OtherKind
            kind={kind}
            filters={shownFilters}
            game={game}
            listKey={listKey}
          />
        )}
      </div>
    </Page>
  );
}
