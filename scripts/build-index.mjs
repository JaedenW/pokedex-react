/*
  Reads PokéAPI's data once and writes the small files that lists, filters, Ask
  and the damage sums work from, one set per game, to src/data/index.

    npm run index                 download the data and write the files
    npm run index -- path/to/csv  use CSV files that are already on disk

  The files are kept in the repository, so a normal build needs no network.
  This stops with an error when PokéAPI's data no longer has the shape it
  expects, and leaves the files as they were.
*/
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { preEvolutionForm } from '../src/Utils/formFamily.ts';

const SOURCE =
  'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const OUT = path.resolve(import.meta.dirname, '../src/data/index');
const local = process.argv[2];
const ENGLISH = '9';

/* ---------- reading ---------- */

function parse(text, name, columns) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      row.push(cell.replace(/\r$/, ''));
      cell = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head, ...body] = rows;
  for (const column of columns) {
    if (!head.includes(column)) {
      throw new Error(`${name}.csv no longer has a “${column}” column`);
    }
  }
  if (!body.length) throw new Error(`${name}.csv is empty`);
  const at = columns.map((column) => head.indexOf(column));
  return body
    .filter((r) => r.length > 1)
    .map((r) => Object.fromEntries(columns.map((c, i) => [c, r[at[i]] ?? ''])));
}

async function table(name, ...columns) {
  let text;
  if (local) text = await readFile(path.join(local, `${name}.csv`), 'utf8');
  else {
    const response = await fetch(`${SOURCE}/${name}.csv`);
    if (!response.ok) throw new Error(`${name}.csv: ${response.status}`);
    text = await response.text();
  }
  return parse(text, name, columns);
}

const num = (value) => (value === '' ? 0 : Number(value));
const group = (rows, key) => {
  const map = new Map();
  for (const row of rows) {
    const k = typeof key === 'function' ? key(row) : row[key];
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(row);
  }
  return map;
};
const byId = (rows, key = 'id') => new Map(rows.map((r) => [r[key], r]));
const english = (rows, key, value = 'name') =>
  new Map(
    rows
      .filter((r) => r.local_language_id === ENGLISH && r[value])
      .map((r) => [r[key], r[value].replace(/\s+/g, ' ').trim()])
  );

const T = {};
await Promise.all(
  Object.entries({
    version_groups: ['id', 'identifier', 'generation_id', 'order'],
    versions: ['id', 'version_group_id', 'identifier'],
    types: ['id', 'identifier', 'generation_id'],
    type_efficacy: ['damage_type_id', 'target_type_id', 'damage_factor'],
    type_efficacy_past: [
      'damage_type_id',
      'target_type_id',
      'damage_factor',
      'generation_id',
    ],
    pokemon_species: [
      'id',
      'identifier',
      'generation_id',
      'evolves_from_species_id',
      'is_legendary',
      'is_mythical',
      'is_baby',
      'capture_rate',
    ],
    pokemon_species_names: ['pokemon_species_id', 'local_language_id', 'name'],
    pokemon: ['id', 'identifier', 'species_id', 'is_default'],
    pokemon_types: ['pokemon_id', 'type_id', 'slot'],
    pokemon_types_past: ['pokemon_id', 'generation_id', 'type_id', 'slot'],
    pokemon_stats: ['pokemon_id', 'stat_id', 'base_stat'],
    pokemon_stats_past: ['pokemon_id', 'generation_id', 'stat_id', 'base_stat'],
    pokemon_abilities: ['pokemon_id', 'ability_id', 'is_hidden', 'slot'],
    pokemon_abilities_past: [
      'pokemon_id',
      'generation_id',
      'ability_id',
      'is_hidden',
      'slot',
    ],
    pokemon_moves: [
      'pokemon_id',
      'version_group_id',
      'move_id',
      'pokemon_move_method_id',
      'level',
    ],
    pokemon_egg_groups: ['species_id', 'egg_group_id'],
    egg_groups: ['id', 'identifier'],
    pokedexes: ['id', 'region_id', 'identifier'],
    pokemon_dex_numbers: ['species_id', 'pokedex_id', 'pokedex_number'],
    pokedex_version_groups: ['pokedex_id', 'version_group_id'],
    moves: [
      'id',
      'identifier',
      'generation_id',
      'type_id',
      'power',
      'pp',
      'accuracy',
      'priority',
      'damage_class_id',
    ],
    move_names: ['move_id', 'local_language_id', 'name'],
    move_changelog: [
      'move_id',
      'changed_in_version_group_id',
      'type_id',
      'power',
      'pp',
      'accuracy',
    ],
    machines: ['version_group_id', 'item_id', 'move_id'],
    items: ['id', 'identifier', 'category_id', 'cost'],
    item_game_indices: ['item_id', 'generation_id'],
    item_flavor_text: ['item_id', 'version_group_id'],
    item_names: ['item_id', 'local_language_id', 'name'],
    item_categories: ['id', 'pocket_id', 'identifier'],
    abilities: ['id', 'identifier', 'generation_id', 'is_main_series'],
    ability_names: ['ability_id', 'local_language_id', 'name'],
    ability_prose: ['ability_id', 'local_language_id', 'short_effect'],
    natures: ['id', 'identifier', 'decreased_stat_id', 'increased_stat_id'],
    regions: ['id', 'identifier'],
    locations: ['id', 'region_id', 'identifier'],
    location_names: ['location_id', 'local_language_id', 'name'],
    location_areas: ['id', 'location_id'],
    encounters: [
      'version_id',
      'location_area_id',
      'pokemon_id',
      'encounter_slot_id',
    ],
    encounter_slots: ['id', 'encounter_method_id'],
    encounter_methods: ['id', 'identifier'],
    move_meta: ['move_id', 'min_hits', 'max_hits'],
  }).map(async ([name, columns]) => {
    T[name] = await table(name, ...columns);
  })
);

/* ---------- what is the same in every game ---------- */

const REAL = 10000; // entries no main game uses have ids from here on
const typeIds = T.types.filter((t) => num(t.id) <= 18).map((t) => t.id);
const typeCode = new Map(typeIds.map((id, i) => [id, i]));
// Shadow moves are nobody's type, but Colosseum and XD have them
typeCode.set('10002', 18);
// Curse was of no type until generation 5: the games wrote ???
typeCode.set('10001', 19);
const types = [
  ...typeIds.map((id) => byId(T.types).get(id).identifier),
  'shadow',
  'unknown',
];
if (types.length !== 20 || types[17] !== 'fairy') {
  throw new Error('The list of types has changed');
}

const GENERATIONS = 9;
const pastFactor = group(
  T.type_efficacy_past,
  (r) => `${r.damage_type_id}|${r.target_type_id}`
);
const factor = byId(
  T.type_efficacy.map((r) => ({
    ...r,
    id: `${r.damage_type_id}|${r.target_type_id}`,
  }))
);
// one digit a pair, attacker by defender: 0 none, 1 half, 2 normal, 4 double
const charts = Array.from({ length: GENERATIONS }, (_, i) =>
  typeIds
    .flatMap((attacker) =>
      typeIds.map((defender) => {
        const key = `${attacker}|${defender}`;
        const past = (pastFactor.get(key) ?? [])
          .filter((r) => num(r.generation_id) >= i + 1)
          .sort((a, b) => num(a.generation_id) - num(b.generation_id))[0];
        const value = num((past ?? factor.get(key)).damage_factor) / 50;
        if (![0, 1, 2, 4].includes(value)) {
          throw new Error(`Unknown damage factor for types ${key}`);
        }
        return value;
      })
    )
    .join('')
);

const speciesName = english(T.pokemon_species_names, 'pokemon_species_id');
const eggNames = byId(T.egg_groups);
const eggs = group(T.pokemon_egg_groups, 'species_id');
const species = T.pokemon_species
  .filter((s) => num(s.id) < REAL)
  .map((s) => [
    num(s.id),
    s.identifier,
    speciesName.get(s.id) ?? s.identifier,
    num(s.generation_id),
    num(s.evolves_from_species_id),
    // 1 Legendary, 2 Mythical, 3 baby
    s.is_legendary === '1'
      ? 1
      : s.is_mythical === '1'
        ? 2
        : s.is_baby === '1'
          ? 3
          : 0,
    (eggs.get(s.id) ?? []).map((e) => num(e.egg_group_id)),
  ]);

const moveName = english(T.move_names, 'move_id');
const moves = T.moves.map((m) => [
  num(m.id),
  m.identifier,
  moveName.get(m.id) ?? '',
  num(m.generation_id),
]);
// moves that hit more than once in a turn, and how many times
const hits = Object.fromEntries(
  T.move_meta
    .filter((m) => num(m.max_hits) > 1)
    .map((m) => [m.move_id, [num(m.min_hits), num(m.max_hits)]])
);
// the newest have no such numbers in PokéAPI yet, only words that say so
for (const [slug, times] of Object.entries({
  'tachyon-cutter': [2, 2],
  'twin-beam': [2, 2],
  'triple-dive': [3, 3],
  'population-bomb': [1, 10],
})) {
  const move = T.moves.find((m) => m.identifier === slug);
  if (!move) throw new Error(`There is no move called ${slug}`);
  hits[move.id] ??= times;
}
const abilityName = english(T.ability_names, 'ability_id');
const abilityText = english(T.ability_prose, 'ability_id', 'short_effect');
const plain = (text) =>
  text
    .replace(
      /\[([^\]]*)\]\{([^:}]+):([^}]+)\}/g,
      (_, label, _kind, slug) => label || slug.split('-').join(' ')
    )
    .replace(/\s+/g, ' ')
    .trim();
const abilities = T.abilities
  .filter((a) => a.is_main_series === '1')
  .map((a) => [
    num(a.id),
    a.identifier,
    abilityName.get(a.id) ?? '',
    num(a.generation_id),
  ]);

/** The generations each item is in, a bit for each. */
const itemGenerations = new Map();
const itemSeen = (item, generation) =>
  itemGenerations.set(
    item,
    (itemGenerations.get(item) ?? 0) | (1 << num(generation))
  );
for (const row of T.item_game_indices) itemSeen(row.item_id, row.generation_id);
const gameOf = byId(T.version_groups);
for (const row of T.item_flavor_text)
  itemSeen(row.item_id, gameOf.get(row.version_group_id).generation_id);
for (const row of T.machines)
  itemSeen(row.item_id, gameOf.get(row.version_group_id).generation_id);

const itemName = english(T.item_names, 'item_id');
const categories = byId(T.item_categories);
const categoryNames = [...new Set(T.item_categories.map((c) => c.identifier))];
const items = T.items
  .filter((i) => categories.get(i.category_id)?.identifier !== 'unused')
  .map((i) => [
    i.identifier,
    itemName.get(i.id) ?? '',
    categoryNames.indexOf(categories.get(i.category_id).identifier),
    num(i.cost),
    itemGenerations.get(i.id) ?? 0,
  ]);

const natures = T.natures
  .map((n) => [
    n.identifier,
    num(n.increased_stat_id),
    num(n.decreased_stat_id),
  ])
  .sort((a, b) => a[0].localeCompare(b[0]));

const regions = byId(T.regions);
const placeName = english(T.location_names, 'location_id');
const encounterPlaces = new Set();

const dexNumbers = group(T.pokemon_dex_numbers, 'pokedex_id');
const dexEntries = (id) =>
  (dexNumbers.get(id) ?? [])
    .map((r) => [num(r.pokedex_number), num(r.species_id)])
    .sort((a, b) => a[0] - b[0]);
const dexes = Object.fromEntries(
  T.pokedexes.map((d) => [
    d.identifier,
    {
      region: regions.get(d.region_id)?.identifier ?? null,
      // the number of each entry, only where it isn't simply the next one
      entries: dexEntries(d.id).flat(),
    },
  ])
);

/* ---------- each game ---------- */

const BASE = {
  'the-isle-of-armor': 'sword-shield',
  'the-crown-tundra': 'sword-shield',
  'the-teal-mask': 'scarlet-violet',
  'the-indigo-disk': 'scarlet-violet',
  'mega-dimension': 'legends-za',
};
const groups = byId(T.version_groups);
const groupByName = byId(T.version_groups, 'identifier');
const order = (id) => num(groups.get(id).order);

const speciesById = byId(T.pokemon_species);
const pokemonOf = group(T.pokemon, 'species_id');
const speciesOf = new Map(T.pokemon.map((p) => [p.id, num(p.species_id)]));
const slugs = new Map(T.pokemon.map((p) => [p.id, p.identifier]));
const MANAPHY = 490;
const typesNow = group(T.pokemon_types, 'pokemon_id');
const typesPast = group(T.pokemon_types_past, 'pokemon_id');
const statsNow = group(T.pokemon_stats, 'pokemon_id');
const statsPast = group(T.pokemon_stats_past, 'pokemon_id');
const abilitiesNow = group(T.pokemon_abilities, 'pokemon_id');
const abilitiesPast = group(T.pokemon_abilities_past, 'pokemon_id');
const changes = group(T.move_changelog, 'move_id');
const learnt = group(T.pokemon_moves, 'version_group_id');
const areaPlace = new Map(T.location_areas.map((a) => [a.id, a.location_id]));
const versionGroup = new Map(T.versions.map((v) => [v.id, v.version_group_id]));
const met = group(T.encounters, (e) => versionGroup.get(e.version_id));
const machines = group(T.machines, 'version_group_id');
// a Pokémon that is handed over says nothing of what lives there
const HANDED_OVER = /gift|trade|only-one/;
const methods = byId(T.encounter_methods);
const wildSlots = new Set(
  T.encounter_slots
    .filter(
      (s) =>
        !HANDED_OVER.test(methods.get(s.encounter_method_id)?.identifier ?? '')
    )
    .map((s) => s.id)
);
const itemIds = byId(T.items);

const inForce = (rows, generation) => {
  const past = (rows ?? []).filter((r) => num(r.generation_id) >= generation);
  const first = Math.min(...past.map((r) => num(r.generation_id)));
  return past.filter((r) => num(r.generation_id) === first);
};

function typesIn(id, generation) {
  const past = inForce(typesPast.get(id), generation);
  return (past.length ? past : (typesNow.get(id) ?? []))
    .sort((a, b) => num(a.slot) - num(b.slot))
    .map((r) => typeCode.get(r.type_id));
}

function statsIn(id, generation) {
  const stats = new Map(
    (statsNow.get(id) ?? []).map((r) => [num(r.stat_id), num(r.base_stat)])
  );
  const past = (statsPast.get(id) ?? [])
    .filter((r) => num(r.generation_id) >= generation)
    .sort((a, b) => num(b.generation_id) - num(a.generation_id));
  for (const r of past) stats.set(num(r.stat_id), num(r.base_stat));
  const special = stats.get(9); // one Special stat in the first generation
  if (special) stats.set(4, special).set(5, special);
  const list = [1, 2, 3, 4, 5, 6].map((s) => stats.get(s));
  if (list.some((s) => !s)) throw new Error(`Pokémon ${id} is missing a stat`);
  return list;
}

const WITHOUT_ABILITIES = new Set([
  'lets-go-pikachu-lets-go-eevee',
  'legends-arceus',
  'legends-za',
  'mega-dimension',
]);
function abilitiesIn(id, generation, game) {
  if (generation < 3 || WITHOUT_ABILITIES.has(game)) return [];
  const slots = new Map((abilitiesNow.get(id) ?? []).map((a) => [a.slot, a]));
  const past = (abilitiesPast.get(id) ?? [])
    .filter((r) => num(r.generation_id) >= generation)
    .sort((a, b) => num(b.generation_id) - num(a.generation_id));
  for (const a of past) slots.set(a.slot, a);
  return [...slots.values()]
    .filter((a) => a.ability_id && !(a.is_hidden === '1' && generation < 5))
    .sort((a, b) => num(a.slot) - num(b.slot))
    .map((a) => (a.is_hidden === '1' ? -num(a.ability_id) : num(a.ability_id)));
}

const SPECIAL = new Set([
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'psychic',
  'dragon',
  'dark',
]);
function moveIn(m, game, generation) {
  const later = game
    ? (changes.get(m.id) ?? [])
        .filter((c) => order(c.changed_in_version_group_id) > order(game))
        .sort(
          (a, b) =>
            order(a.changed_in_version_group_id) -
            order(b.changed_in_version_group_id)
        )
    : [];
  const value = (key) => later.find((c) => c[key] !== '')?.[key] ?? m[key];
  const type = typeCode.get(value('type_id'));
  if (type === undefined) {
    throw new Error(`Move ${m.id} has a type this doesn’t know`);
  }
  const damage =
    m.damage_class_id === '1' || type === 18 || generation >= 4
      ? num(m.damage_class_id) - 1
      : SPECIAL.has(types[type])
        ? 2
        : 1;
  // [id, type, 0 status 1 physical 2 special, power, accuracy, PP, priority]
  return [
    num(m.id),
    type,
    damage,
    num(value('power')),
    num(value('accuracy')),
    num(value('pp')),
    num(m.priority),
  ];
}

// forms that only appear mid-battle, or are costumes, stand for nobody
const PASSING =
  /-(mega|gmax|primal|eternamax|totem|zen|starter|cap|cosplay|star|belle|phd|libre)(-|$)/;

// where a game is set, if the region has forms of its own
const FORMS_FROM = {
  'sun-moon': 'alola',
  'ultra-sun-ultra-moon': 'alola',
  'sword-shield': 'galar',
  'the-isle-of-armor': 'galar',
  'the-crown-tundra': 'galar',
  'legends-arceus': 'hisui',
  'scarlet-violet': 'paldea',
  'the-teal-mask': 'paldea',
  'the-indigo-disk': 'paldea',
};

function buildGame(name) {
  const vg = groupByName.get(name);
  const generation = num(vg.generation_id);
  const base = groupByName.get(BASE[name] ?? name).id;
  const dexesOf = (id) =>
    T.pokedex_version_groups
      .filter((r) => r.version_group_id === id)
      .map((r) => r.pokedex_id);
  // a game is listed with the Pokédexes of its add-ons, which are their own
  const addOns = Object.keys(BASE)
    .filter((addOn) => BASE[addOn] === name)
    .flatMap((addOn) => dexesOf(groupByName.get(addOn).id));
  const dexIds = dexesOf(vg.id).filter((id) => !addOns.includes(id));
  const roster = new Map();
  for (const [number, s] of dexIds.flatMap(dexEntries)) {
    if (!roster.has(s)) roster.set(s, number);
  }

  const learn = {};
  for (const r of learnt.get(base) ?? []) {
    const method = { 1: 0, 4: 1, 2: 2 }[r.pokemon_move_method_id] ?? 3;
    const sets = (learn[r.pokemon_id] ??= [
      new Map(),
      new Set(),
      new Set(),
      new Set(),
    ]);
    if (method === 0) {
      const at = sets[0].get(num(r.move_id));
      if (at === undefined || num(r.level) < at)
        sets[0].set(num(r.move_id), num(r.level));
    } else sets[method].add(num(r.move_id));
  }

  const known = new Set(Object.keys(learn).map((id) => speciesOf.get(id)));
  const all = [...new Set([...roster.keys(), ...known])]
    .filter((s) => s && s < REAL)
    .sort((a, b) => a - b);

  const wild = new Set(
    [vg.id, base].flatMap((id) =>
      (met.get(id) ?? [])
        .filter((e) => wildSlots.has(e.encounter_slot_id))
        .map((e) => e.pokemon_id)
    )
  );
  const region = FORMS_FROM[name];
  const locals = new Map();
  const formsOf = (s) =>
    (pokemonOf.get(String(s)) ?? []).filter((p) => !PASSING.test(p.identifier));
  const usual = (s) => {
    const forms = formsOf(s);
    return forms.find((p) => p.is_default === '1') ?? forms[0];
  };
  // the region's own form: what lives there, or comes of what does
  function localForm(s) {
    if (!region) return undefined;
    if (locals.has(s)) return locals.get(s);
    const local = formsOf(s).find(
      (p) => p.identifier.split('-').includes(region) && learn[p.id]
    );
    const from = num(speciesById.get(String(s)).evolves_from_species_id);
    const is =
      local &&
      (wild.has(local.id) ||
        !wild.has(usual(s).id) ||
        (from && localForm(from)));
    locals.set(s, is ? local : undefined);
    return locals.get(s);
  }
  const mons = all.map((s) => {
    const own = usual(s);
    const form =
      localForm(s) ??
      (learn[own.id] ? own : (formsOf(s).find((p) => learn[p.id]) ?? own));
    return [
      s,
      num(form.id),
      typesIn(form.id, generation),
      statsIn(form.id, generation),
      abilitiesIn(form.id, generation, name),
    ];
  });

  const used = new Set(
    Object.values(learn).flatMap(([level, ...rest]) => [
      ...level.keys(),
      ...rest.flatMap((set) => [...set]),
    ])
  );
  const gameCube = name === 'colosseum' || name === 'xd';
  const gameMoves = T.moves
    .filter(
      (m) =>
        used.has(num(m.id)) ||
        (!used.size &&
          num(m.generation_id) <= generation &&
          num(m.id) < REAL) ||
        (gameCube && num(m.id) >= REAL)
    )
    .map((m) => moveIn(m, vg.id, generation));
  const tms = Object.fromEntries(
    (machines.get(base) ?? []).map((r) => [
      r.move_id,
      itemIds.get(r.item_id).identifier.toUpperCase(),
    ])
  );

  const places = new Map();
  const livesAt = new Set();
  for (const e of met.get(vg.id) ?? []) {
    const place = areaPlace.get(e.location_area_id);
    if (!places.has(place)) places.set(place, new Set());
    const one = speciesOf.get(e.pokemon_id);
    places.get(place).add(one);
    if (wildSlots.has(e.encounter_slot_id)) livesAt.add(`${place}|${one}`);
  }
  for (const place of places.keys()) encounterPlaces.add(place);

  // what a form keeps from before it evolved, as the form it was then
  function kept(s, slug) {
    const from = speciesById.get(String(s)).evolves_from_species_id;
    // PokéAPI says Manaphy comes from Phione, though neither ever evolves
    if (!num(from) || s === MANAPHY) return [];
    const varieties = pokemonOf
      .get(from)
      .toSorted((a, b) => num(b.is_default) - num(a.is_default));
    const before = preEvolutionForm(
      slug,
      varieties.map((p) => p.identifier)
    );
    const { id } = varieties.find((p) => p.identifier === before);
    const [level, ...rest] = learn[id] ?? [new Map()];
    return [
      ...level.keys(),
      ...rest.flatMap((set) => [...set]),
      ...kept(num(from), before),
    ];
  }
  const learnFile = Object.fromEntries(
    mons
      .filter(([, id]) => learn[id])
      .map(([s, id]) => {
        const [level, machine, egg, other] = learn[id];
        const own = new Set([...level.keys(), ...machine, ...egg, ...other]);
        const earlier = kept(s, slugs.get(String(id))).filter(
          (move) => !own.has(move)
        );
        return [
          s,
          [
            [...level].sort((a, b) => a[1] - b[1]).flat(),
            ...[machine, egg, new Set([...other, ...earlier])].map((set) =>
              [...set].sort((a, b) => a - b)
            ),
          ],
        ];
      })
  );
  return {
    game: {
      generation,
      dexes: dexIds.map((id) => byId(T.pokedexes).get(id).identifier),
      // each species and its number in the first of them that lists it
      roster: [...roster].flat(),
      mons,
      // the forms this game has moves for; the rest aren't in it
      forms: Object.keys(learn)
        .map(Number)
        .filter((id) => id >= REAL)
        .sort((a, b) => a - b),
      moves: gameMoves,
      tms,
      places: [...places].map(([id, set]) => [
        num(id),
        // those that are only handed over there go below zero
        [...set]
          .sort((a, b) => a - b)
          .map((s) => (livesAt.has(`${id}|${s}`) ? s : -s)),
      ]),
    },
    learn: learnFile,
  };
}

const files = new Map();
for (const { identifier } of T.version_groups) {
  const { game, learn } = buildGame(identifier);
  if (!game.mons.length || !game.moves.length) {
    throw new Error(`Nothing is known about ${identifier}`);
  }
  files.set(`games/${identifier}.json`, game);
  if (!BASE[identifier] && Object.keys(learn).length)
    files.set(`learn/${identifier}.json`, learn);
}

// every game together, as things are now
files.set('games/all.json', {
  generation: GENERATIONS,
  dexes: ['national'],
  roster: species.flatMap(([id]) => [id, id]),
  mons: species.map(([id]) => {
    const own = pokemonOf.get(String(id)).find((p) => p.is_default === '1').id;
    return [
      id,
      num(own),
      typesIn(own, 99),
      statsIn(own, 99),
      abilitiesIn(own, 99, ''),
    ];
  }),
  forms: [],
  moves: T.moves
    .filter((m) => num(m.id) < REAL)
    .map((m) => moveIn(m, null, 99)),
  tms: {},
  places: [],
});

files.set('core.json', {
  types,
  charts,
  species,
  moves,
  hits,
  abilities,
  eggGroups: [...eggNames.values()].map((e) => e.identifier),
  places: T.locations
    .filter((l) => encounterPlaces.has(l.id))
    .map((l) => [
      num(l.id),
      l.identifier,
      placeName.get(l.id) ?? '',
      regions.get(l.region_id)?.identifier ?? '',
    ]),
});
files.set('more.json', {
  categories: categoryNames,
  items,
  natures,
  abilityText: Object.fromEntries(
    abilities.map(([id]) => [id, plain(abilityText.get(String(id)) ?? '')])
  ),
});
files.set('dexes.json', dexes);

/* ---------- the shape is right, so write ---------- */

await rm(OUT, { recursive: true, force: true });
await mkdir(path.join(OUT, 'games'), { recursive: true });
await mkdir(path.join(OUT, 'learn'), { recursive: true });
let total = 0;
for (const [name, data] of files) {
  const text = JSON.stringify(data);
  total += text.length;
  await writeFile(path.join(OUT, name), text + '\n');
}
console.log(`${files.size} files, ${Math.round(total / 1024)} KB`);
