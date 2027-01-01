import React from 'react';
import { ask, closest, type Answer } from '../data/ask';
import type { GameIndex, GameMove, Mon } from '../data/decode';
import {
  filterMons,
  filterMoves,
  listTitle,
  tokensOf,
  type Filters,
  type Kind,
} from '../data/filters';
import { useCore, useGameIndex, useLearnsets, usePeekMore } from '../data/load';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { searchNames } from '../Utils/search';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import { SearchIcon, SwordsIcon } from '../Components/Icons';
import ItemImage from '../Components/ItemImage';
import { Heading, MonRow, TypeDot } from '../Components/kit';
import Link, { useFollow } from '../Components/Link';
import { Matchups } from '../Components/TypeChart';
import { ClearButton, Page, buttonClass } from '../Components/ui';
import Screen from '../console/Screen';
import { useTheme } from '../theme/ThemeProvider';
import { moveFacts } from './DexPage';

const SHOWN = 12;

const Row = ({
  to,
  name,
  note,
  mark,
  end,
}: {
  to: string;
  name: string;
  note?: React.ReactNode;
  mark?: React.ReactNode;
  end?: React.ReactNode;
}) => (
  <Link
    to={to}
    className="flex min-h-16 items-center gap-4 row row-hover px-5 py-2 transition"
  >
    {mark}
    <span className="min-w-0 flex-1">
      <span className="block t-h3 break-words">{name}</span>
      {note && <span className="block t-small text-muted">{note}</span>}
    </span>
    {end}
  </Link>
);

const abilityWords = (slug: string, name: string) =>
  name || getDisplayName(slug);

/** Everything there is by a name, the closest first. */
function useNames(game: GameIndex, query: string) {
  const { abilities } = useCore();
  const more = usePeekMore();
  return React.useMemo(() => {
    type Named = { name: string; label: string; kind: string };
    const of = (kind: string, list: { slug: string; name: string }[]) =>
      list.map(({ slug, name }): Named => ({ name: slug, label: name, kind }));
    const all = [
      ...of('pokemon', game.mons),
      ...of(
        'type',
        game.types.map((t) => ({ slug: t, name: getDisplayName(t) }))
      ),
      ...of('move', game.moves),
      ...of(
        'ability',
        abilities.map(([, slug, name]) => ({
          slug,
          name: abilityWords(slug, name),
        }))
      ),
      ...of('location', game.places),
      ...of('item', more?.items.map(([slug, name]) => ({ slug, name })) ?? []),
    ];
    return { found: searchNames(query, all, SHOWN), all };
  }, [game, abilities, more, query]);
}

function NameRow({
  hit,
  game,
}: {
  hit: { name: string; label: string; kind: string };
  game: GameIndex;
}) {
  const { kind, name, label } = hit;
  if (kind === 'pokemon') {
    const mon = game.monBySlug.get(name);
    return mon ? <MonRow mon={mon} note="Pokémon" /> : null;
  }
  const move = kind === 'move' ? game.moveBySlug.get(name) : undefined;
  return (
    <Row
      to={`/${kind}/${name}`}
      name={label}
      note={
        move
          ? `Move. ${moveFacts(move)}`
          : kind === 'location'
            ? 'Place'
            : getDisplayName(kind)
      }
      mark={
        move ? (
          <TypeDot type={move.type} className="size-4" />
        ) : kind === 'type' ? (
          <TypeDot type={name} className="size-4" />
        ) : kind === 'item' ? (
          <ItemImage name={name} className="size-9 shrink-0" />
        ) : undefined
      }
      end={move?.power ? <span className="t-h2">{move.power}</span> : undefined}
    />
  );
}

function ListAnswer({
  kind,
  filters,
  game,
}: {
  kind: Kind;
  filters: Filters;
  game: GameIndex;
}) {
  const { game: selected } = useSelection();
  const needs = Boolean(filters.learns || filters.learner);
  const { learnsets, missing } = useLearnsets(selected, needs);
  const moves =
    kind === 'moves' ? filterMoves(filters, { game, learnsets }) : [];
  const mons = kind === 'moves' ? [] : filterMons(filters, { game, learnsets });
  const count = moves.length + mons.length;
  const label = selected ? versionGroupLabel(selected) : 'every game';
  const search = new URLSearchParams({
    ...(kind !== 'pokemon' && { kind }),
    ...filters,
  });

  return (
    <>
      <p className="mt-3 flex flex-wrap items-center gap-2 px-2">
        <span className="t-small text-muted">Read as</span>
        {[
          kind === 'moves' ? 'Moves' : 'Pokémon',
          ...tokensOf(filters, game).map((token) => token.label),
          `In ${label}`,
        ].map((words) => (
          <span
            key={words}
            className="inline-flex min-h-9 items-center rounded-badge bg-sunken px-3.5 t-small font-bold"
          >
            {words}
          </span>
        ))}
      </p>
      {needs && !learnsets ? (
        <p role="status" className="mt-8 t-body text-muted">
          {!missing
            ? 'Looking through what everything learns…'
            : selected
              ? `Nobody has recorded what Pokémon learn in ${label}.`
              : 'What a Pokémon learns depends on the game, so choose one first.'}
        </p>
      ) : (
        <>
          <h1 className="mt-8 mb-3 t-h2" aria-live="polite">
            {listTitle(kind, filters, count)}
          </h1>
          <ul className="grid gap-3">
            {moves.slice(0, SHOWN).map((move) => (
              <li key={move.id}>
                <Row
                  to={`/move/${move.slug}`}
                  name={move.name}
                  note={moveFacts(move)}
                  mark={<TypeDot type={move.type} className="size-4" />}
                  end={<span className="t-h2">{move.power || '–'}</span>}
                />
              </li>
            ))}
            {mons.slice(0, SHOWN).map((mon) => (
              <li key={mon.id}>
                <MonRow mon={mon} note={noteFor(mon, filters)} />
              </li>
            ))}
          </ul>
          <Link
            to={`/dex?${search}`}
            className={buttonClass('primary', 'md', 'mt-4')}
          >
            {count > SHOWN ? `See all ${count} in the Dex` : 'Open in the Dex'}
          </Link>
        </>
      )}
    </>
  );
}

const noteFor = (mon: Mon, filters: Filters) =>
  filters.speed
    ? `Speed ${mon.stats[5]}`
    : filters.attack
      ? `Attack ${mon.stats[1]}`
      : `Stats ${mon.total}`;

function MonAnswer({
  answer,
  game,
}: {
  answer: Extract<Answer, { type: 'where' | 'beats' }>;
  game: GameIndex;
}) {
  const { game: selected } = useSelection();
  const mon = game.monBySlug.get(answer.mon);
  if (!mon) return null;
  if (answer.type === 'beats') {
    return (
      <div className="mt-8">
        <Heading as="h1" title={`What beats ${mon.name}`} />
        <Matchups game={game} types={mon.types} />
        <Link
          to={`/battle/${mon.slug}`}
          className={buttonClass('primary', 'md', 'mt-5')}
        >
          <SwordsIcon className="size-5" />
          See who to send in
        </Link>
      </div>
    );
  }
  const recorded = game.places.length > 0;
  const places = game.places.filter((place) => place.mons.includes(mon));
  const from = game.mon.get(mon.from);
  return (
    <div className="mt-8">
      <Heading
        as="h1"
        title={
          places.length
            ? `${mon.name} lives in ${places.length} place${places.length > 1 ? 's' : ''}`
            : from
              ? `${mon.name} evolves from ${from.name}`
              : recorded
                ? `${mon.name} is not found in the wild`
                : `Where ${mon.name} lives`
        }
        note={
          recorded
            ? undefined
            : selected
              ? 'Nobody has recorded places for this game.'
              : 'Choose a game to see its places: they differ from one to the next.'
        }
      />
      <div className="grid gap-2">
        {places.slice(0, SHOWN).map((place) => (
          <Row
            key={place.id}
            to={`/location/${place.slug}`}
            name={place.name}
            note={`${place.mons.length} kinds of Pokémon`}
          />
        ))}
        <MonRow
          mon={!places.length && from ? from : mon}
          note="Open its page"
        />
      </div>
    </div>
  );
}

/** The answer as a list, for the console's own screen. */
function AskScreen({
  answer,
  found,
  game,
  words,
  onWords,
}: {
  answer: Answer;
  found: { name: string; label: string; kind: string }[];
  game: GameIndex;
  words: string;
  onWords: (words: string) => void;
}) {
  const { game: selected } = useSelection();
  const filters = answer.type === 'list' ? answer.filters : {};
  const byMoves = Boolean(filters.learns || filters.learner);
  const { learnsets, missing } = useLearnsets(selected, byMoves);
  const empty =
    answer.type !== 'list'
      ? undefined
      : !byMoves || learnsets
        ? 'Nothing is like that in this game.'
        : !selected
          ? 'Choose a game first: moves differ.'
          : missing
            ? 'Nobody has recorded who learns what.'
            : 'Looking…';
  const ofMon = (mon: Mon, note = noteFor(mon, filters)) => ({
    to: `/pokemon/${mon.slug}`,
    name: mon.name,
    note,
    type: mon.types[0],
  });
  const ofMove = (move: GameMove) => ({
    to: `/move/${move.slug}`,
    name: move.name,
    note: String(move.power || '-'),
    type: move.type,
  });
  const mon = 'mon' in answer ? game.monBySlug.get(answer.mon) : undefined;
  const answers =
    answer.type === 'list'
      ? answer.kind === 'moves'
        ? filterMoves(filters, { game, learnsets }).map(ofMove)
        : filterMons(filters, { game, learnsets }).map((m) => ofMon(m))
      : answer.type === 'compare'
        ? answer.mons.flatMap((slug) => {
            const one = game.monBySlug.get(slug);
            return one ? [ofMon(one)] : [];
          })
        : answer.type === 'beats' && mon
          ? [{ to: `/battle/${mon.slug}`, name: `Battle ${mon.name}` }]
          : answer.type === 'where' && mon
            ? [
                ...game.places
                  .filter((place) => place.mons.includes(mon))
                  .map((place) => ({
                    to: `/location/${place.slug}`,
                    name: place.name,
                  })),
                ofMon(mon),
              ]
            : found.map((hit) => ({
                to: `/${hit.kind}/${hit.name}`,
                name: hit.label,
                note: getDisplayName(hit.kind),
              }));
  return (
    <Screen
      name="ask"
      words={words}
      answers={answers}
      onWords={onWords}
      empty={empty}
    />
  );
}

const EXAMPLES = [
  'what beats Milotic',
  'where is Magikarp',
  'Gengar or Alakazam',
  'dragons with over 100 speed',
  'who learns Earthquake',
  'electric moves over 80 power',
  'water types that resist grass',
];

export default function AskPage() {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const { abilities } = useCore();
  const { query, deferredQuery, setQuery } = useUrlFilters();
  const follow = useFollow();
  const { look } = useTheme();
  const resultRef = React.useRef<HTMLDivElement>(null);
  useDocumentTitle(deferredQuery.trim() ? `“${deferredQuery.trim()}”` : 'Ask');

  const vocabulary = React.useMemo(
    () => ({
      game,
      abilities: abilities.map(([, slug, name]) => ({
        slug,
        name: abilityWords(slug, name),
      })),
    }),
    [game, abilities]
  );
  const words = deferredQuery.trim();
  const answer = React.useMemo(
    () => ask(words, vocabulary),
    [words, vocabulary]
  );
  const { found, all } = useNames(game, words);
  const nameless = answer.type === 'none' || answer.type === 'open';
  const near = React.useMemo(
    () =>
      nameless && words && !found.length
        ? closest(
            words,
            all.map((n) => n.label)
          )
        : [],
    [nameless, words, found, all]
  );
  const examples = React.useMemo(
    () =>
      EXAMPLES.filter((q) => ask(q, vocabulary).type !== 'none').slice(0, 5),
    [vocabulary]
  );
  // one that is meant exactly is not worth offering with everything like it
  const compare = answer.type === 'compare' ? answer.mons : null;

  return (
    <Page>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const first = resultRef.current?.querySelector('a');
          const to = first?.getAttribute('href');
          if (to) void follow(to);
        }}
      >
        <div className="flex h-16 items-center gap-3 rounded-full border-2 border-ink bg-surface pr-3 pl-5 focus-within:ring-4 focus-within:ring-link/40">
          <SearchIcon className="size-6 shrink-0" />
          <input
            id="ask"
            aria-label="Find anything, or ask a question"
            type="search"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find anything, or ask"
            className="min-w-0 flex-1 bg-transparent t-h3 outline-none"
          />
          {query && <ClearButton onClear={() => setQuery('')} className="" />}
        </div>
      </form>
      {look === 'game' && (
        <div className="mt-6">
          <AskScreen
            answer={answer}
            found={found}
            game={game}
            words={query}
            onWords={setQuery}
          />
        </div>
      )}
      <div
        ref={resultRef}
        className={cn(query.trim() !== words && 'opacity-60')}
      >
        {!words && (
          <h1 className="mt-8 t-h2">
            A name, or a question about{' '}
            {selected ? versionGroupLabel(selected) : 'any game'}
          </h1>
        )}
        {answer.type === 'list' && (
          <ListAnswer kind={answer.kind} filters={answer.filters} game={game} />
        )}
        {(answer.type === 'where' || answer.type === 'beats') && (
          <MonAnswer answer={answer} game={game} />
        )}
        {compare && (
          <div className="mt-8">
            <Heading as="h1" title="Side by side" />
            <div className="grid gap-2">
              {compare.map((slug) => {
                const mon = game.monBySlug.get(slug);
                return (
                  mon && (
                    <MonRow
                      key={slug}
                      mon={mon}
                      note={`Stats ${mon.total}, Speed ${mon.stats[5]}`}
                    />
                  )
                );
              })}
            </div>
            <Link
              to={`/compare?with=${compare.join(',')}`}
              className={buttonClass('primary', 'md', 'mt-4')}
            >
              Compare them
            </Link>
          </div>
        )}
        {words && nameless && (
          <section className="mt-10">
            <h1 className="mb-4 t-h2" aria-live="polite">
              {found.length
                ? 'By that name'
                : near.length
                  ? 'Did you mean'
                  : `Nothing found for “${words}”`}
            </h1>
            {found.length > 0 ? (
              <ul className="grid gap-3">
                {found.map((hit) => (
                  <li key={`${hit.kind}/${hit.name}`}>
                    <NameRow hit={hit} game={game} />
                  </li>
                ))}
              </ul>
            ) : near.length ? (
              <div className="flex flex-wrap gap-2">
                {near.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setQuery(name)}
                    className={buttonClass('secondary', 'md')}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="t-body text-muted">
                Try a name, a type, or a stat with a number.
              </p>
            )}
          </section>
        )}
      </div>
      <h2 className="mt-10 mb-4 t-h2">
        {words ? 'You can also ask' : 'Such as'}
      </h2>
      <div className="flex flex-wrap gap-2">
        {examples.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setQuery(q)}
            className={buttonClass('secondary', 'md')}
          >
            {q}
          </button>
        ))}
      </div>
    </Page>
  );
}
