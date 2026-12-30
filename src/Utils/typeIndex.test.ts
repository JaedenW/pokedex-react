import { describe, expect, it } from 'vitest';
import { indexTypes } from './typeIndex';
import type { Type } from '../types/pokeapi';

const type = (name: string, members: [id: number, slot: number][]) =>
  ({
    name,
    pokemon: members.map(([id, slot]) => ({
      slot,
      pokemon: { name: '', url: `https://pokeapi.co/api/v2/pokemon/${id}/` },
    })),
  }) as unknown as Type;

describe('indexTypes', () => {
  it('lists each Pokémon’s types with the main one first', () => {
    const index = indexTypes([
      type('flying', [[6, 2]]),
      type('fire', [
        [6, 1],
        [4, 1],
      ]),
    ]);
    expect(index.get(6)).toEqual(['fire', 'flying']);
    expect(index.get(4)).toEqual(['fire']);
    expect(index.get(1)).toBeUndefined();
  });
});
