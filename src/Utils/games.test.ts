import { describe, expect, it } from 'vitest';
import { defaultVersion, newIn } from './games';
import type { Generation } from '../types/pokeapi';

describe('defaultVersion', () => {
  const games = ['red-japan', 'diamond', 'platinum'];
  it('takes the selected game when it is there', () => {
    expect(defaultVersion(games, [['diamond', 'pearl']])).toEqual({
      version: 'diamond',
      matches: true,
    });
  });

  it('tries the base game next', () => {
    expect(
      defaultVersion(['scarlet'], [['the-teal-mask-scarlet'], ['scarlet']])
    ).toEqual({ version: 'scarlet', matches: true });
  });

  it('falls back to the latest game, and says so', () => {
    expect(defaultVersion(games, [['sword']])).toEqual({
      version: 'platinum',
      matches: false,
    });
    expect(defaultVersion(games, [])).toEqual({
      version: 'platinum',
      matches: true,
    });
  });
});

describe('newIn', () => {
  it('leaves out Shadow moves and placeholder types', () => {
    const entry = (name: string, id: number) => ({
      name,
      url: `https://pokeapi.co/api/v2/x/${id}/`,
    });
    const generation = {
      moves: [entry('fake-out', 252), entry('shadow-rush', 10001)],
      abilities: [entry('stench', 1), entry('mountaineer', 10001)],
      types: [entry('dark', 17), entry('unknown', 19)],
    } as unknown as Generation;
    const names = Object.values(newIn(generation)).map((l) => l[0].name);
    expect(names).toEqual(['fake-out', 'stench', 'dark']);
    expect(Object.values(newIn(generation)).map((l) => l.length)).toEqual([
      1, 1, 1,
    ]);
  });
});
