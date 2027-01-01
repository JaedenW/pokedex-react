import type { Generation, NamedAPIResource } from '../types/pokeapi';

// The newest main-series game that has full data; used when no game is chosen
export const DEFAULT_GAME = 'scarlet-violet';

// PokeAPI records no learnsets for DLC: they are the base game's
const BASE_GAMES: Record<string, string> = {
  'the-isle-of-armor': 'sword-shield',
  'the-crown-tundra': 'sword-shield',
  'the-teal-mask': 'scarlet-violet',
  'the-indigo-disk': 'scarlet-violet',
  'mega-dimension': 'legends-za',
};

/** The game a DLC belongs to, or the game itself. */
export const baseGame = (game: string) =>
  Object.hasOwn(BASE_GAMES, game) ? BASE_GAMES[game] : game;

/** "generation-viii" -> 8 */
export function generationNumber(name: string) {
  const numeral = name.split('-')[1]?.toUpperCase() ?? '';
  const values: Record<string, number> = { I: 1, V: 5, X: 10 };
  let total = 0;
  for (let i = 0; i < numeral.length; i++) {
    const value = values[numeral[i]] ?? 0;
    const next = values[numeral[i + 1]] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

/**
 * Which of a thing's versions to show first: one of the wanted groups of
 * versions, tried in order, or else the latest. `matches` is false when that
 * is not a version of the game that was asked for.
 */
export function defaultVersion(available: string[], wanted: string[][]) {
  for (const versions of wanted) {
    const version = available.findLast((name) => versions.includes(name));
    if (version) return { version, matches: true };
  }
  return { version: available.at(-1), matches: !wanted.flat().length };
}

// alternate forms, and entries no main game uses, have ids from here on
export const FIRST_FORM_ID = 10000;

/** What a generation added, without entries no main game uses. */
export function newIn(generation: Generation) {
  const real = (list: NamedAPIResource[]) =>
    list.filter(
      ({ name, url }) =>
        name !== 'unknown' &&
        Number(url.split('/').filter(Boolean).at(-1)) < FIRST_FORM_ID
    );
  return {
    moves: real(generation.moves),
    abilities: real(generation.abilities),
    types: real(generation.types),
  };
}
