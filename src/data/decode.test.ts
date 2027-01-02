import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import platinum from './index/games/platinum.json';
import redBlue from './index/games/red-blue.json';
import scarlet from './index/games/scarlet-violet.json';
import arceus from './index/games/legends-arceus.json';
import colosseum from './index/games/colosseum.json';
import ultraSun from './index/games/ultra-sun-ultra-moon.json';
import learn from './index/learn/platinum.json';
import learnSv from './index/learn/scarlet-violet.json';
import {
  decodeGame,
  decodeLearnsets,
  placesOf,
  type Core,
  type RawGame,
} from './decode';

const read = (name: string, raw: unknown) =>
  decodeGame(core as unknown as Core, raw as RawGame, name);
const pt = read('platinum', platinum);
const rb = read('red-blue', redBlue);
const sv = read('scarlet-violet', scarlet);

describe('a game’s index', () => {
  it('holds the game’s Pokédex in order', () => {
    expect(pt.roster).toHaveLength(210);
    expect(pt.roster[110]).toMatchObject({ name: 'Garchomp', number: 111 });
    expect(pt.monBySlug.get('charizard')).toMatchObject({ number: 0 });
    expect(rb.roster).toHaveLength(151);
    expect(sv.roster).toHaveLength(400);
  });

  it('lists every Pokémon when the game has no Pokédex', () => {
    const game = read('colosseum', colosseum);
    expect(game.roster.length).toBe(game.mons.length);
    expect(game.moveBySlug.get('shadow-rush')?.type).toBe('shadow');
  });

  it('has types, stats and forms as they were', () => {
    expect(pt.monBySlug.get('clefairy')?.types).toEqual(['normal']);
    expect(sv.monBySlug.get('clefairy')?.types).toEqual(['fairy']);
    // one Special stat of 65 in the first generation
    expect(rb.monBySlug.get('bulbasaur')?.stats).toEqual([
      45, 49, 49, 65, 65, 45,
    ]);
    expect(pt.monBySlug.get('rotom')?.types).toEqual(['electric', 'ghost']);
    expect(
      read('legends-arceus', arceus).monBySlug.get('zorua')?.types
    ).toEqual(['normal', 'ghost']);
  });

  it('has the forms a region has of its own', () => {
    const usum = read('ultra-sun-ultra-moon', ultraSun);
    expect(usum.monBySlug.get('sandslash')?.types).toEqual(['ice', 'steel']);
    expect(usum.monBySlug.get('pikachu')?.types).toEqual(['electric']);
    expect(pt.forms.has(10009)).toBe(true); // Rotom Wash
    expect(pt.forms.has(10100)).toBe(false); // Alolan Raichu
  });

  it('has moves as they were', () => {
    expect(pt.moveBySlug.get('thunderbolt')).toMatchObject({
      name: 'Thunderbolt',
      power: 95,
      tm: 'TM24',
      damageClass: 'special',
    });
    expect(sv.moveBySlug.get('thunderbolt')?.power).toBe(90);
    expect(rb.moveBySlug.get('bite')).toMatchObject({
      type: 'normal',
      damageClass: 'physical',
    });
  });

  it('knows which types beat which in each generation', () => {
    expect(pt.effect('ghost', ['steel'])).toBe(0.5);
    expect(sv.effect('ghost', ['steel'])).toBe(1);
    expect(rb.effect('ghost', ['psychic'])).toBe(0);
    expect(pt.effect('ice', ['dragon', 'ground'])).toBe(4);
    expect(pt.effect('shadow', ['fire'])).toBe(1);
    expect(pt.types).not.toContain('fairy');
    expect(rb.types).not.toContain('steel');
  });

  it('says what lives where', () => {
    const works = pt.places.find((p) => p.slug === 'valley-windworks');
    expect(works?.name).toBe('Valley Windworks');
    expect(works?.mons.map((m) => m.slug)).toContain('drifloon');
    expect(sv.places).toEqual([]);
  });
});

describe('learnsets', () => {
  const sets = decodeLearnsets(learn as never);
  it('separates levels from machines', () => {
    const chomp = sets.get(445)!;
    expect(chomp.machine.has(89)).toBe(true); // Earthquake
    expect(chomp.level.get(337)).toBe(33); // Dragon Claw
    expect(chomp.all.has(89)).toBe(true);
  });

  it('counts what earlier stages can pass on', () => {
    for (const id of sets.get(443)!.all)
      expect(sets.get(445)!.all.has(id)).toBe(true);
  });

  it('passes on the moves of the form each evolved from', () => {
    const scarlet = decodeLearnsets(learnSv as never);
    const knows = (id: number, move: number) => scarlet.get(id)!.all.has(move);
    expect(knows(195, 441)).toBe(false); // Quagsire, Gunk Shot
    expect(knows(980, 441)).toBe(true); // Clodsire
    expect(knows(903, 58)).toBe(false); // Sneasler, Ice Beam
    expect(knows(902, 854)).toBe(true); // Basculegion, Last Respects
  });
});

describe('where a Pokémon is found', () => {
  const found = (slug: string) => {
    const { wild, given } = placesOf(pt, pt.monBySlug.get(slug)!);
    return [wild, given].map((places) => places.map((place) => place.slug));
  };

  it('tells the wild ones from those given or traded', () => {
    expect(found('porygon')).toEqual([[], ['veilstone-city']]);
    expect(found('haunter')[1]).toContain('snowpoint-city');
    expect(found('haunter')[0]).not.toContain('snowpoint-city');
    expect(found('bidoof')[0].length).toBeGreaterThan(5);
  });
});
