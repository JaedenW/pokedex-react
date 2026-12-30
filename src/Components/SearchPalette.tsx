import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import {
  abilityIndexPath,
  idFromUrl,
  itemIndexPath,
  moveIndexPath,
  speciesIndexPath,
  useApiQuery,
} from '../api/pokeapi';
import { itemSpriteUrl, pokemonSpriteUrl, typeIconUrl } from '../api/sprites';
import { useDialog } from '../Hooks/useDialog';
import { useSearch } from '../Utils/SearchContext';
import { rankMatch, searchNames } from '../Utils/search';
import { TYPES } from '../Utils/typeChart';
import { GUIDE_RESOURCES, guideResource } from '../Utils/guide';
import {
  VERSION_GROUP_LABELS,
  formatDexNumber,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import { cn } from '../Utils/cn';
import { BoltIcon, CloseIcon, SearchIcon } from './Icons';
import type { NamedAPIResourceList } from '../types/pokeapi';

type Kind =
  | 'pokemon'
  | 'move'
  | 'ability'
  | 'item'
  | 'berry'
  | 'type'
  | 'location'
  | 'nature'
  | 'game'
  | 'guide'
  | 'link';

interface Result {
  kind: Kind;
  name: string;
  label: string;
  to: string;
  image?: string;
  hint?: string;
}

const KIND_LABEL: Record<Kind, string> = {
  pokemon: 'Pokémon',
  move: 'Moves',
  ability: 'Abilities',
  item: 'Items',
  berry: 'Berries',
  type: 'Types',
  location: 'Locations',
  nature: 'Natures',
  game: 'Games',
  guide: 'Guide',
  link: 'Go to',
};

const QUICK_LINKS: Result[] = [
  { kind: 'link', name: 'dex', label: 'Pokédex', to: '/' },
  { kind: 'link', name: 'moves', label: 'Moves', to: '/moves' },
  { kind: 'link', name: 'abilities', label: 'Abilities', to: '/abilities' },
  { kind: 'link', name: 'items', label: 'Items', to: '/items' },
  { kind: 'link', name: 'machines', label: 'TMs & HMs', to: '/machines' },
  { kind: 'link', name: 'berries', label: 'Berries', to: '/berries' },
  { kind: 'link', name: 'games', label: 'Games', to: '/games' },
  { kind: 'link', name: 'regions', label: 'Regions', to: '/regions' },
  { kind: 'link', name: 'types', label: 'Type chart', to: '/types' },
  { kind: 'link', name: 'team', label: 'Team planner', to: '/team' },
  { kind: 'link', name: 'guide', label: 'Guide', to: '/guide' },
];

const GAMES = Object.entries(VERSION_GROUP_LABELS).map(([name, label]) => ({
  name,
  label,
}));
const GUIDES = GUIDE_RESOURCES.map((r) => ({ name: r.id, label: r.title }));

// where a result of each kind lives, when it isn't /kind/name
const RESULT_PATH: Partial<Record<Kind, string>> = {
  nature: '/guide/nature',
  guide: '/guide',
};

function ResultIcon({ result }: { result: Result }) {
  if (result.image) {
    return (
      <img
        src={result.image}
        alt=""
        className={cn(
          'size-11 shrink-0 object-contain',
          result.kind !== 'type' && '[image-rendering:pixelated]'
        )}
      />
    );
  }
  return (
    <span className="flex size-11 shrink-0 items-center justify-center text-pk-muted/70">
      {result.kind === 'move' || result.kind === 'ability' ? (
        <BoltIcon className="size-5" />
      ) : (
        <SearchIcon className="size-5" />
      )}
    </span>
  );
}

export default function SearchPalette() {
  const { isOpen, openSearch, closeSearch } = useSearch();
  const navigate = useNavigate();
  const [query, setQuery] = React.useState('');
  const [active, setActive] = React.useState(0);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const species = useApiQuery<NamedAPIResourceList>(speciesIndexPath, isOpen);
  const moves = useApiQuery<NamedAPIResourceList>(moveIndexPath, isOpen);
  const abilities = useApiQuery<NamedAPIResourceList>(abilityIndexPath, isOpen);
  const items = useApiQuery<NamedAPIResourceList>(itemIndexPath, isOpen);
  const berries = useApiQuery<NamedAPIResourceList>('berry?limit=100', isOpen);
  const natures = useApiQuery<NamedAPIResourceList>('nature?limit=30', isOpen);
  const locations = useApiQuery<NamedAPIResourceList>(
    'location?limit=2000',
    isOpen
  );
  const lists = [species, moves, abilities, items, berries, natures, locations];
  const loading = lists.some((list) => list.isLoading);
  const failed = lists.filter((list) => list.isError);

  // Ctrl/⌘ + K toggles; "/" opens when you're not typing somewhere
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing =
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
        target.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isOpen) closeSearch();
        else openSearch();
      } else if (event.key === '/' && !typing && !isOpen) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, openSearch, closeSearch]);

  useDialog(isOpen, closeSearch, overlayRef, inputRef);
  React.useEffect(() => {
    if (isOpen) return;
    setQuery('');
    setActive(0);
  }, [isOpen]);

  const speciesIds = React.useMemo(
    () =>
      new Map(
        species.data?.results.map((s) => [s.name, idFromUrl(s.url)]) ?? []
      ),
    [species.data]
  );

  const toResult = React.useCallback(
    (kind: Exclude<Kind, 'link'>, name: string): Result => ({
      kind,
      name,
      label:
        kind === 'game'
          ? versionGroupLabel(name)
          : kind === 'guide'
            ? (guideResource(name)?.title ?? getDisplayName(name))
            : getDisplayName(name),
      to: `${RESULT_PATH[kind] ?? `/${kind}`}/${name}`,
      image:
        kind === 'pokemon' && speciesIds.has(name)
          ? pokemonSpriteUrl(speciesIds.get(name)!)
          : kind === 'item'
            ? itemSpriteUrl(name)
            : kind === 'berry'
              ? itemSpriteUrl(`${name}-berry`)
              : kind === 'type'
                ? typeIconUrl(name)
                : undefined,
      hint:
        kind === 'pokemon' && speciesIds.has(name)
          ? formatDexNumber(speciesIds.get(name)!)
          : undefined,
    }),
    [speciesIds]
  );

  const results = React.useMemo<Result[]>(() => {
    const q = query.trim();
    if (!q) return QUICK_LINKS;
    const found: Result[] = [];
    const number = /^#?(\d+)$/.exec(q)?.[1];
    if (number && species.data) {
      const match = species.data.results.find(
        (s) => idFromUrl(s.url) === Number(number)
      );
      if (match) found.push(toResult('pokemon', match.name));
    }
    const add = (
      kind: Exclude<Kind, 'link'>,
      list: { name: string; label?: string }[],
      limit: number
    ) =>
      searchNames(q, list, limit).forEach((entry) => {
        if (!found.some((f) => f.kind === kind && f.name === entry.name)) {
          found.push(toResult(kind, entry.name));
        }
      });
    add('pokemon', species.data?.results ?? [], 8);
    add(
      'type',
      TYPES.filter((t) => rankMatch(q, t) !== Infinity).map((name) => ({
        name,
      })),
      3
    );
    add('move', moves.data?.results ?? [], 5);
    add('ability', abilities.data?.results ?? [], 4);
    add('item', items.data?.results ?? [], 5);
    add('berry', berries.data?.results ?? [], 3);
    add('location', locations.data?.results ?? [], 5);
    add('nature', natures.data?.results ?? [], 3);
    add('game', GAMES, 3);
    add('guide', GUIDES, 3);
    found.push(
      ...searchNames(
        q,
        QUICK_LINKS.filter((link) => !found.some((f) => f.to === link.to)),
        3
      )
    );
    // a section holding exactly what was typed goes first
    const exact = new Set(
      found.filter((f) => rankMatch(q, f.label) === 0).map((f) => f.kind)
    );
    return [
      ...found.filter((f) => exact.has(f.kind)),
      ...found.filter((f) => !exact.has(f.kind)),
    ];
  }, [
    query,
    species.data,
    moves.data,
    abilities.data,
    items.data,
    berries.data,
    locations.data,
    natures.data,
    toResult,
  ]);

  React.useEffect(() => setActive(0), [query]);

  React.useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function choose(result: Result) {
    closeSearch();
    navigate(result.to);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    // Enter and the arrows belong to an unfinished Japanese or Chinese word
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      choose(results[active]);
    }
  }

  if (!isOpen) return null;

  const hasQuery = query.trim().length > 0;

  // a portal, so everything else can be made inert behind it
  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[60] bg-pk-navy-deep/60 backdrop-blur-sm"
      onMouseDown={closeSearch}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-full flex-col bg-pk-cream sm:mx-auto sm:mt-[8vh] sm:h-auto sm:max-h-[78vh] sm:max-w-xl sm:overflow-hidden sm:rounded-xl sm:shadow-2xl"
      >
        <div className="on-dark flex items-center gap-2 border-b-4 border-pk-yellow bg-pk-navy p-3">
          <SearchIcon className="ml-1 size-6 shrink-0 text-white/70" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={results.length > 0}
            aria-autocomplete="list"
            placeholder="Search Pokémon, moves, items, places…"
            aria-label="Search"
            aria-controls="search-results"
            aria-activedescendant={
              results[active] ? `result-${active}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            className="h-12 min-w-0 flex-1 rounded-xl bg-white px-4 text-pk-ink placeholder:text-pk-muted focus:ring-3 focus:ring-pk-yellow focus:outline-none"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15"
          >
            <CloseIcon />
          </button>
        </div>

        {hasQuery && (loading || failed.length > 0 || !results.length) && (
          <div
            role="status"
            className="px-4 pt-4 text-center t-body text-pk-muted"
          >
            {loading ? (
              'Loading…'
            ) : failed.length > 0 ? (
              <>
                Some lists didn’t load, so results may be missing.{' '}
                <button
                  type="button"
                  onClick={() => failed.forEach((list) => void list.refetch())}
                  className="font-bold text-pk-navy underline underline-offset-2"
                >
                  Try again
                </button>
              </>
            ) : (
              <>Nothing found for “{query.trim()}”.</>
            )}
          </div>
        )}

        <ul
          id="search-results"
          ref={listRef}
          role="listbox"
          aria-label="Results"
          className="flex-1 overflow-y-auto overscroll-contain p-2"
        >
          {results.map((result, index) => {
            const showHeader =
              index === 0 || results[index - 1].kind !== result.kind;
            return (
              <React.Fragment key={`${result.kind}-${result.name}`}>
                {showHeader && (
                  <li
                    role="presentation"
                    className="px-2 pt-3 pb-1.5 t-label text-pk-muted"
                  >
                    {KIND_LABEL[result.kind]}
                  </li>
                )}
                <li
                  id={`result-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(result)}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1',
                    index === active ? 'bg-pk-yellow' : 'hover:bg-white'
                  )}
                >
                  <ResultIcon result={result} />
                  <span className="min-w-0 flex-1 truncate t-body font-bold">
                    {result.label}
                  </span>
                  {result.hint && (
                    <span className="t-small text-pk-navy/70">
                      {result.hint}
                    </span>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ul>

        <p className="hidden border-t border-pk-line bg-pk-paper px-4 py-2 t-small text-pk-muted sm:block">
          ↑ ↓ to move · Enter to open · Esc to close
        </p>
      </div>
    </div>,
    document.body
  );
}
