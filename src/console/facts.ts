import { useEffect, useMemo, useState } from 'react';
import { segment, useApiQuery } from '../api/pokeapi';
import {
  LEVEL,
  answerTo,
  battleStats,
  typeGaps,
  type Hit,
} from '../data/battle';
import type { GameIndex, GameMove, Mon } from '../data/decode';
import { useLearnsets } from '../data/load';
import { useGame } from '../Hooks/useGame';
import { defaultVersion } from '../Utils/games';
import { getDefaultVariety } from '../Utils/species';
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
  const variety = species && getDefaultVariety(species).pokemon.name;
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
  // by id: a regional Pokédex has copies with its own numbers
  game.places.find((place) => place.mons.some(({ id }) => id === mon.id));

/** The last moves it learns by level, as it would know them by then. */
export const knownMoves = (moves: GameMove[]) => moves.slice(-4).reverse();

/** What a team should watch for, as one plain sentence. */
export function warning(game: GameIndex, mons: Mon[]) {
  const [worst] = typeGaps(game, mons);
  const type = getDisplayName(worst.type);
  if (mons.length && worst.weak.length > worst.safe.length)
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

export interface Fight {
  foe: Mon;
  me: Mon | undefined;
  /** Its four best attacks, the best first */
  hits: Hit[];
  /** The one the cursor is on */
  hit: Hit | undefined;
  at: number;
  point: (index: number) => void;
  /** Sends out the next that could answer */
  swap: (() => void) | undefined;
  /** Uses a move, to see what is left of the other */
  attack: (index: number) => void;
  /** One was used, and what came of it is being told */
  used: boolean;
  /** Goes back to choosing */
  again: () => void;
  /** Health left on the other side, 0 to 1 */
  left: number;
  /** What the game would say */
  says: [string, string];
}

export function useFight(
  foe: Mon,
  fighters: { mon: Mon; moves?: string[] }[]
): Fight {
  const { game, selected, up } = useWorld();
  const { learnsets } = useLearnsets(selected);
  const [turn, setTurn] = useState({ who: 0, at: 0, used: false });
  const who = turn.who % (fighters.length || 1);
  const fighter = fighters[who] as (typeof fighters)[number] | undefined;
  const hits = useMemo(
    () =>
      fighter
        ? answerTo(game, fighter.mon, foe, {
            moves: fighter.moves,
            learnset: learnsets?.get(fighter.mon.id),
          })
            // of attacks it only might know, one of each type says more
            .filter(
              ({ move }, index, all) =>
                fighter.moves?.length ||
                all.findIndex((other) => other.move.type === move.type) ===
                  index
            )
            .slice(0, 4)
        : [],
    [game, fighter, foe, learnsets]
  );
  const at = Math.min(turn.at, Math.max(0, hits.length - 1));
  const hit = hits[at] as Hit | undefined;
  const name = fighter ? up(fighter.mon.name) : '';
  const known = hit && !hit.fixed;
  // of a set amount, only whether it does anything matters
  const effect =
    !hit || hit.fixed === 'set'
      ? ''
      : hit.effect > 1
        ? "It's super effective!"
        : !hit.effect
          ? `It doesn't affect ${up(foe.name)}.`
          : hit.effect < 1
            ? "It's not very effective."
            : hit.fixed
              ? ''
              : `It takes ${hit.low} to ${hit.high}%.`;
  return {
    foe,
    me: fighter?.mon,
    hits,
    hit,
    at,
    point: (index) =>
      index !== at && setTurn({ ...turn, at: index, used: false }),
    swap:
      fighters.length > 1
        ? () => setTurn({ who: who + 1, at: 0, used: false })
        : undefined,
    attack: (index) => setTurn({ ...turn, at: index, used: true }),
    used: turn.used && Boolean(hit),
    again: () => setTurn({ ...turn, used: false }),
    left: turn.used && known ? 1 - (hit.low + hit.high) / 200 : 1,
    says: !fighter
      ? [`Wild ${up(foe.name)} appeared!`, 'Your team is empty.']
      : !hit
        ? ['What will', `${name} do?`]
        : turn.used
          ? [`${name} used ${hit.move.name}!`, effect]
          : ['What will', `${name} do?`],
  };
}
