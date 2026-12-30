import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { apiQuery, segment } from '../api/pokeapi';
import type { VersionGroup } from '../types/pokeapi';
import { DEFAULT_DEX, dexHref } from './dex';
import { versionGroupLabel } from './text';

/**
 * The game and Pokédex everything else is read through. It lives for the
 * browser session (sessionStorage) and is not tied to any one page.
 */
interface Selection {
  /** A version group such as "diamond-pearl", or null for no particular game */
  game: string | null;
  dex: string;
}

const STORAGE_KEY = 'pokedex.selection';
const DEX_PATH = /^\/dex\/([^/]+)/;

function load(): Selection {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    if (stored && typeof stored.dex === 'string') {
      return {
        game: typeof stored.game === 'string' ? stored.game : null,
        dex: stored.dex,
      };
    }
  } catch {
    // storage can be unavailable or hold junk; start fresh
  }
  return { game: null, dex: DEFAULT_DEX };
}

interface SelectionContextValue extends Selection {
  /** The game being switched to, until everything has followed; else `game` */
  shownGame: string | null;
  /** Whether a choice is still loading */
  pending: boolean;
  /** Why the last choice didn't work, for the notice in the app shell */
  problem: string | null;
  dismissProblem: () => void;
  /** Pick a game, moving to its main Pokédex (or National when it has none) */
  chooseGame: (game: string | null, dex?: string) => Promise<void>;
  chooseDex: (dex: string) => void;
  /** Make a Pokédex that has loaded from a link the selected one */
  adoptDex: (dex: string) => void;
  selectorOpen: boolean;
  openSelector: () => void;
  closeSelector: () => void;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(load);
  const [selectorOpen, setSelectorOpen] = useState(false);
  // undefined while nothing is being switched to; null means "all games"
  const [wanted, setWanted] = useState<string | null>();
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    setWanted(undefined);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // the selection simply won't outlive a reload
    }
  }, [selection]);

  const latestChoice = useRef(0);
  const current = useRef(selection);
  useEffect(() => {
    current.current = selection;
  }, [selection]);

  // Back, or a link, leaves the dialog behind; following a choice made in it
  // doesn't
  const followedTo = useRef<string>(undefined);
  useEffect(() => {
    if (followedTo.current !== pathname) setSelectorOpen(false);
    followedTo.current = undefined;
  }, [pathname]);

  const adoptDex = useCallback(
    (dex: string) =>
      setSelection((previous) =>
        previous.dex === dex ? previous : { ...previous, dex }
      ),
    []
  );

  /*
    A transition, so the page stays up, scrolled and focused where it was,
    until what it shows for the new choice has loaded. Pages that put the
    choice in their address follow it.
  */
  const apply = useCallback(
    (next: Selection) => {
      startTransition(() => {
        current.current = next;
        setSelection(next);
        // the live address: React Router's location lags behind quick edits
        const { pathname: path, search } = window.location;
        const openDex = DEX_PATH.exec(path)?.[1];
        if (openDex) {
          if (openDex === next.dex) return;
          followedTo.current = dexHref(next.dex);
          navigate({ pathname: dexHref(next.dex), search });
        } else if (/^\/team\/?$/.test(path)) {
          const params = new URLSearchParams(search);
          if (next.game) params.set('game', next.game);
          else params.delete('game');
          navigate(
            { pathname: path, search: params.toString() },
            { replace: true }
          );
        }
      });
    },
    [navigate]
  );

  const chooseGame = useCallback(
    async (game: string | null, dex?: string) => {
      const choice = ++latestChoice.current;
      setProblem(null);
      setWanted(game);
      let nextDex = dex ?? DEFAULT_DEX;
      if (game && !dex) {
        try {
          const group = await queryClient.fetchQuery(
            apiQuery<VersionGroup>(`version-group/${segment(game)}`)
          );
          nextDex = group.pokedexes[0]?.name ?? DEFAULT_DEX;
        } catch {
          // a game that can't be loaded must not become the selection
          if (choice !== latestChoice.current) return;
          setWanted(undefined);
          setProblem(
            `${versionGroupLabel(game)} couldn’t be loaded, so the game hasn’t changed.`
          );
          return;
        }
      }
      if (choice !== latestChoice.current) return; // a newer choice won
      // choosing the same game again, as opening a team link does, keeps the
      // Pokédex being browsed
      if (!dex && game === current.current.game) nextDex = current.current.dex;
      apply({ game, dex: nextDex });
    },
    [apply, queryClient]
  );

  const value = useMemo<SelectionContextValue>(
    () => ({
      ...selection,
      shownGame: wanted === undefined ? selection.game : wanted,
      pending: isPending || wanted !== undefined,
      problem,
      dismissProblem: () => setProblem(null),
      chooseGame,
      chooseDex: (dex) => {
        latestChoice.current++; // a game still loading must not undo this
        setWanted(undefined);
        apply({ ...current.current, dex });
      },
      adoptDex,
      selectorOpen,
      openSelector: () => setSelectorOpen(true),
      closeSelector: () => setSelectorOpen(false),
    }),
    [
      selection,
      wanted,
      isPending,
      problem,
      selectorOpen,
      chooseGame,
      apply,
      adoptDex,
    ]
  );

  return (
    <SelectionContext.Provider value={value}>
      {children}
    </SelectionContext.Provider>
  );
}

export function useSelection() {
  const context = useContext(SelectionContext);
  if (!context) {
    throw new Error('useSelection must be used inside <SelectionProvider>');
  }
  return context;
}

/**
 * The Pokédex being browsed: the one in the address on a /dex page, otherwise
 * the selected one.
 */
export function useDexName() {
  const { pathname } = useLocation();
  const { dex } = useSelection();
  return DEX_PATH.exec(pathname)?.[1] ?? dex;
}
