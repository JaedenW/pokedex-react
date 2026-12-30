import { describe, expect, it } from 'vitest';
import { changesIn } from './historyChanges';
import type { Pokemon } from '../../types/pokeapi';

const named = (name: string) => ({ name, url: '' });
const type = (name: string, slot = 1) => ({ slot, type: named(name) });
const stat = (name: string, base_stat: number) => ({
  base_stat,
  effort: 0,
  stat: named(name),
});
const ability = (name: string, slot: number, is_hidden = false) => ({
  ability: named(name),
  slot,
  is_hidden,
});

// Clefable: Normal until Generation VI, which also raised a stat
const clefable = {
  types: [type('fairy')],
  past_types: [{ generation: named('generation-v'), types: [type('normal')] }],
  stats: [stat('special-attack', 95)],
  past_stats: [
    { generation: named('generation-v'), stats: [stat('special-attack', 85)] },
  ],
  abilities: [ability('cute-charm', 1), ability('unaware', 3, true)],
  past_abilities: [
    {
      generation: named('generation-iv'),
      abilities: [{ ability: null, slot: 3, is_hidden: true }],
    },
  ],
} as unknown as Pokemon;

describe('changesIn', () => {
  it('says how types and stats changed', () => {
    expect(changesIn(clefable, 6, 1)).toEqual([
      'Its type went from Normal to Fairy.',
      'Sp. Atk went from 85 to 95.',
    ]);
  });

  it('names a hidden ability when it arrives', () => {
    expect(changesIn(clefable, 5, 1)).toEqual([
      'Gained Unaware as a hidden ability.',
    ]);
  });

  it('is empty when nothing changed, and where a Pokémon began', () => {
    expect(changesIn(clefable, 7, 1)).toEqual([]);
    expect(changesIn(clefable, 6, 6)).toEqual([]);
  });
});
