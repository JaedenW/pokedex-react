import type { NamedAPIResource } from '../types/pokeapi';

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
export const baseGame = (game: string) => BASE_GAMES[game] ?? game;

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

export const resourceNames = (resources: NamedAPIResource[]) =>
  resources.map((resource) => resource.name);
