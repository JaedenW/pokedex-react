import { useSyncExternalStore } from 'react';

/*
  What a reader keeps: what they have caught in each game, a team for each, a
  pocket of Pokémon to compare and the last pages they opened. It stays in
  their browser and is never sent anywhere.
*/

export interface VisitedPage {
  to: string;
  label: string;
  /** A Pokémon to picture it with */
  mon?: number;
}
export interface Journal {
  /** Species ids, by game */
  caught: Record<string, number[]>;
  /** As a link holds it: "garchomp~earthquake,lucario" */
  team: Record<string, string>;
  pocket: string[];
  recent: VisitedPage[];
}

export const POCKET = 4;
const RECENT = 6;
const KEY = 'pokedex.journal';
export const EMPTY: Journal = { caught: {}, team: {}, pocket: [], recent: [] };

type Change =
  | { do: 'catch'; game: string; ids: number[]; on: boolean }
  | { do: 'team'; game: string; team: string }
  | { do: 'pocket'; slug: string }
  | { do: 'empty' }
  | { do: 'visit'; page: VisitedPage };

export function reduce(journal: Journal, change: Change): Journal {
  switch (change.do) {
    case 'catch': {
      const ids = new Set(journal.caught[change.game]);
      for (const id of change.ids) {
        if (change.on) ids.add(id);
        else ids.delete(id);
      }
      return {
        ...journal,
        caught: { ...journal.caught, [change.game]: [...ids] },
      };
    }
    case 'team':
      return {
        ...journal,
        team: { ...journal.team, [change.game]: change.team },
      };
    case 'pocket':
      return {
        ...journal,
        pocket: journal.pocket.includes(change.slug)
          ? journal.pocket.filter((slug) => slug !== change.slug)
          : [...journal.pocket, change.slug].slice(-POCKET),
      };
    case 'empty':
      return { ...journal, pocket: [] };
    case 'visit':
      return {
        ...journal,
        recent: [
          change.page,
          ...journal.recent.filter((page) => page.to !== change.page.to),
        ].slice(0, RECENT),
      };
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const entriesOf = (value: unknown) =>
  isRecord(value) ? Object.entries(value) : [];
const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

/** Reads what storage holds, leaving out anything that isn't as it should be. */
export function cleanJournal(value: unknown): Journal {
  const read = isRecord(value) ? value : {};
  return {
    caught: Object.fromEntries(
      entriesOf(read.caught).flatMap(([game, ids]) =>
        Array.isArray(ids)
          ? [[game, ids.filter((id): id is number => Number.isInteger(id))]]
          : []
      )
    ),
    team: Object.fromEntries(
      entriesOf(read.team).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    ),
    pocket: listOf(read.pocket)
      .filter((slug): slug is string => typeof slug === 'string')
      .slice(-POCKET),
    recent: listOf(read.recent)
      .flatMap((page): VisitedPage[] => {
        if (!isRecord(page)) return [];
        const { to, label, mon } = page;
        if (typeof to !== 'string' || !/^\/(?!\/)/.test(to)) return [];
        if (typeof label !== 'string') return [];
        return [{ to, label, ...(typeof mon === 'number' && { mon }) }];
      })
      .slice(0, RECENT),
  };
}

/* ---------- the copy in use ---------- */

function load() {
  try {
    return cleanJournal(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return EMPTY; // storage can be blocked, or hold something else
  }
}

let journal: Journal | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
const current = () => (journal ??= load());

/** What is kept now, for changes that build on it. */
export const currentJournal = () => current();

export function change(what: Change) {
  // another tab may have written since
  const next = reduce(load(), what);
  journal = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // it lasts until the tab is closed
    journal = reduce(current(), what);
  }
  tell();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key !== KEY && event.key !== null) return;
    journal = load();
    tell();
  }
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const useJournal = () =>
  useSyncExternalStore(subscribe, current, () => EMPTY);
