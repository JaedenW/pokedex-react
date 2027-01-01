import type { EvolutionDetail, NamedAPIResource } from '../types/pokeapi';
import { groupBy } from './groupBy';
import { formRegion } from './forms';
import { baseGame } from './games';
import { compareVersionGroups, formLabel, getDisplayName } from './text';

const resource = (value: EvolutionDetail[string]) =>
  value && typeof value === 'object' && 'name' in value
    ? (value as NamedAPIResource)
    : null;

const label = (value: EvolutionDetail[string]) => {
  const named = resource(value);
  return named ? getDisplayName(named.name) : '';
};

const TRIGGER_TEXT: Record<string, string> = {
  trade: 'Trade',
  shed: 'Level up with a free party slot and a Poké Ball',
  spin: 'Spin around while holding a sweet',
  'tower-of-darkness': 'Train at the Tower of Darkness',
  'tower-of-waters': 'Train at the Tower of Waters',
  'three-critical-hits': 'Land three critical hits in one battle',
  'in-battle-level-up': 'Level up in battle',
  'three-defeated-bisharp':
    "Defeat three Bisharp that hold a Leader's Crest, then level up",
  'gimmighoul-coins': 'Level up with 999 Gimmighoul Coins',
  'meltan-candies': 'Use 400 Meltan Candies in Pokémon GO',
};

/** What to do for triggers that carry an amount or a move. */
function countedTrigger(trigger: string, detail: EvolutionDetail) {
  const damage = String(detail.min_damage_taken);
  const uses = `Use ${label(detail.used_move)} ${String(detail.min_move_count)} times`;
  switch (trigger) {
    case 'use-move':
      return `${uses}, then level up`;
    case 'agile-style-move':
      return `${uses} in Agile Style`;
    case 'strong-style-move':
      return `${uses} in Strong Style`;
    case 'take-damage':
      return `Take ${damage} damage without fainting`;
    case 'recoil-damage':
      return `Lose ${damage} HP to recoil without fainting`;
    default:
      return undefined;
  }
}

/** A readable summary of what it takes to evolve, e.g. "Level 16". */
export function describeEvolution(detail: EvolutionDetail) {
  const parts: string[] = [];
  const trigger = resource(detail.trigger)?.name;
  const counted = trigger && countedTrigger(trigger, detail);

  if (trigger === 'use-item' && detail.item) {
    parts.push(`Use ${label(detail.item)}`);
  } else if (counted) {
    parts.push(counted);
  } else if (trigger && TRIGGER_TEXT[trigger]) {
    parts.push(TRIGGER_TEXT[trigger]);
  } else if (detail.min_level) {
    parts.push(`Level ${detail.min_level}`);
  } else {
    parts.push('Level up');
  }

  if (trigger !== 'use-item' && detail.min_level && trigger !== 'level-up') {
    parts[0] = `${parts[0]} (Level ${detail.min_level})`;
  }
  if (detail.held_item) parts.push(`holding ${label(detail.held_item)}`);
  if (detail.known_move) parts.push(`knowing ${label(detail.known_move)}`);
  if (detail.known_move_type) {
    parts.push(`knowing a ${label(detail.known_move_type)}-type move`);
  }
  if (detail.min_happiness) parts.push(`friendship ${detail.min_happiness}+`);
  if (detail.min_affection) parts.push(`affection ${detail.min_affection}+`);
  if (detail.min_beauty) parts.push(`beauty ${detail.min_beauty}+`);
  if (detail.time_of_day) {
    const time = String(detail.time_of_day);
    parts.push(time === 'dusk' ? 'at dusk' : `during the ${time}`);
  }
  if (detail.location) parts.push(`at ${label(detail.location)}`);
  if (detail.near_special_rock) parts.push('near the special rock');
  if (detail.region) parts.push(`in ${label(detail.region)}`);
  if (detail.min_steps) {
    parts.push(`after walking ${String(detail.min_steps)} steps together`);
  }
  if (detail.needs_multiplayer) parts.push('while playing with others');
  if (detail.allowed_natures) parts.push('with certain natures');
  const chance = detail.condition_expression as {
    percentage_chance?: number | null;
  } | null;
  if (chance?.percentage_chance) {
    parts.push(`${chance.percentage_chance}% chance`);
  }
  if (detail.gender === 1) parts.push('female only');
  if (detail.gender === 2) parts.push('male only');
  if (detail.needs_overworld_rain) parts.push('while it rains');
  if (detail.turn_upside_down) parts.push('holding the console upside down');
  if (detail.party_species)
    parts.push(`with ${label(detail.party_species)} in the party`);
  if (detail.party_type)
    parts.push(`with a ${label(detail.party_type)}-type in the party`);
  if (detail.trade_species) parts.push(`for ${label(detail.trade_species)}`);
  if (detail.relative_physical_stats === 1)
    parts.push('Attack higher than Defense');
  if (detail.relative_physical_stats === -1)
    parts.push('Defense higher than Attack');
  if (detail.relative_physical_stats === 0)
    parts.push('Attack equal to Defense');

  return parts[0] + (parts.length > 1 ? `, ${parts.slice(1).join(', ')}` : '');
}

export interface EvolutionWay {
  /** The form this leads to (or starts from); null for the usual one */
  form: string | null;
  text: string;
}

// longer lists of forms, such as Alcremie's 63, are summed up
const MAX_WAYS = 4;

// the first game of each generation
const GENERATION_STARTS = [
  'red-green-japan',
  'gold-silver',
  'ruby-sapphire',
  'diamond-pearl',
  'black-white',
  'x-y',
  'sun-moon',
  'sword-shield',
  'scarlet-violet',
];
const generationOf = (game: string) =>
  GENERATION_STARTS.filter((first) => compareVersionGroups(first, game) <= 0)
    .length;

const gameOf = (detail: EvolutionDetail) =>
  resource(detail.version_group)?.name ?? '';

// a remake or side game has its own rules, not those of its generation
const STANDS_ALONE = new Set([
  'lets-go-pikachu-lets-go-eevee',
  'legends-arceus',
  'legends-za',
]);

// the Japanese originals evolve Pokémon as Red and Blue do
const SAME_RULES: Record<string, string> = {
  'red-green-japan': 'red-blue',
  'blue-japan': 'red-blue',
};

const regionOf = (detail: EvolutionDetail) => resource(detail.region)?.name;

/**
 * The requirements that hold in a game's regions. A regional form takes the
 * place of the usual evolution there, and doesn't happen anywhere else.
 */
function inRegions(
  details: EvolutionDetail[],
  game: string,
  regions: string[]
) {
  const here = details.filter((detail) => {
    // these remakes have no regional forms
    if (
      game === 'brilliant-diamond-shining-pearl' &&
      formRegion(resource(detail.evolved_pokemon_form)?.name ?? '')
    )
      return false;
    const region = regionOf(detail);
    return !region || regions.includes(region);
  });
  const regional = here.some(
    (d) => regionOf(d) && compareVersionGroups(gameOf(d), game) <= 0
  );
  return regional
    ? here.filter((d) => regionOf(d) || d.evolved_pokemon_form)
    : here;
}

/*
  Each requirement holds from its game until a later one replaces it, and
  `is_default` marks the one newer games use.
*/
function applyingIn(details: EvolutionDetail[], game: string | null) {
  const defaults = details.filter((d) => d.is_default);
  if (!game) return defaults.length ? defaults : details;

  const released = details.filter(
    (d) => compareVersionGroups(gameOf(d), game) <= 0
  );
  if (STANDS_ALONE.has(baseGame(game))) {
    const own = released.filter((d) =>
      [game, baseGame(game)].includes(gameOf(d))
    );
    const usual = released.filter((d) => d.is_default);
    if (own.length) return own;
    if (usual.length) return usual;
  }
  const generation = generationOf(game);
  const sameGeneration = released.filter(
    (d) => generationOf(gameOf(d)) === generation
  );
  const current = released.filter((d) => d.is_default);
  if (!sameGeneration.length && current.length) return current;
  const pool = sameGeneration.length ? sameGeneration : released;
  const latest = pool.map(gameOf).sort(compareVersionGroups).at(-1);
  const own = pool.filter((d) => gameOf(d) === latest);
  // a new way that is still in use goes on beside an old one brought back
  const triggers = new Set(own.map((d) => resource(d.trigger)?.name));
  return [
    ...own,
    ...current.filter(
      (d) => !own.includes(d) && !triggers.has(resource(d.trigger)?.name)
    ),
  ];
}

// PokeAPI chains Phione to Manaphy, though neither ever evolves
export const isBred = (species: string) => species === 'manaphy';

/**
 * How a species evolves: one entry per form that evolves differently, for the
 * chosen game or, without one, as it works in current games.
 */
export function evolutionWays(
  details: EvolutionDetail[],
  species: string,
  from: string,
  game: string | null,
  /** The regions the game is set in */
  regions: string[] = []
): { ways: EvolutionWay[]; varies: boolean } {
  const formOf = (detail: EvolutionDetail) => {
    const to = resource(detail.evolved_pokemon_form)?.name;
    const required = resource(detail.required_pokemon_form)?.name;
    const start =
      required && required !== from ? formLabel(required, from) : null;
    if (!to) return start && `From ${start}`;
    const end = formLabel(to, species);
    // "Hisui (from Hisui)" would say nothing new
    return start && !end.startsWith(start) ? `${end} (from ${start})` : end;
  };

  const collect = (inGame: string | null) =>
    [
      ...groupBy(
        inGame ? inRegions(details, inGame, regions) : details,
        formOf
      ),
    ].flatMap(([form, list]) =>
      applyingIn(list, inGame).map((d) => ({
        form,
        text: describeEvolution(d),
      }))
    );
  let found = collect(game && (SAME_RULES[game] ?? game));
  if (!found.length) found = collect(null); // it isn't in this game at all

  const forms = new Set(found.map((way) => way.form));
  const byText = groupBy(found, (way) => way.text);
  const ways = [...byText].map(([text, same]) => {
    const names = [...new Set(same.map((way) => way.form))];
    const shared =
      names.length > 1 &&
      names.length === forms.size &&
      !names.some((name) => name && /\bfrom\b/i.test(name));
    return {
      form: shared || names.includes(null) ? null : names.join(', '),
      text,
    };
  });

  const texts = new Set(details.map(describeEvolution));
  return {
    ways:
      ways.length > MAX_WAYS
        ? [
            {
              form: null,
              text: `${describeEvolution({ trigger: details[0].trigger })} (${forms.size} forms)`,
            },
          ]
        : ways,
    varies: !game && ways.length <= MAX_WAYS && texts.size > byText.size,
  };
}
