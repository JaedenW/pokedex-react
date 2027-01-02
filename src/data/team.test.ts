import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import arceus from './index/games/legends-arceus.json';
import { decodeGame, type Core, type Mon, type RawGame } from './decode';
import { isHere, matesIn, pageOf } from './team';

const game = decodeGame(
  core as unknown as Core,
  arceus as unknown as RawGame,
  'legends-arceus'
);
const mate = (name: string, mon: Mon) => ({ member: { name, moves: [] }, mon });
const typhlosion = game.monBySlug.get('typhlosion')!;

describe('a team in a game', () => {
  it('has a Pokémon once, whichever name its form goes by', () => {
    const mates = [
      mate('typhlosion', typhlosion),
      mate('typhlosion-hisui', typhlosion),
    ];
    expect(matesIn(game, mates)).toEqual([mates[0]]);
  });

  it('leads to the form that is in it', () => {
    expect(pageOf(mate('typhlosion', typhlosion))).toBe('/pokemon/typhlosion');
    expect(pageOf(mate('typhlosion-hisui', typhlosion))).toBe(
      '/pokemon/typhlosion?form=typhlosion-hisui'
    );
  });

  it('may have any form when it is every game together', () => {
    const mega = { ...typhlosion, form: 10034 };
    expect(isHere(game, mega)).toBe(false);
    expect(isHere({ ...game, name: null }, mega)).toBe(true);
  });
});
