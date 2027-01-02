import { describe, expect, it } from 'vitest';
import {
  abilityEffectIn,
  moveEffectIn,
  abilitiesInGeneration,
  damageClassIn,
  hasAbilities,
  isInGame,
  learnsetIn,
  metaIn,
  learnsMovesIn,
  movesLearnableIn,
  moveHistory,
  moveValuesIn,
  statsInGeneration,
} from './history';
import { compareVersionGroups, englishName, locationLabel } from './text';
import type { Ability, Move, MoveMeta, Pokemon } from '../types/pokeapi';

const r = (name: string) => ({ name, url: '' });
const past = (
  group: string,
  values: { power?: number; accuracy?: number; pp?: number; type?: string }
) => ({
  accuracy: values.accuracy ?? null,
  power: values.power ?? null,
  pp: values.pp ?? null,
  effect_chance: null,
  type: values.type ? r(values.type) : null,
  version_group: r(group),
});

// Tackle: 35/95 up to Gen 4, 50/100 in Gen 5 and 6, 40/100 from Gen 7
const tackle = {
  power: 40,
  accuracy: 100,
  pp: 35,
  effect_chance: null,
  type: r('normal'),
  past_values: [
    past('sun-moon', { power: 50 }),
    past('black-white', { power: 35, accuracy: 95 }),
  ],
} as unknown as Move;

describe('moveValuesIn', () => {
  it('gives the old values before the game that changed them', () => {
    expect(moveValuesIn(tackle, 'platinum')).toMatchObject({
      power: 35,
      accuracy: 95,
    });
  });

  it('takes each field from the next change that touched it', () => {
    expect(moveValuesIn(tackle, 'black-white')).toMatchObject({
      power: 50,
      accuracy: 100,
    });
  });

  it('uses the current values from the changing game onwards', () => {
    expect(moveValuesIn(tackle, 'sun-moon').power).toBe(40);
    expect(moveValuesIn(tackle, 'scarlet-violet').power).toBe(40);
    expect(moveValuesIn(tackle, null).power).toBe(40);
  });

  it('can change a move type', () => {
    const bite = {
      type: r('dark'),
      past_values: [past('gold-silver', { type: 'normal' })],
    } as unknown as Move;
    expect(moveValuesIn(bite, 'red-blue').type.name).toBe('normal');
    expect(moveValuesIn(bite, 'gold-silver').type.name).toBe('dark');
  });

  it('counts Colosseum as a Generation III game', () => {
    expect(moveValuesIn(tackle, 'colosseum').power).toBe(35);
  });
});

describe('moveHistory', () => {
  it('runs oldest first', () => {
    expect(moveHistory(tackle).map((p) => p.version_group.name)).toEqual([
      'black-white',
      'sun-moon',
    ]);
  });
});

describe('compareVersionGroups', () => {
  it('orders games by release', () => {
    expect(compareVersionGroups('emerald', 'colosseum')).toBeLessThan(0);
    expect(compareVersionGroups('xd', 'diamond-pearl')).toBeLessThan(0);
    expect(compareVersionGroups('black-white', 'x-y')).toBeLessThan(0);
  });
});

const ability = (name: string | null, slot: number, is_hidden = false) => ({
  ability: name ? r(name) : null,
  slot,
  is_hidden,
});

// Clefable: Magic Guard from Gen 4, Unaware from Gen 5
const clefable = {
  abilities: [
    ability('cute-charm', 1),
    ability('magic-guard', 2),
    ability('unaware', 3, true),
  ],
  past_abilities: [
    { generation: r('generation-iii'), abilities: [ability(null, 2)] },
    { generation: r('generation-iv'), abilities: [ability(null, 3, true)] },
  ],
} as unknown as Pokemon;

const names = (pokemon: Pokemon, generation: number) =>
  abilitiesInGeneration(pokemon, generation).map((a) => a.ability?.name);

describe('abilitiesInGeneration', () => {
  it('has none before generation 3', () => {
    expect(names(clefable, 2)).toEqual([]);
  });

  it('removes slots that were empty back then', () => {
    expect(names(clefable, 3)).toEqual(['cute-charm']);
    expect(names(clefable, 4)).toEqual(['cute-charm', 'magic-guard']);
    expect(names(clefable, 5)).toEqual([
      'cute-charm',
      'magic-guard',
      'unaware',
    ]);
  });

  it('uses the entry closest to the game when a slot changed twice', () => {
    const pokemon = {
      abilities: [ability('c', 1)],
      past_abilities: [
        { generation: r('generation-vi'), abilities: [ability('b', 1)] },
        { generation: r('generation-iv'), abilities: [ability('a', 1)] },
      ],
    } as unknown as Pokemon;
    expect(names(pokemon, 3)).toEqual(['a']);
    expect(names(pokemon, 5)).toEqual(['b']);
    expect(names(pokemon, 7)).toEqual(['c']);
  });
});

const stat = (name: string, base_stat: number) => ({
  base_stat,
  effort: 0,
  stat: r(name),
});

const clefableStats = {
  stats: [
    stat('hp', 95),
    stat('special-attack', 95),
    stat('special-defense', 90),
    stat('speed', 60),
  ],
  past_stats: [
    { generation: r('generation-i'), stats: [stat('special', 85)] },
    { generation: r('generation-v'), stats: [stat('special-attack', 85)] },
  ],
} as unknown as Pokemon;

const base = (generation: number) =>
  statsInGeneration(clefableStats, generation).map((s) => [
    s.stat.name,
    s.base_stat,
  ]);

describe('statsInGeneration', () => {
  it('leaves current stats alone', () => {
    expect(base(9)).toContainEqual(['special-attack', 95]);
  });

  it('applies changes up to and including their generation', () => {
    expect(base(5)).toContainEqual(['special-attack', 85]);
    expect(base(6)).toContainEqual(['special-attack', 95]);
  });

  it('folds the specials into one stat in generation 1', () => {
    expect(base(1)).toEqual([
      ['hp', 95],
      ['special', 85],
      ['speed', 60],
    ]);
  });
});

describe('learnsMovesIn', () => {
  const charizard = {
    moves: [
      {
        move: r('flamethrower'),
        version_group_details: [{ version_group: r('platinum') }],
      },
    ],
  } as unknown as Pokemon;

  it('finds a Pokémon outside the regional Pokédex', () => {
    expect(learnsMovesIn(charizard, 'platinum')).toBe(true);
    expect(learnsMovesIn(charizard, 'sword-shield')).toBe(false);
  });

  it('lists the moves it can learn in one game', () => {
    expect(movesLearnableIn(charizard, 'platinum')).toEqual(
      new Set(['flamethrower'])
    );
    expect(movesLearnableIn(charizard, 'sword-shield').size).toBe(0);
  });
});

describe('damageClassIn', () => {
  const move = (damageClass: string) =>
    ({ damage_class: r(damageClass) }) as unknown as Move;

  it('takes physical or special from the type before Gen 4', () => {
    expect(damageClassIn(move('physical'), 'fire', 3)).toBe('special');
    expect(damageClassIn(move('special'), 'ghost', 3)).toBe('physical');
    expect(damageClassIn(move('physical'), 'dark', 2)).toBe('special');
  });

  it('keeps the move’s own class from Gen 4, and status moves always', () => {
    expect(damageClassIn(move('physical'), 'fire', 4)).toBe('physical');
    expect(damageClassIn(move('status'), 'fire', 1)).toBe('status');
  });
});

describe('labels', () => {
  it('reads English names', () => {
    const names = [
      { name: 'Forêt', language: r('fr') },
      { name: 'Eterna Forest', language: r('en') },
    ];
    expect(englishName(names, 'eterna-forest')).toBe('Eterna Forest');
    expect(englishName([], 'eterna-forest')).toBe('Eterna Forest');
  });

  it('drops the region from a location name', () => {
    expect(locationLabel('sinnoh-route-201', 'sinnoh')).toBe('Route 201');
    expect(locationLabel('canalave-city', 'sinnoh')).toBe('Canalave City');
  });
});

describe('DLC learnsets', () => {
  const pikachu = {
    moves: [
      {
        move: r('thunderbolt'),
        version_group_details: [{ version_group: r('scarlet-violet') }],
      },
    ],
  } as unknown as Pokemon;

  it("uses the base game's learnset", () => {
    expect(movesLearnableIn(pikachu, 'the-teal-mask').has('thunderbolt')).toBe(
      true
    );
    expect(learnsMovesIn(pikachu, 'the-indigo-disk')).toBe(true);
  });

  it('does not borrow from another base game', () => {
    expect(learnsMovesIn(pikachu, 'the-isle-of-armor')).toBe(false);
  });
});

describe('moveHistory rows', () => {
  const english = { name: 'en', url: '' };
  it('keeps rows that only change the effect, and drops empty ones', () => {
    const move = {
      past_values: [
        { ...past('x-y', {}), effect_entries: [] },
        {
          ...past('black-white', {}),
          effect_entries: [
            { effect: 'Raises Sp. Atk.', short_effect: '', language: english },
          ],
        },
      ],
    } as unknown as Move;
    expect(moveHistory(move).map((row) => row.version_group.name)).toEqual([
      'black-white',
    ]);
  });
});

describe('abilities by game', () => {
  const articuno = {
    abilities: [ability('pressure', 1), ability('snow-cloak', 3, true)],
  } as unknown as Pokemon;

  it('has no hidden abilities before generation 5', () => {
    expect(names(articuno, 4)).toEqual(['pressure']);
    expect(names(articuno, 5)).toEqual(['pressure', 'snow-cloak']);
  });

  it('knows the later games without abilities', () => {
    expect(hasAbilities('legends-arceus', 8)).toBe(false);
    expect(hasAbilities('lets-go-pikachu-lets-go-eevee', 7)).toBe(false);
    expect(hasAbilities('mega-dimension', 9)).toBe(false);
    expect(hasAbilities('platinum', 4)).toBe(true);
    expect(hasAbilities('crystal', 2)).toBe(false);
    expect(hasAbilities(null, null)).toBe(true);
  });
});

describe('moves in older games', () => {
  it('reads a power of 0 as none', () => {
    const move = {
      power: 0,
      accuracy: 100,
      pp: 5,
      effect_chance: null,
      type: r('normal'),
      past_values: [past('x-y', { power: 0, pp: 10 })],
    } as unknown as Move;
    expect(moveValuesIn(move, null).power).toBeNull();
    expect(moveValuesIn(move, 'platinum').power).toBeNull();
    expect(moveHistory(move)[0].power).toBeNull();
  });

  it('keeps the class of Shadow moves, which have no older type', () => {
    const shadow = { damage_class: r('special') } as unknown as Move;
    expect(damageClassIn(shadow, 'shadow', 3)).toBe('special');
  });
});

describe('isInGame', () => {
  const pokemon = (name: string, id: number, games: string[] = []) =>
    ({
      name,
      id,
      is_default: id < 10000,
      species: r(name.split('-')[0]),
      moves: [
        {
          move: r('tackle'),
          version_group_details: games.map((g) => ({ version_group: r(g) })),
        },
      ],
    }) as unknown as Pokemon;
  const at = (game: string, generation: number, roster: string[] | null) => ({
    game,
    generation,
    roster: roster && new Set(roster),
  });

  it('trusts a learnset, then the Pokédex', () => {
    const charizard = pokemon('charizard', 6, ['platinum']);
    expect(isInGame(charizard, 1, at('platinum', 4, []))).toBe(true);
    expect(isInGame(charizard, 1, at('scarlet-violet', 9, []))).toBe(false);
    expect(isInGame(charizard, 1, at('x-y', 6, ['charizard']))).toBe(true);
  });

  it('goes by generation when the game has no Pokédex', () => {
    const lucario = pokemon('lucario', 448);
    expect(isInGame(lucario, 4, at('colosseum', 3, null))).toBe(false);
    expect(isInGame(lucario, 4, at('champions', 9, null))).toBe(true);
  });

  it('knows which games have which forms', () => {
    const roster = ['charizard', 'raichu', 'rotom'];
    const gmax = pokemon('charizard-gmax', 10196);
    expect(isInGame(gmax, 1, at('the-crown-tundra', 8, roster))).toBe(true);
    expect(isInGame(gmax, 1, at('scarlet-violet', 9, roster))).toBe(false);
    const mega = pokemon('charizard-mega-x', 10034);
    expect(isInGame(mega, 1, at('x-y', 6, roster))).toBe(true);
    expect(isInGame(mega, 1, at('sword-shield', 8, roster))).toBe(false);
    const alola = pokemon('raichu-alola', 10100, ['sun-moon']);
    expect(isInGame(alola, 1, at('platinum', 4, roster))).toBe(false);
    expect(isInGame(alola, 1, at('sun-moon', 7, roster))).toBe(true);
    expect(isInGame(alola, 1, at('legends-arceus', 8, roster))).toBe(false);
  });
});

describe('learnsetIn', () => {
  const pokemon = (moves: Record<string, string[]>) =>
    ({
      moves: Object.entries(moves).map(([name, games]) => ({
        move: r(name),
        version_group_details: games.map((g) => ({ version_group: r(g) })),
      })),
    }) as unknown as Pokemon;

  it('adds what earlier stages can learn', () => {
    const raichu = pokemon({ thunderbolt: ['platinum'] });
    const pikachu = pokemon({ 'volt-tackle': ['platinum'], pluck: ['x-y'] });
    expect([...learnsetIn([raichu, pikachu], 'platinum')]).toEqual([
      'thunderbolt',
      'volt-tackle',
    ]);
  });

  it('is empty when the Pokémon itself is not in the game', () => {
    const later = pokemon({ psychic: ['x-y'] });
    const earlier = pokemon({ tackle: ['platinum'] });
    expect(learnsetIn([later, earlier], 'platinum').size).toBe(0);
  });
});

describe('metaIn', () => {
  it('gives the chance of an effect as it was', () => {
    const meta = { ailment_chance: 30, flinch_chance: 0, stat_chance: 30 };
    expect(metaIn(meta as MoveMeta, 30, 10)).toEqual({
      ailment_chance: 10,
      flinch_chance: 0,
      stat_chance: 10,
    });
    expect(metaIn(meta as MoveMeta, 30, 30)).toEqual(meta);
    expect(metaIn(null, 30, 10)).toBeNull();
  });
});

describe('what something did in a game', () => {
  const en = { name: 'en', url: '' };
  const entry = (effect: string) => [
    { effect, short_effect: effect, language: en },
  ];

  it('takes a move’s effect from before it changed', () => {
    const move = {
      effect_entries: entry('Now.'),
      past_values: [
        {
          version_group: { name: 'x-y', url: '' },
          effect_entries: entry('Then.'),
        },
      ],
      flavor_text_entries: [],
    } as unknown as Move;
    expect(moveEffectIn(move, 'platinum').full).toBe('Then.');
    expect(moveEffectIn(move, 'x-y').full).toBe('Now.');
    expect(moveEffectIn(move, null).full).toBe('Now.');
  });

  it('falls back on the words of the game', () => {
    const move = {
      effect_entries: [],
      past_values: [],
      flavor_text_entries: [
        {
          flavor_text: 'A blow.',
          language: en,
          version_group: { name: 'x-y', url: '' },
        },
      ],
    } as unknown as Move;
    expect(moveEffectIn(move, 'x-y').short).toBe('A blow.');
  });

  it('keeps an old ability text short on its row', () => {
    const ability = {
      effect_entries: entry('Now.'),
      effect_changes: [
        {
          version_group: { name: 'black-white', url: '' },
          effect_entries: [
            { effect: 'Draws moves in. It takes no harm.', language: en },
          ],
        },
      ],
      flavor_text_entries: [],
    } as unknown as Ability;
    expect(abilityEffectIn(ability, 'platinum')).toEqual({
      short: 'Draws moves in.',
      full: 'Draws moves in. It takes no harm.',
    });
    expect(abilityEffectIn(ability, 'black-white').full).toBe('Now.');
  });
});
