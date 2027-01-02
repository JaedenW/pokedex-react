/*
  The files in ./index are lists without field names, to keep them small. This
  turns them into things with names. scripts/build-index.mjs writes them.
*/

type SpeciesRow = [
  id: number,
  slug: string,
  name: string,
  generation: number,
  from: number,
  rank: number,
  eggs: number[],
];
type NamedRow = [id: number, slug: string, name: string, generation: number];
type PlaceRow = [id: number, slug: string, name: string, region: string];

export interface Core {
  types: string[];
  /** One digit for each attacker and defender, a string per generation */
  charts: string[];
  species: SpeciesRow[];
  moves: NamedRow[];
  /** Moves that hit more than once a turn: the fewest and most times */
  hits?: Record<string, [least: number, most: number]>;
  abilities: NamedRow[];
  eggGroups: string[];
  places: PlaceRow[];
}

export interface RawGame {
  generation: number;
  dexes: string[];
  /** Species and its number, in turn */
  roster: number[];
  mons: [
    id: number,
    form: number,
    types: number[],
    stats: number[],
    abilities: number[],
  ][];
  /** Alternate forms this game has moves for */
  forms?: number[];
  moves: [
    id: number,
    type: number,
    damage: number,
    power: number,
    accuracy: number,
    pp: number,
    priority: number,
  ][];
  tms: Record<string, string>;
  /** Below zero, a species that is only given or traded there */
  places: [id: number, mons: number[]][];
}

export type RawLearnsets = Record<
  string,
  [level: number[], machine: number[], egg: number[], other: number[]]
>;

export interface Ability {
  id: number;
  slug: string;
  name: string;
  hidden: boolean;
}

/** A species as it is in one game. */
export interface Mon {
  id: number;
  slug: string;
  name: string;
  /** The form this game has: its sprite's number */
  form: number;
  /** In the game's own Pokédex; 0 when it isn't listed there */
  number: number;
  types: string[];
  /** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed */
  stats: number[];
  total: number;
  abilities: Ability[];
  generation: number;
  /** The species it evolves from, or 0 */
  from: number;
  legendary: boolean;
  mythical: boolean;
  baby: boolean;
  eggs: string[];
}

export interface GameMove {
  id: number;
  slug: string;
  name: string;
  type: string;
  damageClass: 'status' | 'physical' | 'special';
  /** 0 when it deals no damage, or an amount that isn't fixed */
  power: number;
  /** 0 when it can't miss */
  accuracy: number;
  pp: number;
  priority: number;
  generation: number;
  /** The fewest and most times it hits in a turn, when that isn't once */
  hits?: [least: number, most: number];
  /** "TM26" where the game has one */
  tm?: string;
}

export interface Place {
  id: number;
  slug: string;
  name: string;
  region: string;
  mons: Mon[];
  /** Those of them that don't live there but are given or traded */
  given: Set<Mon>;
}

export interface GameIndex {
  /** The version group, or null for every game together */
  name: string | null;
  generation: number;
  dexes: string[];
  mons: Mon[];
  /** The Pokémon to find: the game's Pokédex, or everything it has */
  roster: Mon[];
  mon: Map<number, Mon>;
  /** The ids of the alternate forms it has */
  forms: Set<number>;
  monBySlug: Map<string, Mon>;
  moves: GameMove[];
  move: Map<number, GameMove>;
  moveBySlug: Map<string, GameMove>;
  places: Place[];
  placeBySlug: Map<string, Place>;
  types: string[];
  /** What an attack of a type is multiplied by against some types */
  effect: (attacker: string, defenders: readonly string[]) => number;
  /** The same for a Pokémon, whose only ability may rule a type out */
  taken: (attacker: string, mon: Mon) => number;
}

const SHIELDS: Record<string, string> = {
  levitate: 'ground',
  'earth-eater': 'ground',
  'flash-fire': 'fire',
  'well-baked-body': 'fire',
  'water-absorb': 'water',
  'dry-skin': 'water',
  'storm-drain': 'water',
  'volt-absorb': 'electric',
  'motor-drive': 'electric',
  'sap-sipper': 'grass',
};
/** Whether an ability it is sure to have keeps a type off a Pokémon. */
export const isShielded = (type: string, mon: Pick<Mon, 'abilities'>) =>
  mon.abilities.length > 0 &&
  mon.abilities.every((ability) => SHIELDS[ability.slug] === type);

// only what it is weak to gets through
const isGuarded = (mon: Mon) =>
  mon.abilities.length > 0 &&
  mon.abilities.every((ability) => ability.slug === 'wonder-guard');

const CLASSES = ['status', 'physical', 'special'] as const;
const FACTOR: Record<string, number> = { 0: 0, 1: 0.5, 2: 1, 4: 2 };

const words = (slug: string) =>
  slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export function typeChart(core: Core, generation: number) {
  const chart = core.charts[Math.min(generation, core.charts.length) - 1];
  const at = new Map(core.types.map((type, index) => [type, index]));
  const size = Math.sqrt(chart.length);
  return (attacker: string, defenders: readonly string[]) => {
    const row = at.get(attacker) ?? size;
    if (row >= size) return 1; // Shadow moves hit everything alike
    return defenders.reduce((product, defender) => {
      const column = at.get(defender) ?? size;
      return column >= size
        ? product
        : product * FACTOR[chart[row * size + column]];
    }, 1);
  };
}

/** Where a Pokémon lives in a game, and where it is only handed over. */
export function placesOf(game: GameIndex, { id }: Mon) {
  // by id: a regional Pokédex has copies with its own numbers
  const mon = game.mon.get(id);
  const all = mon ? game.places.filter((p) => p.mons.includes(mon)) : [];
  return {
    wild: all.filter((place) => !place.given.has(mon!)),
    given: all.filter((place) => place.given.has(mon!)),
  };
}

export function decodeGame(
  core: Core,
  raw: RawGame,
  name: string | null
): GameIndex {
  const { generation } = raw;
  const species = new Map(core.species.map((row) => [row[0], row]));
  const abilities = new Map(core.abilities.map((row) => [row[0], row]));
  const moveNames = new Map(core.moves.map((row) => [row[0], row]));
  const placeNames = new Map(core.places.map((row) => [row[0], row]));
  const numbers = new Map<number, number>();
  for (let i = 0; i < raw.roster.length; i += 2) {
    if (!numbers.has(raw.roster[i]))
      numbers.set(raw.roster[i], raw.roster[i + 1]);
  }

  const mons = raw.mons.flatMap(([id, form, types, stats, ids]): Mon[] => {
    const row = species.get(id);
    if (!row) return [];
    const [, slug, label, arrived, from, rank, eggs] = row;
    return [
      {
        id,
        slug,
        name: label,
        form,
        number: numbers.get(id) ?? 0,
        types: types.map((type) => core.types[type]),
        stats,
        total: stats.reduce((sum, value) => sum + value, 0),
        abilities: ids.flatMap((ability) => {
          const known = abilities.get(Math.abs(ability));
          return known
            ? [
                {
                  id: known[0],
                  slug: known[1],
                  name: known[2] || words(known[1]),
                  hidden: ability < 0,
                },
              ]
            : [];
        }),
        generation: arrived,
        from,
        legendary: rank === 1,
        mythical: rank === 2,
        baby: rank === 3,
        eggs: eggs.map((egg) => core.eggGroups[egg - 1]),
      },
    ];
  });
  const mon = new Map(mons.map((m) => [m.id, m]));
  const roster = [...numbers.keys()].flatMap((id) => mon.get(id) ?? []);

  const moves = raw.moves.flatMap(
    ([id, type, damage, power, accuracy, pp, priority]): GameMove[] => {
      const row = moveNames.get(id);
      if (!row) return [];
      return [
        {
          id,
          slug: row[1],
          name: row[2] || words(row[1]),
          type: core.types[type],
          damageClass: CLASSES[damage],
          power,
          accuracy,
          pp,
          priority,
          generation: row[3],
          hits: core.hits?.[id],
          tm: raw.tms[id],
        },
      ];
    }
  );

  const places = raw.places.flatMap(([id, ids]): Place[] => {
    const row = placeNames.get(id);
    if (!row) return [];
    return [
      {
        id,
        slug: row[1],
        name: row[2] || words(row[1]),
        region: row[3],
        mons: ids.flatMap((m) => mon.get(Math.abs(m)) ?? []),
        given: new Set(ids.flatMap((m) => mon.get(-m) ?? [])),
      },
    ];
  });

  const effect = typeChart(core, generation);
  return {
    name,
    generation,
    dexes: raw.dexes,
    mons,
    roster: roster.length ? roster : mons,
    mon,
    forms: new Set(raw.forms),
    monBySlug: new Map(mons.map((m) => [m.slug, m])),
    moves,
    move: new Map(moves.map((m) => [m.id, m])),
    moveBySlug: new Map(moves.map((m) => [m.slug, m])),
    places,
    placeBySlug: new Map(places.map((p) => [p.slug, p])),
    types: core.types.filter(
      (type, index) =>
        index < 18 &&
        !(type === 'fairy' && generation < 6) &&
        !((type === 'dark' || type === 'steel') && generation < 2)
    ),
    effect,
    taken: (attacker, target) => {
      if (isShielded(attacker, target)) return 0;
      const by = effect(attacker, target.types);
      return by <= 1 && attacker !== 'shadow' && isGuarded(target) ? 0 : by;
    },
  };
}

/** What one species can learn, by move id. */
export interface Learnset {
  /** With the level it is learnt at; 0 on evolving */
  level: Map<number, number>;
  machine: Set<number>;
  egg: Set<number>;
  /** With what tutors teach, and what it keeps from before it evolved */
  all: Set<number>;
}
export type Learnsets = Map<number, Learnset>;

export function decodeLearnsets(raw: RawLearnsets): Learnsets {
  return new Map(
    Object.entries(raw).map(([id, [levels, machine, egg, other]]) => {
      const level = new Map<number, number>();
      for (let i = 0; i < levels.length; i += 2) {
        level.set(levels[i], levels[i + 1]);
      }
      return [
        Number(id),
        {
          level,
          machine: new Set(machine),
          egg: new Set(egg),
          all: new Set([...level.keys(), ...machine, ...egg, ...other]),
        },
      ];
    })
  );
}
