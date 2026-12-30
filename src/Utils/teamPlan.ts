import type { Pokemon, Type } from '../types/pokeapi';
import { generationNumber } from './games';
import {
  TYPES,
  attackMultiplier,
  defensiveMultipliers,
  type TypeName,
} from './typeChart';

export const MAX_TEAM = 6;
export const MAX_MOVES = 4;

export interface TeamMember {
  name: string;
  moves: string[];
}

type Relations = Type['damage_relations'];

/* ---------- the team lives in the URL ---------- */

/** "charizard~flamethrower.roost,pikachu" -> members, tolerating bad input */
export function parseTeam(value: string | null): TeamMember[] {
  if (!value) return [];
  const seen = new Set<string>();
  const members: TeamMember[] = [];
  for (const entry of value.split(',')) {
    const [name, moveList = ''] = entry.split('~');
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const moves = [...new Set(moveList.split('.').filter(Boolean))];
    members.push({ name, moves });
  }
  return members;
}

export function serializeTeam(team: TeamMember[]) {
  return team
    .map((member) =>
      member.moves.length
        ? `${member.name}~${member.moves.join('.')}`
        : member.name
    )
    .join(',');
}

/**
 * Reads a team's names and ids as names, leaving out any that a mistyped link
 * holds, and keeps to the size of a real team.
 */
export function knownTeam(
  team: TeamMember[],
  pokemon: Map<string, string>,
  moves: Map<string, string>
) {
  const unknown: string[] = [];
  const read = (names: Map<string, string>, listed: string[]) => [
    ...new Set(
      listed.flatMap((name) => names.get(name) ?? (unknown.push(name), []))
    ),
  ];
  const members = new Map<string, TeamMember>();
  for (const member of team) {
    const known = read(moves, member.moves).slice(0, MAX_MOVES);
    const [name] = read(pokemon, [member.name]);
    if (name && !members.has(name)) members.set(name, { name, moves: known });
  }
  return { team: [...members.values()].slice(0, MAX_TEAM), unknown };
}

/* ---------- the rules of a particular game ---------- */

/** Types that exist in a generation: Dark and Steel arrived in 2, Fairy in 6. */
export function typesInGeneration(generation: number): TypeName[] {
  return TYPES.filter(
    (type) =>
      !(type === 'fairy' && generation < 6) &&
      !((type === 'dark' || type === 'steel') && generation < 2)
  );
}

/**
 * PokeAPI lists earlier versions of a thing together with the last generation
 * they applied in; pick the earliest such entry that still covers the game.
 */
function pastEntry<T extends { generation: { name: string } }>(
  past: T[] | undefined,
  generation: number
) {
  return [...(past ?? [])]
    .map((entry) => ({ entry, gen: generationNumber(entry.generation.name) }))
    .sort((a, b) => a.gen - b.gen)
    .find(({ gen }) => gen >= generation)?.entry;
}

/** A type's damage chart as it was in a generation (Steel and Ghost changed). */
export function relationsInGeneration(
  type: Type,
  generation: number
): Relations {
  return (
    pastEntry(type.past_damage_relations, generation)?.damage_relations ??
    type.damage_relations
  );
}

/** A Pokémon's types as they were in a generation (Clefairy was Normal). */
export function memberTypesInGeneration(pokemon: Pokemon, generation: number) {
  const types =
    pastEntry(pokemon.past_types, generation)?.types ?? pokemon.types;
  return [...types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name);
}

/**
 * The ids of a type's Pokémon in a generation. PokeAPI lists them by current
 * type, so `changed` holds those whose types may have been different then.
 */
export function typeMembersIn(
  type: Type,
  changed: Pokemon[],
  generation: number
) {
  const members = new Set(
    type.pokemon.map((p) => Number(p.pokemon.url.split('/').at(-2)))
  );
  for (const pokemon of changed) {
    if (memberTypesInGeneration(pokemon, generation).includes(type.name)) {
      members.add(pokemon.id);
    } else {
      members.delete(pokemon.id);
    }
  }
  return members;
}

/* ---------- analysis ---------- */

export interface DefenceRow {
  type: string;
  weak: number;
  resist: number;
  immune: number;
}

/** For each attacking type, how many team members are weak, resistant or immune. */
export function teamDefence(
  memberTypes: string[][],
  relationsByType: Record<string, Relations>,
  generation: number
): DefenceRow[] {
  const perMember = memberTypes.map((types) =>
    defensiveMultipliers(types.map((t) => relationsByType[t]))
  );
  return typesInGeneration(generation).map((type) => ({
    type,
    weak: perMember.filter((m) => m[type] > 1).length,
    resist: perMember.filter((m) => m[type] > 0 && m[type] < 1).length,
    immune: perMember.filter((m) => m[type] === 0).length,
  }));
}

export interface CoverageRow {
  type: string;
  /** The best multiplier any of the attacking types manages */
  best: number;
}

// these take a set amount of HP, so only an immunity matters
const FIXED_DAMAGE = new Set([
  'seismic-toss',
  'night-shade',
  'sonic-boom',
  'dragon-rage',
  'psywave',
  'super-fang',
  'final-gambit',
  'endeavor',
  'counter',
  'mirror-coat',
  'metal-burst',
  'comeuppance',
  'bide',
  'natures-madness',
  'ruination',
  'guardian-of-alola',
  'guillotine',
  'horn-drill',
  'fissure',
  'sheer-cold',
]);

/** Whether a move does the same damage whatever the target's type. */
export const dealsFixedDamage = (move: string) => FIXED_DAMAGE.has(move);

/** How well a set of attacking types hits each single defending type. */
export function coverage(
  attackTypes: string[],
  relationsByType: Record<string, Relations>,
  generation: number,
  /** The types of moves that deal fixed damage */
  fixedTypes: string[] = []
): CoverageRow[] {
  return typesInGeneration(generation).map((defender) => {
    const against = (attacker: string) =>
      attackMultiplier(relationsByType[attacker], defender);
    const values = [
      ...attackTypes.map(against),
      ...fixedTypes.map((type) => (against(type) === 0 ? 0 : 1)),
    ];
    return { type: defender, best: values.length ? Math.max(...values) : 1 };
  });
}

/** Plain-language observations about a team's weak points. */
export function teamNotes(
  defence: DefenceRow[],
  hits: CoverageRow[],
  teamSize: number
) {
  const notes: string[] = [];
  const name = (type: string) => type[0].toUpperCase() + type.slice(1);

  for (const row of defence) {
    const safe = row.resist + row.immune;
    if (row.weak >= 3 || (row.weak >= 2 && safe === 0)) {
      const answer =
        safe === 0
          ? 'nothing resists it'
          : `${safe < row.weak ? 'only ' : ''}${safe} resist${safe === 1 ? 's' : ''} it`;
      notes.push(
        `${row.weak} of ${teamSize} are weak to ${name(row.type)} and ${answer}.`
      );
    }
  }
  const missed = hits.filter((row) => row.best <= 1).map((r) => name(r.type));
  if (missed.length && missed.length === hits.length) {
    notes.push('Nothing here hits any type super effectively.');
  } else if (missed.length) {
    notes.push(
      `Nothing hits ${missed.join(', ')} super effectively${missed.length > 4 ? ', which is a lot of gaps' : ''}.`
    );
  }
  if (!notes.length && teamSize > 0) {
    notes.push('No glaring weakness: the team is well balanced.');
  }
  return notes;
}
