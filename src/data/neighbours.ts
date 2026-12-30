import type { GameIndex, Mon } from './decode';

/** The Pokémon either side of one in the game's Pokédex, or the National one. */
export function neighbours(game: GameIndex, slug: string) {
  const listed = game.roster.some((mon) => mon.slug === slug);
  const list = listed ? game.roster : game.mons;
  const at = list.findIndex((mon) => mon.slug === slug);
  return {
    prev: list[at - 1] as Mon | undefined,
    next: at < 0 ? undefined : (list[at + 1] as Mon | undefined),
  };
}
