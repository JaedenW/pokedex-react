import { describe, expect, it } from 'vitest';
import core from './index/core.json';
import platinum from './index/games/platinum.json';
import redBlue from './index/games/red-blue.json';
import scarletViolet from './index/games/scarlet-violet.json';
import learn from './index/learn/platinum.json';
import {
  decodeGame,
  decodeLearnsets,
  type Core,
  type GameIndex,
  type RawGame,
} from './decode';
import {
  answerTo,
  bestAnswer,
  battleStats,
  countersTo,
  coverFor,
  damage,
  strike,
  typeGaps,
  strongAgainst,
} from './battle';

const read = (raw: unknown, name: string) =>
  decodeGame(core as unknown as Core, raw as RawGame, name);
const pt = read(platinum, 'platinum');
const rb = read(redBlue, 'red-blue');
const sv = read(scarletViolet, 'scarlet-violet');
const learnsets = decodeLearnsets(learn as never);
const mon = (game: GameIndex, slug: string) => game.monBySlug.get(slug)!;
const move = (game: GameIndex, slug: string) => game.moveBySlug.get(slug)!;

describe('the damage sum', () => {
  it('matches the well-known example: Glaceon’s Ice Fang on Garchomp', () => {
    const sum = {
      level: 75,
      power: 65,
      attack: 123,
      defense: 163,
      sameType: true,
      effect: 4,
    };
    expect(damage({ ...sum, generation: 6 })).toEqual([168, 196]);
  });

  it('follows each generation’s order of rounding', () => {
    const sum = {
      level: 50,
      power: 90,
      attack: 100,
      defense: 100,
      sameType: true,
      effect: 2,
    };
    // 41 before the rest: +half for the type, doubled, then 217 to 255 of 255
    expect(damage({ ...sum, generation: 1 })).toEqual([103, 122]);
    expect(damage({ ...sum, generation: 3 })).toEqual([103, 122]);
    // the roll comes first from the fourth: 34 to 41
    expect(damage({ ...sum, generation: 4 })).toEqual([102, 122]);
  });

  it('does nothing to what is immune, and at least 1 otherwise', () => {
    const sum = {
      generation: 4,
      level: 5,
      power: 10,
      attack: 5,
      defense: 200,
      sameType: false,
    };
    expect(damage({ ...sum, effect: 0 })).toEqual([0, 0]);
    expect(damage({ ...sum, effect: 0.25 })[0]).toBe(1);
  });
});

describe('stats at level 50', () => {
  it('uses the formula of the generation', () => {
    expect(battleStats([108, 130, 95, 80, 85, 102], 4)[0]).toBe(175);
    expect(battleStats([108, 130, 95, 80, 85, 102], 4)[1]).toBe(142);
    expect(battleStats([1, 90, 45, 30, 30, 40], 4)[0]).toBe(1); // Shedinja
  });
});

describe('a hit', () => {
  it('uses the types and classes of the game', () => {
    const hit = strike(
      pt,
      mon(pt, 'garchomp'),
      move(pt, 'earthquake'),
      mon(pt, 'heatran')
    )!;
    expect(hit.effect).toBe(4);
    expect(hit.high).toBe(100); // never more than all of it
    expect(
      strike(pt, mon(pt, 'garchomp'), move(pt, 'swords-dance'), mon(pt, 'uxie'))
    ).toBeNull();
    expect(
      strike(
        rb,
        mon(rb, 'gengar'),
        move(rb, 'night-shade'),
        mon(rb, 'charizard')
      )?.fixed
    ).toBe('set');
  });

  it('leaves out moves that cost the user its turn or its life', () => {
    const best = answerTo(pt, mon(pt, 'garchomp'), mon(pt, 'milotic'), {
      learnset: learnsets.get(445),
    });
    expect(best.map((h) => h.move.slug)).not.toContain('giga-impact');
    expect(best[0].high).toBeGreaterThanOrEqual(best[1].high);
  });

  it('keeps to the moves it is given', () => {
    const best = answerTo(pt, mon(pt, 'garchomp'), mon(pt, 'milotic'), {
      moves: ['dragon-claw', 'swords-dance'],
    });
    expect(best.map((h) => h.move.slug)).toEqual(['dragon-claw']);
  });
});

describe('a team', () => {
  const team = [
    'garchomp',
    'infernape',
    'togekiss',
    'rotom',
    'lucario',
    'roserade',
  ].map((slug) => mon(pt, slug));
  it('is told what it is weakest to', () => {
    const gaps = typeGaps(pt, team);
    expect(gaps[0].type).toBe('psychic');
    expect(gaps[0].weak.map((m) => m.slug)).toEqual(['infernape', 'roserade']);
    // Levitate keeps Ground off Rotom, though Electric types fear it
    const ground = gaps.find((gap) => gap.type === 'ground')!;
    expect(ground.safe.map((m) => m.slug)).toContain('rotom');
  });

  it('is offered Pokémon that resist it and could keep up', () => {
    const fixes = coverFor(pt, team, 'ground');
    expect(fixes.length).toBeGreaterThan(3);
    for (const fix of fixes) {
      expect(pt.taken('ground', fix)).toBeLessThan(1);
      expect(fix.legendary).toBe(false);
      expect(team).not.toContain(fix);
    }
  });
});

describe('what beats something', () => {
  it('names what finishes it soonest and lasts longest', () => {
    const milotic = mon(pt, 'milotic');
    const best = countersTo(pt, learnsets, milotic);
    expect(best).toHaveLength(6);
    expect(best[0].hit.effect).toBeGreaterThan(1);
    expect(best.some(({ mon: who }) => who.legendary)).toBe(false);
    // one that lands every time is worth more than a stronger one that doesn't
    const [first] = answerTo(pt, mon(pt, 'glaceon'), mon(pt, 'garchomp'), {
      learnset: learnsets.get(471),
    });
    expect(first.move.name).toBe('Ice Beam');
  });
});

describe('attacks that do nothing', () => {
  const [from, to] = [mon(pt, 'garchomp'), mon(pt, 'staraptor')];
  it('are never the answer', () => {
    expect(bestAnswer(pt, from, to, { moves: ['earthquake'] })).toBeUndefined();
    expect(
      bestAnswer(pt, from, to, { moves: ['earthquake', 'dragon-rage'] })?.move
        .slug
    ).toBe('dragon-rage');
  });
  it('come after one of a set amount', () => {
    const hits = answerTo(pt, from, to, {
      moves: ['earthquake', 'dragon-rage'],
    });
    expect(hits.map((hit) => hit.move.slug)).toEqual([
      'dragon-rage',
      'earthquake',
    ]);
  });
});

it('weighs a move of varying power by its type', () => {
  const [best] = answerTo(pt, mon(pt, 'torterra'), mon(pt, 'golem'), {
    moves: ['tackle', 'grass-knot'],
  });
  expect(best).toMatchObject({ effect: 4, fixed: 'varies' });
  expect(best.move.slug).toBe('grass-knot');
});

it('gives Curse no type before the fifth generation', () => {
  expect(move(pt, 'curse').type).toBe('unknown');
});

describe('moves with rules of their own', () => {
  const at = (from: string, name: string, to: string) =>
    strike(pt, mon(pt, from), move(pt, name), mon(pt, to))!;

  it('counts every hit of one that hits more than once', () => {
    const { low, high, likely } = at('weavile', 'icicle-spear', 'milotic');
    expect(high).toBeGreaterThan(low * 2);
    expect(likely).toBeLessThan(high);
    expect(move(pt, 'double-kick').hits).toEqual([2, 2]);
    expect(move(pt, 'tackle').hits).toBeUndefined();
  });

  it('counts hits only for a power that is known', () => {
    const hit = (from: string, name: string, to: string) =>
      strike(sv, mon(sv, from), move(sv, name), mon(sv, to))!;
    const beatUp = hit('weavile', 'beat-up', 'gengar');
    expect(beatUp.fixed).toBe('varies');
    expect(beatUp.likely).toBeLessThan(
      hit('weavile', 'night-slash', 'gengar').likely
    );
    expect(move(sv, 'tachyon-cutter').hits).toEqual([2, 2]);
    expect(hit('archaludon', 'tachyon-cutter', 'sylveon').low).toBeGreaterThan(
      hit('archaludon', 'flash-cannon', 'sylveon').low
    );
    // 20, 40 and 60 power, as good as one of 120
    const axel = hit('weavile', 'triple-axel', 'milotic');
    expect(axel.low).toBeGreaterThan(25);
  });

  it('never counts on a move that needs a set-up', () => {
    const all = new Set(sv.moves.map((m) => m.id));
    const learnset = { level: new Map(), machine: all, egg: all, all };
    const names = answerTo(sv, mon(sv, 'weavile'), mon(sv, 'milotic'), {
      learnset,
    }).map((h) => h.move.slug);
    expect(names).toContain('night-slash');
    for (const slug of ['steel-roller', 'poltergeist', 'chloroblast'])
      expect(names).not.toContain(slug);
  });

  it('lets only what it is weak to through Wonder Guard', () => {
    const shedinja = mon(pt, 'shedinja');
    expect(pt.taken('water', shedinja)).toBe(0);
    expect(pt.taken('fire', shedinja)).toBe(2);
    expect(at('infernape', 'flamethrower', 'shedinja').high).toBe(100);
  });

  it('checks no types for a set amount in the first games', () => {
    const toss = (game: GameIndex) =>
      strike(
        game,
        mon(game, 'machamp'),
        move(game, 'seismic-toss'),
        mon(game, 'gengar')
      );
    expect(toss(rb)?.fixed).toBe('set');
    expect(toss(pt)).toBeNull();
  });
});

it('knows Freeze-Dry is strong against Water', () => {
  const { moveBySlug } = sv;
  expect(strongAgainst(sv, moveBySlug.get('freeze-dry')!)).toContain('water');
  expect(strongAgainst(sv, moveBySlug.get('ice-beam')!)).not.toContain('water');
});
