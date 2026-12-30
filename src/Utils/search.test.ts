import { describe, expect, it } from 'vitest';
import { matches, matchesNumber, rankMatch, searchNames } from './search';

describe('rankMatch', () => {
  it('prefers exact, then prefix, then word-start, then substring', () => {
    expect(rankMatch('pikachu', 'pikachu')).toBe(0);
    expect(rankMatch('pika', 'pikachu')).toBe(1);
    expect(rankMatch('mime', 'mr-mime')).toBe(2);
    expect(rankMatch('kach', 'pikachu')).toBe(3);
    expect(rankMatch('zzz', 'pikachu')).toBe(Infinity);
  });

  it('ignores case, hyphens and punctuation', () => {
    expect(rankMatch('Mr. Mime', 'mr-mime')).toBe(0);
    expect(rankMatch('ho oh', 'ho-oh')).toBe(0);
    expect(rankMatch('farfetchd', "farfetch'd")).toBe(0);
  });

  it('does not match an empty query', () => {
    expect(rankMatch('  ', 'pikachu')).toBe(Infinity);
  });
});

describe('searchNames', () => {
  const species = [
    {
      name: 'charcadet',
      url: 'https://pokeapi.co/api/v2/pokemon-species/935/',
    },
    { name: 'charizard', url: 'https://pokeapi.co/api/v2/pokemon-species/6/' },
    { name: 'charmander', url: 'https://pokeapi.co/api/v2/pokemon-species/4/' },
    {
      name: 'pecharunt',
      url: 'https://pokeapi.co/api/v2/pokemon-species/1025/',
    },
  ];

  it('lists lower Pokédex numbers first among equal matches', () => {
    expect(searchNames('char', species, 10).map((s) => s.name)).toEqual([
      'charmander',
      'charizard',
      'charcadet',
      'pecharunt',
    ]);
  });

  it('respects the limit and drops non-matches', () => {
    expect(searchNames('char', species, 2)).toHaveLength(2);
    expect(searchNames('xyz', species, 5)).toEqual([]);
  });

  it('works without urls', () => {
    const names = [{ name: 'tackle' }, { name: 'tail-whip' }];
    expect(searchNames('ta', names, 5).map((n) => n.name)).toEqual([
      'tackle',
      'tail-whip',
    ]);
  });
});

describe('accents and labels', () => {
  it('ignores accents', () => {
    expect(rankMatch('Poké Ball', 'poke-ball')).toBe(0);
    expect(rankMatch('Flabébé', 'flabebe')).toBe(0);
  });

  it('also matches the label an entry is shown with', () => {
    const guides = [
      { name: 'nature', label: 'Natures' },
      { name: 'egg-group', label: 'Egg groups' },
      { name: 'legends-za', label: 'Legends: Z-A' },
    ];
    const find = (query: string) =>
      searchNames(query, guides, 5).map((g) => g.name);
    expect(find('natures')).toEqual(['nature']);
    expect(find('egg groups')).toEqual(['egg-group']);
    expect(find('z-a')).toEqual(['legends-za']);
  });
});

describe('matches', () => {
  it('lets everything through until something is typed', () => {
    expect(matches('', 'tackle')).toBe(true);
    expect(matches('   ', 'tackle')).toBe(true);
    expect(matches('zzz', 'tackle')).toBe(false);
    expect(matches('tac', 'x', 'tackle')).toBe(true);
  });

  it('ignores where the spaces and slashes are', () => {
    expect(matches('tm 24', 'tm24')).toBe(true);
    expect(matches('hooh', 'ho-oh')).toBe(true);
    expect(matches('red  blue', 'Red / Blue')).toBe(true);
    expect(matches('red/blue', 'red-blue')).toBe(true);
  });
});

describe('matchesNumber', () => {
  it('reads numbers the way they are printed', () => {
    expect(matchesNumber('#025', 25)).toBe(true);
    expect(matchesNumber('025', 25)).toBe(true);
    expect(matchesNumber('025', 250)).toBe(false);
    expect(matchesNumber('02', 25)).toBe(true);
    expect(matchesNumber('25', 25)).toBe(true);
    expect(matchesNumber('25', 251)).toBe(true);
    expect(matchesNumber('25', 125)).toBe(false);
  });

  it('is not for names', () => {
    expect(matchesNumber('pikachu', 25)).toBeNull();
    expect(matchesNumber('#', 25)).toBeNull();
  });
});
