import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import platinum from './index/games/platinum.json';
import { decodeGame, type Core, type RawGame } from './decode';
import { nextInLine, spotsOf } from './places';
import { speciesOf } from './team';

const game = decodeGame(
  core as unknown as Core,
  platinum as unknown as RawGame,
  'platinum'
);

describe('where to look', () => {
  it('puts the place with most to find first, and counts what is left', () => {
    const [first, second] = spotsOf(game, new Set());
    expect(first.left.length).toBeGreaterThanOrEqual(second.left.length);
    expect(first.left).toHaveLength(first.all.length);
    const caught = new Set(first.all.map((mon) => mon.id));
    const after = spotsOf(game, caught).find((s) => s.place === first.place);
    expect(after?.left).toEqual([]);
  });

  it('knows what could evolve from what has been caught', () => {
    expect(nextInLine(game, new Set([443])).map((m) => m.name)).toEqual([
      'Gabite',
    ]);
  });

  it('finds the species of a form', () => {
    expect(speciesOf(game, 'rotom-wash')?.name).toBe('Rotom');
    expect(speciesOf(game, 'mr-mime')?.name).toBe('Mr. Mime');
    expect(speciesOf(game, 'nobody')).toBeUndefined();
  });
});
