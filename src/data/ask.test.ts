import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import platinum from './index/games/platinum.json';
import { decodeGame, type Core, type RawGame } from './decode';
import { ask, closest, type Answer } from './ask';

const game = decodeGame(
  core as unknown as Core,
  platinum as unknown as RawGame,
  'platinum'
);
const abilities = (core as unknown as Core).abilities.map(([, slug, name]) => ({
  slug,
  name,
}));
const read = (text: string) => ask(text, { game, abilities });
const list = (kind: string, filters: Record<string, string>) => ({
  type: 'list',
  kind,
  filters,
});

// what people type, and what it should be read as
const SAMPLES: [string, unknown][] = [
  ['base stat total over 500', list('pokemon', { total: '501..' })],
  [
    'dragon total over 600',
    list('pokemon', { type: 'dragon', total: '601..' }),
  ],
  ['gen 4', list('pokemon', { gen: '4' })],
  ['gen 4 moves', list('moves', { gen: '4' })],
  [
    'pokemon weak to ice dragon type',
    list('pokemon', { weak: 'ice', type: 'dragon' }),
  ],
  ['weak to fire, steel and ice', list('pokemon', { weak: 'fire,steel,ice' })],
  ['surf move', { type: 'open', kind: 'move', slug: 'surf' }],
  [
    'electric moves over 80 power',
    list('moves', { type: 'electric', power: '81..' }),
  ],
  [
    'dragons with over 100 Speed',
    list('pokemon', { type: 'dragon', speed: '101..' }),
  ],
  ['psychic types', list('pokemon', { type: 'psychic' })],
  ['psychic moves', list('moves', { type: 'psychic' })],
  ['who learns psychic', list('pokemon', { learns: 'psychic' })],
  ['how do i counter garchomp', { type: 'beats', mon: 'garchomp' }],
  ['fire types', list('pokemon', { type: 'fire' })],
  ['ice pokemon', list('pokemon', { type: 'ice' })],
  ['Ice and Water Pokémon', list('pokemon', { type: 'ice,water' })],
  ['fast pokemon with over 120 speed', list('pokemon', { speed: '121..' })],
  ['strong fire moves', list('moves', { type: 'fire', power: '80..' })],
  ['fast moves', list('moves', { priority: 'first' })],
  ['bulky moves', { type: 'none' }],
  [
    'pokemon with levitate that learn earthquake',
    list('pokemon', { ability: 'levitate', learns: 'earthquake' }),
  ],
  ['does garchomp know the move surf', { type: 'none' }],
  ['fast pokemon', list('pokemon', { speed: '90..' })],
  ['fast steel types', list('pokemon', { speed: '90..', type: 'steel' })],
  ['slow rock pokemon', list('pokemon', { speed: '..50', type: 'rock' })],
  ['bulky water types', list('pokemon', { total: '480..', type: 'water' })],
  ['pokemon with at least 120 attack', list('pokemon', { attack: '120..' })],
  ['attack above 120', list('pokemon', { attack: '121..' })],
  ['speed under 40', list('pokemon', { speed: '..39' })],
  ['special attack of 130 or more', list('pokemon', { 'sp-attack': '130..' })],
  ['who learns Earthquake', list('pokemon', { learns: 'earthquake' })],
  ['what can learn surf and fly', list('pokemon', { learns: 'surf,fly' })],
  [
    'ground types that learn stone edge',
    list('pokemon', { type: 'ground', learns: 'stone-edge' }),
  ],
  ['which pokemon resist ice', list('pokemon', { resists: 'ice' })],
  [
    'dragons that resist ice',
    list('pokemon', { type: 'dragon', resists: 'ice' }),
  ],
  ['pokemon immune to ground', list('pokemon', { immune: 'ground' })],
  ['weak to fire', list('pokemon', { weak: 'fire' })],
  [
    'steel types weak to fighting',
    list('pokemon', { type: 'steel', weak: 'fighting' }),
  ],
  ['legendary pokemon', list('pokemon', { rank: 'legendary' })],
  ['legendary dragons', list('pokemon', { rank: 'legendary', type: 'dragon' })],
  ['mythical pokemon', list('pokemon', { rank: 'mythical' })],
  ['baby pokemon', list('pokemon', { rank: 'baby' })],
  ['pokemon with levitate', list('pokemon', { ability: 'levitate' })],
  [
    'what lives in Valley Windworks',
    list('pokemon', { place: 'valley-windworks' }),
  ],
  ['generation 1 fire types', list('pokemon', { gen: '1', type: 'fire' })],
  [
    'physical fighting moves',
    list('moves', { class: 'physical', type: 'fighting' }),
  ],
  ['status moves', list('moves', { class: 'status' })],
  ['priority moves', list('moves', { priority: 'first' })],
  ['ice tms', list('moves', { by: 'tm', type: 'ice' })],
  ['moves with 100 accuracy', list('moves', { accuracy: '100' })],
  [
    'water moves under 60 power',
    list('moves', { type: 'water', power: '..59' }),
  ],
  ['what moves does garchomp learn', list('moves', { learner: 'garchomp' })],
  ['garchomp fire moves', list('moves', { learner: 'garchomp', type: 'fire' })],
  ['what beats Milotic', { type: 'beats', mon: 'milotic' }],
  ['how do i beat garchomp?', { type: 'beats', mon: 'garchomp' }],
  ['Milotic counters', { type: 'beats', mon: 'milotic' }],
  ['where is Drifloon', { type: 'where', mon: 'drifloon' }],
  ['where can i catch munchlax', { type: 'where', mon: 'munchlax' }],
  ['how to get mr. mime', { type: 'where', mon: 'mr-mime' }],
  [
    'Garchomp or Salamence',
    { type: 'compare', mons: ['garchomp', 'salamence'] },
  ],
  [
    'garchomp vs salamence vs dragonite',
    { type: 'compare', mons: ['garchomp', 'salamence', 'dragonite'] },
  ],
  [
    'compare lucario and infernape',
    { type: 'compare', mons: ['lucario', 'infernape'] },
  ],
  ['garchomp', { type: 'open', kind: 'pokemon', slug: 'garchomp' }],
  ['Earthquake', { type: 'open', kind: 'move', slug: 'earthquake' }],
  ['levitate', { type: 'open', kind: 'ability', slug: 'levitate' }],
  [
    'valley windworks',
    { type: 'open', kind: 'location', slug: 'valley-windworks' },
  ],
  [
    'moves with 80 power, 100 accuracy',
    list('moves', { power: '80', accuracy: '100' }),
  ],
  ['80 power 100 accuracy', list('moves', { power: '80', accuracy: '100' })],
  ['pokemon weak to fire and water', list('pokemon', { weak: 'fire,water' })],
  ['pokemon weak to fire or water', { type: 'none' }],
  ['fire or water pokemon', { type: 'none' }],
  ['fire or water moves', list('moves', { type: 'fire,water' })],
  ['speed over 50 and under 100', list('pokemon', { speed: '51..99' })],
  ['attack between 80 and 90', list('pokemon', { attack: '80..90' })],
  ['speed over 100 and under 50', { type: 'none' }],
  ['speed > 100', list('pokemon', { speed: '101..' })],
  ['pokemon with 120+ attack', list('pokemon', { attack: '120..' })],
  ['speed <= 30', list('pokemon', { speed: '..30' })],
  ['legendary and mythical pokemon', { type: 'none' }],
  ['gen 1 and gen 2 pokemon', { type: 'none' }],
  ['hm moves', list('moves', { by: 'hm' })],
  ['tms and hms', list('moves', { by: 'tm' })],
  ['what is surf', { type: 'open', kind: 'move', slug: 'surf' }],
  ['what type is surf', { type: 'open', kind: 'move', slug: 'surf' }],
  ['what is levitate', { type: 'open', kind: 'ability', slug: 'levitate' }],
  [
    'what does levitate do',
    { type: 'open', kind: 'ability', slug: 'levitate' },
  ],
  ['is surf a water move', { type: 'none' }],
  ['pokemon that learn fire moves', { type: 'none' }],
  ['pokemon with priority moves', { type: 'none' }],
  [
    'pokemon with levitate that are psychic',
    list('pokemon', { ability: 'levitate', type: 'psychic' }),
  ],
  ['who learns surf and psychic', list('pokemon', { learns: 'surf,psychic' })],
  ['garchomp, salamence', { type: 'compare', mons: ['garchomp', 'salamence'] }],
  // said to be beyond it, rather than guessed at
  ['who is the best pokemon ever made', { type: 'none' }],
  ['how do i get past the third gym', { type: 'none' }],
  ['can you order me a pizza', { type: 'none' }],
  ['what is the weather', { type: 'none' }],
  ['electric moves by candlelight', { type: 'none' }],
];

describe('questions', () => {
  it.each(SAMPLES)('%s', (text, answer) => {
    expect(read(text)).toEqual(answer as Answer);
  });

  it('has nothing to say to a blank', () => {
    expect(read('  ')).toEqual({ type: 'none' });
  });
});

describe('the closest names', () => {
  it('forgives a slip', () => {
    const names = game.mons.map((m) => m.name);
    expect(closest('garchmop', names)[0]).toBe('Garchomp');
    expect(closest('pikachoo', names)[0]).toBe('Pikachu');
    expect(closest('zzzzzzzzz', names)).toEqual([]);
  });
});
