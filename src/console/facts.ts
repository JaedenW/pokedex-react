import { useEffect, useMemo, useState } from 'react';
import { segment, useApiQuery } from '../api/pokeapi';
import { LEVEL, battleStats, typeGaps } from '../data/battle';
import {
  placesOf,
  type GameIndex,
  type GameMove,
  type Mon,
} from '../data/decode';
import { useLearnsets } from '../data/load';
import { useGame } from '../Hooks/useGame';
import { defaultVersion } from '../Utils/games';
import { varietyOf } from '../Utils/species';
import { english, englishFlavorText, getDisplayName } from '../Utils/text';
import type { Pokemon, PokemonSpecies } from '../types/pokeapi';
import { useWorld } from './draw';

/** What the screens say, worked out from the game's own numbers. */

/** A value once it has stopped changing, so passing over a list is free. */
function useSettled<T>(value: T, wait = 220) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}

export interface Entry {
  /** "Mach" */
  kind: string;
  text: string;
  height: string;
  weight: string;
}
const BLANK: Entry = { kind: '', text: '', height: '', weight: '' };

/** A Pokémon's Pokédex entry, blank until it has come. */
export function useEntry(mon: Mon | undefined): Entry {
  const slug = useSettled(mon?.slug);
  const { wantedVersions } = useGame();
  const species = useApiQuery<PokemonSpecies>(
    `pokemon-species/${segment(slug ?? '')}`,
    Boolean(slug)
  ).data;
  const variety = species && varietyOf(species, mon?.form ?? 0).pokemon.name;
  const pokemon = useApiQuery<Pokemon>(
    `pokemon/${segment(variety ?? '')}`,
    Boolean(variety)
  ).data;
  if (!species || !mon || species.name !== mon.slug) return BLANK;
  const texts = englishFlavorText(species.flavor_text_entries);
  const { version } = defaultVersion(
    texts.flatMap((entry) => entry.version?.name ?? []),
    wantedVersions
  );
  const inches = Math.round((pokemon?.height ?? 0) * 3.93701);
  return {
    kind: english(species.genera)[0]?.genus.replace(/\s*Pokémon$/, '') ?? '',
    text:
      texts.find((entry) => entry.version?.name === version)?.flavor_text ?? '',
    height: pokemon
      ? `${Math.floor(inches / 12)}'${String(inches % 12).padStart(2, '0')}"`
      : '',
    weight: pokemon ? `${(pokemon.weight * 0.220462).toFixed(1)} lbs.` : '',
  };
}

/** How a hit reads where there is no share of health to give. */
export const AMOUNT = { set: 'a set amount', varies: 'a varying amount' };

/** Level 50 with average luck, as every estimate here is. */
export const levelled = (game: GameIndex, mon: Mon) => ({
  level: LEVEL,
  hp: battleStats(mon.stats, game.generation)[0],
});

/** The move it learns last, and how many it learns, by level. */
export function useLevelMoves(
  mon: Mon | undefined,
  upTo = Infinity
): GameMove[] {
  const { game, selected } = useWorld();
  const { learnsets } = useLearnsets(selected);
  return useMemo(
    () =>
      [...(learnsets?.get(mon?.id ?? 0)?.level ?? [])]
        .filter(([, level]) => level <= upTo)
        .sort((a, b) => a[1] - b[1])
        .flatMap(([id]) => game.move.get(id) ?? []),
    [learnsets, game, mon, upTo]
  );
}

/** The types that hit it hardest: "4× from Ice" */
export function weaknesses(game: GameIndex, mon: Mon) {
  return game.types
    .map((type) => ({ type, by: game.taken(type, mon) }))
    .filter(({ by }) => by > 1)
    .sort((a, b) => b.by - a.by);
}

export const placeOf = (game: GameIndex, mon: Mon) =>
  placesOf(game, mon).wild.at(0);

/** The last moves it learns by level, as it would know them by then. */
export const knownMoves = (moves: GameMove[]) => moves.slice(-4).reverse();

/** What a team should watch for, as one plain sentence. */
export function warning(game: GameIndex, mons: Mon[]) {
  if (!mons.length) return 'Nobody is with you yet.';
  const [worst] = typeGaps(game, mons);
  const type = getDisplayName(worst.type);
  // as the team's own page judges it
  if (mons.length > 2 && worst.weak.length - worst.safe.length < 2)
    return 'No gaps to worry about.';
  if (worst.weak.length > worst.safe.length)
    return `${worst.weak.length} of ${mons.length} ${worst.weak.length === 1 ? 'is' : 'are'} weak to ${type}.`;
  return 'No type has the upper hand.';
}

/** For each type that troubles a team, who it hits hardest. */
export const troubles = (game: GameIndex, mons: Mon[]) =>
  typeGaps(game, mons)
    .filter(({ weak }) => weak.length)
    .map(({ type, weak }) => ({
      type,
      mon: weak.toSorted(
        (a, b) => game.taken(type, b) - game.taken(type, a)
      )[0],
    }))
    .map((one) => ({ ...one, by: game.taken(one.type, one.mon) }));

export type { Fight } from '../Hooks/useFight';
