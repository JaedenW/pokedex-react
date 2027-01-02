import { getDisplayName } from '../Utils/text';
import { useMemo } from 'react';
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
  type QueryClient,
} from '@tanstack/react-query';
import { fetchJson } from '../Utils/fetchJson';
import { baseGame } from '../Utils/games';
import {
  decodeGame,
  decodeLearnsets,
  type Core,
  type GameIndex,
  type Learnsets,
  type RawGame,
  type RawLearnsets,
} from './decode';

/*
  The files written by scripts/build-index.mjs. Each is fetched once, when
  something first needs it, and decoded once for everything that reads it.
*/

const files = import.meta.glob<string>('./index/**/*.json', {
  query: '?url',
  import: 'default',
  eager: true,
});

const fileQuery = <T>(name: string) =>
  queryOptions({
    queryKey: ['index', name],
    queryFn: () => fetchJson<T>(files[`./index/${name}.json`]),
    staleTime: Infinity,
    gcTime: Infinity,
  });

const has = (name: string) => `./index/${name}.json` in files;
/** With no game chosen, everything from every game. */
const gameFile = (game: string | null) =>
  game && has(`games/${game}`) ? `games/${game}` : 'games/all';
const learnFile = (game: string | null) => {
  const name = `learn/${game ? baseGame(game) : ''}`;
  return has(name) ? name : null;
};

export interface More {
  categories: string[];
  items: [
    slug: string,
    name: string,
    category: number,
    cost: number,
    /** A bit for each generation it is in, or 0 where that isn't known */
    generations: number,
  ][];
  natures: [slug: string, up: number, down: number][];
  abilityText: Record<string, string>;
}
export type Dexes = Record<
  string,
  { region: string | null; entries: number[] }
>;

/** Whether an item is in a game; every one is in all of them together. */
export const hasItem = (
  game: { name: string | null; generation: number },
  generations: number
) =>
  !game.name || !generations || Boolean(generations & (1 << game.generation));

export const useCore = () => useSuspenseQuery(fileQuery<Core>('core')).data;
/** The rest, without the gaps PokeAPI has in its items: no name, or listed twice. */
const named = (more: More): More => {
  const slugs = new Set<string>();
  return {
    ...more,
    items: more.items.flatMap(([slug, name, ...rest]) => {
      if (slugs.has(slug)) return [];
      slugs.add(slug);
      return [[slug, name || getDisplayName(slug), ...rest]];
    }),
  };
};
const moreQuery = { ...fileQuery<More>('more'), select: named };
export const useMore = () => useSuspenseQuery(moreQuery).data;
/** The same without waiting for it. */
export const usePeekMore = () => useQuery(moreQuery).data;
/** One regional Pokédex by name, fetched only when a page is about one. */
export function useOneDex(name: string | undefined) {
  const { data } = useSuspenseQuery({
    ...fileQuery<Dexes>('dexes'),
    ...(!name && { queryKey: ['index', 'no dexes'], initialData: {} }),
  });
  return name && Object.hasOwn(data, name) ? data[name] : undefined;
}

// one decoded copy per file, whichever component asks first
const decoded = new WeakMap<RawGame, GameIndex>();
export function useGameIndex(game: string | null): GameIndex {
  const core = useCore();
  const raw = useSuspenseQuery(fileQuery<RawGame>(gameFile(game))).data;
  return useMemo(() => {
    let index = decoded.get(raw);
    if (!index)
      decoded.set(
        raw,
        (index = decodeGame(
          core,
          raw,
          game && has(`games/${game}`) ? game : null
        ))
      );
    return index;
  }, [core, raw, game]);
}

/** The same without waiting for it, for the bars around the page. */
export function usePeekGame(game: string | null): GameIndex | undefined {
  const core = useQuery(fileQuery<Core>('core')).data;
  const raw = useQuery(fileQuery<RawGame>(gameFile(game))).data;
  return useMemo(() => {
    if (!core || !raw) return undefined;
    let index = decoded.get(raw);
    if (!index)
      decoded.set(
        raw,
        (index = decodeGame(
          core,
          raw,
          game && has(`games/${game}`) ? game : null
        ))
      );
    return index;
  }, [core, raw, game]);
}

/** Resolves once a game can be shown. */
export const fetchGame = (client: QueryClient, game: string | null) =>
  Promise.all([
    client.fetchQuery(fileQuery('core')),
    client.fetchQuery(fileQuery(gameFile(game))),
  ]);

const learnt = new WeakMap<RawLearnsets, Learnsets>();
const decodeOnce = (raw: RawLearnsets) => {
  let sets = learnt.get(raw);
  if (!sets) learnt.set(raw, (sets = decodeLearnsets(raw)));
  return sets;
};
/** What everything learns in a game; undefined until it has loaded. */
export function useLearnsets(game: string | null, wanted = true) {
  const file = learnFile(game);
  const { data, isError } = useQuery({
    ...fileQuery<RawLearnsets>(file ?? 'none'),
    enabled: wanted && file !== null,
  });
  return {
    learnsets: useMemo(() => data && decodeOnce(data), [data]),
    /** This game's moves aren't recorded, or couldn't be fetched */
    missing: file === null || isError,
    failed: isError,
  };
}

/** Starts on the files every page needs, before anything is drawn. */
export function preloadIndex(client: QueryClient, game: string | null) {
  void client.prefetchQuery(fileQuery('core'));
  void client.prefetchQuery(fileQuery(gameFile(game)));
}
