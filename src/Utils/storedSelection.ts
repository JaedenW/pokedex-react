import { VERSION_GROUP_LABELS } from './text';

/**
 * The game everything else is read through. It is remembered between visits and
 * is not tied to any one page.
 */
export interface Selection {
  /** A version group such as "diamond-pearl", or null for no particular game */
  game: string | null;
}

/** The first stored selection that makes sense, or every game. */
export function readSelection(...sources: (string | null)[]): Selection {
  for (const source of sources) {
    try {
      const stored = JSON.parse(source ?? 'null');
      if (stored && typeof stored === 'object' && 'game' in stored) {
        const { game } = stored;
        // one that isn't a game any more is no choice at all
        if (game === null || Object.hasOwn(VERSION_GROUP_LABELS, game)) {
          return { game };
        }
      }
    } catch {
      // junk; try the next
    }
  }
  return { game: null };
}
