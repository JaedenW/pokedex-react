import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import platinum from './index/games/platinum.json';
import learn from './index/learn/platinum.json';
import { decodeGame, decodeLearnsets, type Core, type RawGame } from './decode';
import {
  filterMons,
  filterMoves,
  inRange,
  listTitle,
  tokensOf,
  type Filters,
} from './filters';

const game = decodeGame(
  core as unknown as Core,
  platinum as unknown as RawGame,
  'platinum'
);
const learnsets = decodeLearnsets(learn as never);
const mons = (filters: Filters) =>
  filterMons(filters, { game, learnsets }).map((m) => m.name);
const moves = (filters: Filters) =>
  filterMoves(filters, { game, learnsets }).map((m) => m.name);

describe('ranges', () => {
  it('reads a least, a most, both and one number', () => {
    expect(inRange('90..', 90)).toBe(true);
    expect(inRange('90..', 89)).toBe(false);
    expect(inRange('..50', 50)).toBe(true);
    expect(inRange('40..60', 61)).toBe(false);
    expect(inRange('100', 100)).toBe(true);
    expect(inRange('fast', 1)).toBe(true); // a mistyped link filters nothing
  });
});

describe('links with something odd in them', () => {
  it('sorts as usual by an order nobody knows', () => {
    expect(moves({ sort: '__proto__' })).toEqual(moves({}));
  });
  it('lets a range it can’t read change nothing', () => {
    expect(moves({ power: 'fast' })).toEqual(moves({}));
    expect(mons({ speed: 'fast' })).toEqual(mons({}));
  });
  it('tells HMs from TMs', () => {
    expect(moves({ by: 'hm' })).toContain('Surf');
    expect(moves({ by: 'hm' })).not.toContain('Earthquake');
    expect(moves({ by: 'tm' })).toContain('Surf');
  });
});

describe('Pokémon', () => {
  it('finds nothing for a place or learner the game doesn’t have', () => {
    expect(mons({ place: 'galar-mine' })).toEqual([]);
    expect(moves({ learner: 'grookey' })).toEqual([]);
  });

  it('ignores a rank or class nobody knows', () => {
    for (const odd of ['foo', 'constructor']) {
      expect(mons({ rank: odd })).toHaveLength(210);
      expect(moves({ class: odd })).toHaveLength(game.moves.length);
      expect(tokensOf({ rank: odd }, game)).toEqual([]);
    }
  });

  it('puts the closest name first until an order is chosen', () => {
    expect(mons({ q: 'mew' })).toEqual(['Mew', 'Mewtwo']);
    const byNumber = mons({ q: 'mew', sort: 'number' });
    expect(byNumber).toEqual(
      mons({ all: '1', sort: 'number' }).filter((n) => /^Mew/.test(n))
    );
  });

  it('keeps a search in the order of the game’s Pokédex', () => {
    const found = filterMons({ q: 'a', sort: 'number' }, { game });
    const numbers = found.map((mon) => mon.number || 9999);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(numbers.at(-1)).toBe(9999);
  });

  it('searches inside a Pokédex asked for by name', () => {
    const roster = game.roster.slice(0, 3);
    const found = (q: string, named: boolean) =>
      filterMons({ q }, { game: { ...game, roster }, named }).map(
        (m) => m.name
      );
    expect(found('garchomp', true)).toEqual([]);
    expect(found('garchomp', false)).toEqual(['Garchomp']);
    expect(found('grotle', true)).toEqual(['Grotle']);
  });

  it('starts with the game’s Pokédex, in order', () => {
    expect(mons({})).toHaveLength(210);
    expect(mons({})[0]).toBe('Turtwig');
    expect(mons({ all: '1' })).toHaveLength(493);
  });

  it('keeps those with every type asked for', () => {
    expect(mons({ type: 'dragon' })).toEqual([
      'Gible',
      'Gabite',
      'Garchomp',
      'Dialga',
      'Palkia',
      'Altaria',
      'Giratina',
    ]);
    expect(mons({ type: 'dragon,steel' })).toEqual(['Dialga']);
  });

  it('puts the highest first when a stat is asked for', () => {
    const fast = mons({ speed: '110..' });
    expect(fast.slice(0, 2)).toEqual(['Jolteon', 'Crobat']);
    expect(mons({ speed: '110..', sort: 'number' })[0]).not.toBe('Jolteon');
  });

  it('finds what learns a move, takes less from a type, or is missing', () => {
    expect(mons({ learns: 'earthquake', type: 'dragon' })).toContain(
      'Garchomp'
    );
    expect(mons({ learns: 'draco-meteor,surf' })).toContain('Palkia');
    expect(mons({ resists: 'dragon' })).toContain('Lucario');
    expect(mons({ immune: 'ground' })).toContain('Staraptor');
    expect(mons({ weak: 'ice', type: 'dragon' })).toContain('Garchomp');
  });

  it('matches names, numbers, abilities, places and rank', () => {
    expect(mons({ q: 'garch' })).toEqual(['Garchomp']);
    expect(mons({ q: '111' })).toEqual(['Garchomp']);
    expect(mons({ ability: 'levitate' })).toContain('Bronzong');
    expect(mons({ place: 'valley-windworks' })).toContain('Drifloon');
    expect(mons({ rank: 'legendary' })).toContain('Uxie');
  });
});

describe('moves', () => {
  it('filters by type, class and numbers, strongest first', () => {
    expect(moves({ type: 'electric', power: '81..' })).toEqual([
      'Thunder',
      'Volt Tackle',
      'Zap Cannon',
      'Thunderbolt',
    ]);
    expect(moves({ class: 'special', type: 'dragon' })).toContain(
      'Draco Meteor'
    );
    expect(moves({ by: 'tm' })[0]).toBe('Focus Punch'); // TM01
    expect(moves({ learner: 'garchomp', type: 'ground' })).toContain(
      'Earthquake'
    );
  });
});

describe('what is shown for the filters', () => {
  it('names each one', () => {
    expect(
      tokensOf(
        { type: 'dragon', speed: '100..', learns: 'earthquake' },
        game
      ).map((t) => t.label)
    ).toEqual(['Dragon', 'Speed 100 or more', 'Learns Earthquake']);
    expect(
      tokensOf({ type: 'electric', power: '..60', by: 'tm' }, game).map(
        (t) => t.label
      )
    ).toEqual(['Electric', 'Power 60 or less', 'Taught by a TM']);
  });

  it('leaves the rest when one is taken off', () => {
    const [first] = tokensOf({ type: 'dragon,ice', q: 'x' }, game);
    expect(first.without).toEqual({ type: 'ice', q: 'x' });
  });

  it('makes a heading', () => {
    expect(listTitle('pokemon', { type: 'dragon' }, 6)).toBe(
      '6 Dragon Pokémon'
    );
    expect(listTitle('pokemon', { rank: 'legendary' }, 1)).toBe(
      '1 Legendary Pokémon'
    );
    expect(listTitle('moves', { type: 'electric', class: 'special' }, 1)).toBe(
      '1 special Electric move'
    );
  });
});
