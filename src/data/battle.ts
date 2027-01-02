import { dealsFixedDamage } from '../Utils/teamPlan';
import type { GameIndex, GameMove, Learnset, Learnsets, Mon } from './decode';

/*
  Estimates for level 50 Pokémon with middling stats and nothing held: enough
  to say which answer is best, not what a particular battle will do.
*/

export const LEVEL = 50;

interface Sum {
  generation: number;
  level: number;
  power: number;
  attack: number;
  defense: number;
  sameType: boolean;
  /** 0, ¼, ½, 1, 2 or 4 */
  effect: number;
}

/** The least and most HP a hit takes, rounded as the games round it. */
export function damage(sum: Sum): [low: number, high: number] {
  const { generation, level, power, attack, defense, sameType, effect } = sum;
  if (!effect) return [0, 0];
  const base =
    Math.floor(
      Math.floor((Math.floor((2 * level) / 5 + 2) * power * attack) / defense) /
        50
    ) + 2;
  const own = (n: number) => {
    if (!sameType) return n;
    // from the fifth generation a half is rounded down, as it is everywhere
    return Math.floor(n * 1.5);
  };
  if (generation < 4) {
    const full = Math.floor(own(base) * effect);
    const least =
      generation < 3
        ? Math.floor((full * 217) / 255)
        : Math.floor((full * 85) / 100);
    return [Math.max(1, least), Math.max(1, full)];
  }
  const roll = (percent: number) =>
    Math.max(1, Math.floor(own(Math.floor((base * percent) / 100)) * effect));
  return [roll(85), roll(100)];
}

/** Stats at level 50 with average luck and no training. */
export function battleStats(stats: number[], generation: number) {
  return stats.map((base, index) => {
    // before the third generation hidden values ran to 15, not 31
    const core =
      generation < 3
        ? Math.floor(((base + 7) * 2 * LEVEL) / 100)
        : Math.floor(((2 * base + 15) * LEVEL) / 100);
    if (index) return core + 5;
    return base === 1 ? 1 : core + LEVEL + 10;
  });
}

export interface Hit {
  move: GameMove;
  effect: number;
  /** Shares of the target's health, in percent: no more than all of it */
  low: number;
  high: number;
  /**
   * Why the shares are unknown, if they are: it takes a set amount whatever
   * the target, or its power varies with the two of them
   */
  fixed: false | 'set' | 'varies';
  /** The most it is likely to take, known or not, to set it among others */
  likely: number;
}

/** "34 to 41%" */
export const percentOf = ({ low, high }: Pick<Hit, 'low' | 'high'>) =>
  low === high ? `${high}%` : `${low} to ${high}%`;

// what Low Kick, Grass Knot, Return and the like come to on a usual day
const TYPICAL_POWER = 60;

// three hits, each stronger than the last: six times the first in all
const RISING = new Set(['triple-kick', 'triple-axel']);

// special moves that a Pokémon's Defense stands up to
const ON_DEFENSE = new Set(['psyshock', 'psystrike', 'secret-sword']);

/** The types a move does more than usual to. */
export const strongAgainst = (game: GameIndex, move: GameMove) =>
  game.types.filter(
    (type) =>
      game.effect(move.type, [type]) > 1 ||
      // ice isn't, but this is
      (move.slug === 'freeze-dry' && type === 'water')
  );

/** What one move does; null when it isn't an attack. */
export function strike(
  game: GameIndex,
  from: Mon,
  move: GameMove,
  to: Mon
): Hit | null {
  if (move.damageClass === 'status') return null;
  let effect = game.taken(move.type, to);
  if (dealsFixedDamage(move.slug)) {
    // the first games checked no types for these
    if (!effect && game.generation > 1) return null;
    return { move, effect: 1, low: 0, high: 0, fixed: 'set', likely: 0 };
  }
  // it is strong against Water, which ice isn't
  if (move.slug === 'freeze-dry' && to.types.includes('water')) effect *= 4;
  const physical = move.damageClass === 'physical';
  const mine = battleStats(from.stats, game.generation);
  const theirs = battleStats(to.stats, game.generation);
  const [low, high] = damage({
    generation: game.generation,
    level: LEVEL,
    power: move.power || TYPICAL_POWER,
    attack:
      move.slug === 'body-press'
        ? mine[2]
        : move.slug === 'foul-play'
          ? theirs[1]
          : mine[physical ? 1 : 3],
    defense: theirs[physical || ON_DEFENSE.has(move.slug) ? 2 : 4],
    sameType: from.types.includes(move.type),
    effect,
  });
  // a power that isn't known is for all of its hits together
  const [least, most] = !move.power
    ? [1, 1]
    : RISING.has(move.slug)
      ? [6, 6]
      : (move.hits ?? [1, 1]);
  const share = (hp: number) =>
    // whatever hurts one with a single HP takes all of it
    theirs[0] === 1 && hp ? 100 : Math.round((100 * hp) / theirs[0]);
  // two to five hits are three, more often than not, and up to ten are six
  const usual = most > 6 ? 6 : 3;
  const likely = share(high * Math.min(most, Math.max(least, usual)));
  return move.power
    ? {
        move,
        effect,
        low: Math.min(100, share(low * least)),
        high: Math.min(100, share(high * most)),
        fixed: false,
        likely,
      }
    : { move, effect, low: 0, high: 0, fixed: 'varies', likely };
}

// they win a sum and lose a battle: the user faints, waits, or needs a set-up
// that a plain exchange of attacks doesn't give
const COSTLY = new Set([
  'explosion',
  'self-destruct',
  'misty-explosion',
  'steel-beam',
  'mind-blown',
  'final-gambit',
  'hyper-beam',
  'giga-impact',
  'blast-burn',
  'frenzy-plant',
  'hydro-cannon',
  'rock-wrecker',
  'roar-of-time',
  'eternabeam',
  'prismatic-laser',
  'meteor-assault',
  'solar-beam',
  'solar-blade',
  'sky-attack',
  'skull-bash',
  'razor-wind',
  'dream-eater',
  'future-sight',
  'doom-desire',
  'focus-punch',
  'last-resort',
  'synchronoise',
  'belch',
  'snore',
  'meteor-beam',
  'electro-shot',
  'freeze-shock',
  'ice-burn',
  'sky-drop',
  'fly',
  'dig',
  'dive',
  'bounce',
  'phantom-force',
  'shadow-force',
  'fake-out',
  'first-impression',
  'spit-up',
  'steel-roller',
  'poltergeist',
  'shell-trap',
  'chloroblast',
  'gigaton-hammer',
  'blood-moon',
]);

/** What it likely takes, when that can be told. */
const known = (hit: Hit | undefined) => (!hit || hit.fixed ? 0 : hit.likely);

/** What a hit does on average, counting the times it misses. */
const worth = ({ effect, move }: Hit, amount: number) =>
  // one of a set amount still does more than one that does nothing
  (effect ? amount : -1) * (move.accuracy ? move.accuracy / 100 : 1);

/** A Pokémon's attacks on another, the one worth most first. */
export function answerTo(
  game: GameIndex,
  from: Mon,
  to: Mon,
  { moves, learnset }: { moves?: string[]; learnset?: Learnset }
): Hit[] {
  const chosen = moves?.length
    ? moves.flatMap((slug) => game.moveBySlug.get(slug) ?? [])
    : [...(learnset?.all ?? [])]
        .flatMap((id) => game.move.get(id) ?? [])
        .filter(
          (move) =>
            !COSTLY.has(move.slug) && (!move.accuracy || move.accuracy >= 70)
        );
  // moves it was given are weighed by what is likely; of all it could know,
  // one whose damage can be told comes first
  const amount = (hit: Hit) => (moves?.length ? hit.likely : known(hit));
  return chosen
    .flatMap((move) => strike(game, from, move, to) ?? [])
    .sort(
      (a, b) =>
        worth(b, amount(b)) - worth(a, amount(a)) ||
        (b.move.accuracy || 101) - (a.move.accuracy || 101) ||
        a.move.name.localeCompare(b.move.name)
    );
}

/** The attack to use, when there is one that does anything. */
export const bestAnswer = (
  ...asked: Parameters<typeof answerTo>
): Hit | undefined => answerTo(...asked).find(({ effect }) => effect);

export interface Gap {
  type: string;
  weak: Mon[];
  /** Take less from it, or nothing */
  safe: Mon[];
}

/** The types that trouble a team, worst first. */
export function typeGaps(game: GameIndex, team: Mon[]): Gap[] {
  return game.types
    .map((type) => ({
      type,
      weak: team.filter((m) => game.taken(type, m) > 1),
      safe: team.filter((m) => game.taken(type, m) < 1),
      most: Math.max(0, ...team.map((m) => game.taken(type, m))),
    }))
    .sort(
      (a, b) =>
        b.weak.length - b.safe.length - (a.weak.length - a.safe.length) ||
        b.most - a.most
    )
    .map(({ type, weak, safe }) => ({ type, weak, safe }));
}

/** Pokémon that would take less from a type, strong enough for a full team. */
export function coverFor(game: GameIndex, team: Mon[], type: string) {
  return game.roster
    .filter(
      (mon) =>
        // by id: another form on the team is the same species
        !team.some(({ id }) => id === mon.id) &&
        !mon.legendary &&
        !mon.mythical &&
        mon.total >= 420 &&
        game.taken(type, mon) < 1
    )
    .map((mon) => {
      // one that brings more of the team's own trouble is no help
      const worst = typeGaps(game, [...team, mon])[0];
      return { mon, cost: worst.weak.length - worst.safe.length };
    })
    .sort((a, b) => a.cost - b.cost || b.mon.total - a.mon.total)
    .map(({ mon }) => mon);
}

export interface Counter {
  mon: Mon;
  hit: Hit;
}

/** Hits it takes to finish something, from the share of health each takes. */
const hitsFor = (share: number) => (share ? Math.ceil(100 / share) : 99);

/**
 * What beats a Pokémon with moves it can learn in the game: those that finish
 * it soonest while lasting longest against its best attack.
 */
export function countersTo(
  game: GameIndex,
  learnsets: Learnsets,
  foe: Mon,
  limit = 6
): Counter[] {
  const theirs = learnsets.get(foe.id);
  return game.roster
    .filter((mon) => mon.id !== foe.id && !mon.legendary && !mon.mythical)
    .flatMap((mon) => {
      const learnset = learnsets.get(mon.id);
      const hit = learnset && answerTo(game, mon, foe, { learnset })[0];
      if (!hit || !known(hit)) return [];
      const [back] = answerTo(game, foe, mon, { learnset: theirs });
      const lead = hitsFor(known(back)) - hitsFor(known(hit));
      return [{ mon, hit, lead: Math.min(lead, 4) }];
    })
    .sort(
      (a, b) =>
        b.lead - a.lead ||
        worth(b.hit, known(b.hit)) - worth(a.hit, known(a.hit)) ||
        b.mon.total - a.mon.total
    )
    .slice(0, limit)
    .map(({ mon, hit }) => ({ mon, hit }));
}

/** "2× damage", "no effect" */
export const effectLabel = (effect: number) =>
  ({
    0: 'no effect',
    0.25: '¼ damage',
    0.5: '½ damage',
    1: 'normal damage',
    2: '2× damage',
    4: '4× damage',
  })[effect] ?? `${effect}× damage`;
