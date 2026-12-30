import { useSyncExternalStore } from 'react';

/*
  The team a reader has for each game, as a link holds it:
  "garchomp~earthquake,lucario". It stays in their browser and is never sent
  anywhere.
*/
export type Teams = Record<string, string>;

// kept under the name it has always had, so no team is lost
const KEY = 'pokedex.journal';
const NONE: Teams = {};

/** Reads what storage holds, leaving out anything that isn't as it should be. */
export function cleanTeams(value: unknown): Teams {
  const team = (value as { team?: unknown } | null)?.team;
  if (typeof team !== 'object' || team === null) return NONE;
  return Object.fromEntries(
    Object.entries(team).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  );
}

function load() {
  try {
    return cleanTeams(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return NONE; // storage can be blocked, or hold something else
  }
}

let teams: Teams | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
const current = () => (teams ??= load());

/** A game's team now, for changes that build on it. */
export const currentTeam = (game: string): string | null =>
  current()[game] ?? null;

export function saveTeam(game: string, team: string) {
  const mine = current();
  // another tab may have written since
  teams = { ...load(), [game]: team };
  try {
    localStorage.setItem(KEY, JSON.stringify({ team: teams }));
  } catch {
    // it lasts until the tab is closed
    teams = { ...mine, [game]: team };
  }
  tell();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key !== KEY && event.key !== null) return;
    teams = load();
    tell();
  }
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const useTeams = () =>
  useSyncExternalStore(subscribe, current, () => NONE);
