import type {
  Ability,
  FlavorTextEntry,
  MoveMeta,
  Move,
  NamedAPIResource,
  PastMoveValues,
  Pokemon,
  PokemonAbility,
  PokemonStat,
} from '../types/pokeapi';
import { formGeneration, formRegion } from './forms';
import { baseGame, generationNumber } from './games';
import { compareVersionGroups, englishEffect, englishFlavorText } from './text';

/*
  PokeAPI records history two ways. Moves list their old values against the
  version group that changed them, so an entry applies to games BEFORE it.
  Pokémon list theirs against the last generation they applied in, so an entry
  applies UP TO AND INCLUDING it.
*/

export interface MoveValues {
  power: number | null;
  accuracy: number | null;
  pp: number | null;
  effect_chance: number | null;
  type: NamedAPIResource;
}

/** The changes that came after a game, the first of them first. */
const laterThan = <T extends { version_group: NamedAPIResource }>(
  changes: T[] | undefined,
  game: string
) =>
  (changes ?? [])
    .filter((past) => compareVersionGroups(past.version_group.name, game) > 0)
    .sort((a, b) =>
      compareVersionGroups(a.version_group.name, b.version_group.name)
    );

/** The words a game itself has for something, or else the newest. */
const wordsIn = (entries: FlavorTextEntry[], game: string | null) => {
  const all = englishFlavorText(entries);
  const own = game ? [game, baseGame(game)] : [];
  return (
    all.findLast((e) => own.includes(e.version_group?.name ?? '')) ?? all.at(-1)
  )?.flavor_text;
};

/** What a move did in a game, in a line and in full. */
export function moveEffectIn(move: Move, game: string | null) {
  const then = (game ? laterThan(move.past_values, game) : [])
    .map((past) => englishEffect(past.effect_entries))
    .find(Boolean);
  const effect = then ?? englishEffect(move.effect_entries);
  const words = effect ? undefined : wordsIn(move.flavor_text_entries, game);
  return {
    short: effect?.short_effect || effect?.effect || words,
    full: effect?.effect || words,
  };
}

/** The same for an ability, whose older texts come only in full. */
export function abilityEffectIn(ability: Ability, game: string | null) {
  const then = (game ? laterThan(ability.effect_changes, game) : [])
    .map((change) => englishEffect(change.effect_entries)?.effect)
    .find(Boolean);
  if (then) {
    return { short: then.split(/(?<=[a-z%]{2}\.)\s+(?=[A-Z])/)[0], full: then };
  }
  const effect = englishEffect(ability.effect_entries);
  const words = effect ? undefined : wordsIn(ability.flavor_text_entries, game);
  return {
    short: effect?.short_effect || effect?.effect || words,
    full: effect?.effect || words,
  };
}

// PokeAPI gives some moves without a set power 0 rather than null
const powerOf = (power: number | null) => power || null;

/** A move's numbers as they were in a game. */
export function moveValuesIn(move: Move, game: string | null): MoveValues {
  const values: MoveValues = {
    power: powerOf(move.power),
    accuracy: move.accuracy,
    pp: move.pp,
    effect_chance: move.effect_chance,
    type: move.type,
  };
  if (!game) return values;

  const later = laterThan(move.past_values, game);
  // each field comes from the first later change that touched it
  const first = <K extends keyof PastMoveValues>(key: K) =>
    later.find((past) => past[key] !== null)?.[key];

  return {
    power: powerOf(first('power') ?? values.power),
    accuracy: first('accuracy') ?? values.accuracy,
    pp: first('pp') ?? values.pp,
    effect_chance: first('effect_chance') ?? values.effect_chance,
    type: first('type') ?? values.type,
  };
}

/** Every change to a move, oldest first, as "before this game" rows. */
export function moveHistory(move: Move) {
  return (move.past_values ?? [])
    .map((row) => ({
      ...row,
      power: powerOf(row.power),
      effect: englishEffect(row.effect_entries)?.effect,
    }))
    .filter(
      (row) =>
        row.effect ||
        row.type ||
        [row.power, row.accuracy, row.pp, row.effect_chance].some(
          (value) => value !== null
        )
    )
    .sort((a, b) =>
      compareVersionGroups(a.version_group.name, b.version_group.name)
    );
}

/**
 * What a Pokémon can know in a game, counting moves its earlier stages learn.
 * Takes the Pokémon followed by those stages.
 */
export function learnsetIn(line: Pokemon[], game: string) {
  const [own, ...earlier] = line.map((p) => movesLearnableIn(p, game));
  if (!own?.size) return new Set<string>();
  return new Set([...own, ...earlier.flatMap((moves) => [...moves])]);
}

const CHANCES = ['ailment_chance', 'flinch_chance', 'stat_chance'] as const;

/** A move's details with the chance of its effect as it was in a game. */
export function metaIn(
  meta: MoveMeta | null,
  current: number | null,
  then: number | null
): MoveMeta | null {
  if (!meta || current === then || !then) return meta;
  const old = { ...meta };
  for (const key of CHANCES) if (meta[key] === current) old[key] = then;
  return old;
}

/**
 * Whether a Pokémon has a learnset in a game. Regional Pokédexes leave out
 * Pokémon the game still has, such as Charizard in Platinum.
 */
export const learnsMovesIn = (pokemon: Pokemon, game: string) =>
  movesLearnableIn(pokemon, game).size > 0;

/** The moves a Pokémon can learn in a game, by any method. */
export function movesLearnableIn(pokemon: Pokemon, game: string) {
  const games = [game, baseGame(game)];
  return new Set(
    pokemon.moves
      .filter((move) =>
        move.version_group_details.some((d) =>
          games.includes(d.version_group.name)
        )
      )
      .map((move) => move.move.name)
  );
}

const WITH_MEGAS = new Set([
  'x-y',
  'omega-ruby-alpha-sapphire',
  'sun-moon',
  'ultra-sun-ultra-moon',
  'lets-go-pikachu-lets-go-eevee',
  'legends-za',
  'champions',
]);

/** Whether a Pokémon, or one of its forms, is in a game. */
export function isInGame(
  pokemon: Pokemon,
  /** The generation its species arrived in */
  introduced: number,
  {
    game,
    generation,
    roster,
  }: { game: string; generation: number; roster: Set<string> | null }
) {
  const base = baseGame(game);
  if (pokemon.name.endsWith('-gmax')) return base === 'sword-shield';
  if (/-mega(-|$)/.test(pokemon.name) && !WITH_MEGAS.has(base)) return false;
  if (learnsMovesIn(pokemon, game)) return true;
  if (!pokemon.is_default) {
    // one with moves of its own, and none here, isn't here
    if (pokemon.moves.length && !/-mega(-|$)/.test(pokemon.name)) return false;
    if (generation < formGeneration(pokemon.id)) return false;
    // regional forms are Pokémon of their own, listed under one name
    if (formRegion(pokemon.name)) return false;
  }
  return roster ? roster.has(pokemon.species.name) : introduced <= generation;
}

// before Gen 4 a damaging move was physical or special by its type alone
export const SPECIAL_TYPES = new Set([
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'psychic',
  'dragon',
  'dark',
]);

/** A move's damage class in a generation, given its type in that game. */
export function damageClassIn(
  move: Move,
  type: string,
  generation: number | null
): string {
  const current = move.damage_class.name;
  // Shadow moves only exist in Colosseum and XD, so theirs never changed
  if (type === 'shadow') return current;
  if (current === 'status' || !generation || generation >= 4) return current;
  return SPECIAL_TYPES.has(type) ? 'special' : 'physical';
}

// later games that did without abilities
const WITHOUT_ABILITIES = new Set([
  'lets-go-pikachu-lets-go-eevee',
  'legends-arceus',
  'legends-za',
]);

/** Whether Pokémon have abilities in a game; they arrived in generation 3. */
export const hasAbilities = (game: string | null, generation: number | null) =>
  !(generation && generation < 3) &&
  !(game && WITHOUT_ABILITIES.has(baseGame(game)));

/** Abilities in a generation; hidden ones only arrived in generation 5. */
export function abilitiesInGeneration(
  pokemon: Pokemon,
  generation: number
): PokemonAbility[] {
  if (generation < 3) return [];
  const slots = new Map(pokemon.abilities.map((a) => [a.slot, a]));
  const past = [...(pokemon.past_abilities ?? [])]
    .map((entry) => ({
      ...entry,
      gen: generationNumber(entry.generation.name),
    }))
    .filter(({ gen }) => gen >= generation)
    .sort((a, b) => b.gen - a.gen);
  // newest first, so the entry closest to the game is applied last
  for (const entry of past) {
    for (const ability of entry.abilities) slots.set(ability.slot, ability);
  }
  return [...slots.values()]
    .filter((a) => a.ability && !(a.is_hidden && generation < 5))
    .sort((a, b) => a.slot - b.slot);
}

/**
 * Base stats in a generation. Generation 1 had one Special stat, which takes
 * the place of Special Attack and Special Defense.
 */
export function statsInGeneration(
  pokemon: Pokemon,
  generation: number
): PokemonStat[] {
  const stats = new Map(pokemon.stats.map((s) => [s.stat.name, s]));
  const past = [...(pokemon.past_stats ?? [])]
    .map((entry) => ({
      ...entry,
      gen: generationNumber(entry.generation.name),
    }))
    .filter(({ gen }) => gen >= generation)
    .sort((a, b) => b.gen - a.gen);
  for (const entry of past) {
    for (const stat of entry.stats) stats.set(stat.stat.name, stat);
  }

  const special = stats.get('special');
  return [...stats.values()].flatMap((stat) => {
    if (stat.stat.name === 'special') return [];
    if (!special) return [stat];
    if (stat.stat.name === 'special-attack') return [special];
    return stat.stat.name === 'special-defense' ? [] : [stat];
  });
}
