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
import { apiQuery, segment } from '../api/pokeapi';
import { fetchGame } from '../data/load';
import type { VersionGroup } from '../types/pokeapi';
import { readSelection, type Selection } from './storedSelection';
import { versionGroupLabel } from './text';

const STORAGE_KEY = 'pokedex.selection';

// Each tab keeps its own game through a reload; a new one starts with whichever
// was used last
export function loadSelection() {
  try {
    return readSelection(
      sessionStorage.getItem(STORAGE_KEY),
      localStorage.getItem(STORAGE_KEY)
    );
  } catch {
    return readSelection(); // storage can be unavailable
  }
}

interface SelectionContextValue extends Selection {
  /** The game being switched to, until everything has followed; else `game` */
  shownGame: string | null;
  /** Whether a choice is still loading */
  pending: boolean;
  /** Why the last choice didn't work, for the notice in the app shell */
  problem: string | null;
  dismissProblem: () => void;
  /** Says whether the game was changed */
  chooseGame: (game: string | null) => Promise<boolean>;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(loadSelection);
  // undefined while nothing is being switched to; null means "all games"
  const [wanted, setWanted] = useState<string | null>();
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const queryClient = useQueryClient();

  useEffect(() => {
    setWanted(undefined);
    try {
      const stored = JSON.stringify(selection);
      sessionStorage.setItem(STORAGE_KEY, stored);
      localStorage.setItem(STORAGE_KEY, stored);
    } catch {
      // the selection simply won't outlive a reload
    }
  }, [selection]);

  const latestChoice = useRef(0);
  const chooseGame = useCallback(
    async (game: string | null) => {
      const choice = ++latestChoice.current;
      setProblem(null);
      setWanted(game);
      try {
        await Promise.all([
          fetchGame(queryClient, game),
          game &&
            queryClient.fetchQuery(
              apiQuery<VersionGroup>(`version-group/${segment(game)}`)
            ),
        ]);
      } catch {
        // a game that can't be loaded must not become the selection
        if (choice !== latestChoice.current) return false;
        setWanted(undefined);
        setProblem(
          `${game ? versionGroupLabel(game) : 'All games'} couldn’t be loaded, so the game hasn’t changed.`
        );
        return false;
      }
      if (choice !== latestChoice.current) return false; // a newer choice won
      // a transition, so the page stays up, scrolled and focused where it was,
      // until what it shows for the new game has loaded
      startTransition(() => {
        setSelection((previous) =>
          previous.game === game ? previous : { game }
        );
        // in step with it, or the old game would show again in between
        setWanted((name) => (name === game ? undefined : name));
      });
      return true;
    },
    [queryClient]
  );

  const value = useMemo<SelectionContextValue>(
    () => ({
      ...selection,
      shownGame: wanted === undefined ? selection.game : wanted,
      pending: isPending || wanted !== undefined,
      problem,
      dismissProblem: () => setProblem(null),
      chooseGame,
    }),
    [selection, wanted, isPending, problem, chooseGame]
  );

  return <SelectionContext value={value}>{children}</SelectionContext>;
}

export function useSelection() {
  const context = useContext(SelectionContext);
  if (!context) {
    throw new Error('useSelection must be used inside <SelectionProvider>');
  }
  return context;
}
