import { DEFAULT_DEX } from './dex';

/**
 * The game and Pokédex everything else is read through. It is remembered
 * between visits and is not tied to any one page.
 */
export interface Selection {
  /** A version group such as "diamond-pearl", or null for no particular game */
  game: string | null;
  dex: string;
}

/** The first stored selection that makes sense, or the National Pokédex. */
export function readSelection(...sources: (string | null)[]): Selection {
  for (const source of sources) {
    try {
      const stored = JSON.parse(source ?? 'null');
      if (stored && typeof stored.dex === 'string') {
        return {
          game: typeof stored.game === 'string' ? stored.game : null,
          dex: stored.dex,
        };
      }
    } catch {
      // junk; try the next
    }
  }
  return { game: null, dex: DEFAULT_DEX };
}
