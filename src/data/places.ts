import type { GameIndex, Mon, Place } from './decode';

export interface Spot {
  place: Place;
  /** From the game's Pokédex */
  all: Mon[];
  left: Mon[];
}

/** Where a game's Pokémon live, the place with most left to catch first. */
export function spotsOf(game: GameIndex, caught: Set<number>): Spot[] {
  const wanted = new Set(game.roster.map((mon) => mon.id));
  return game.places
    .map((place) => {
      const all = place.mons.filter((mon) => wanted.has(mon.id));
      return { place, all, left: all.filter((mon) => !caught.has(mon.id)) };
    })
    .filter(({ all }) => all.length)
    .sort(
      (a, b) =>
        b.left.length - a.left.length ||
        a.place.name.localeCompare(b.place.name, 'en', { numeric: true })
    );
}

/** Pokémon next in line from ones already caught, for games without places. */
export const nextInLine = (game: GameIndex, caught: Set<number>) =>
  game.roster.filter((mon) => !caught.has(mon.id) && caught.has(mon.from));
