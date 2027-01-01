import { matches, matchesNumber, rankMatch } from '../Utils/search';
import { getDisplayName } from '../Utils/text';
import type { GameIndex, GameMove, Learnsets, Mon } from './decode';

/*
  What the Dex, Ask and the shortcuts between pages all filter with. Filters
  are the parameters of an address: names and values, nothing else. One that
  makes no sense is left alone, so a mistyped link still shows a list.
*/

export const KINDS = [
  { id: 'pokemon', label: 'Pokémon' },
  { id: 'moves', label: 'Moves' },
  { id: 'abilities', label: 'Abilities' },
  { id: 'items', label: 'Items' },
  { id: 'types', label: 'Types' },
  { id: 'natures', label: 'Natures' },
] as const;
export type Kind = (typeof KINDS)[number]['id'];
/** All that can be looked through in the Dex. */
export const DEX_PARTS = [
  ...KINDS,
  { id: 'places', label: 'Places' },
  { id: 'more', label: 'More' },
] as const;
export type Filters = Record<string, string>;

export const STATS = [
  { id: 'hp', label: 'HP' },
  { id: 'attack', label: 'Attack' },
  { id: 'defense', label: 'Defense' },
  { id: 'sp-attack', label: 'Sp. Atk' },
  { id: 'sp-defense', label: 'Sp. Def' },
  { id: 'speed', label: 'Speed' },
] as const;

/* ---------- numbers ---------- */

export const range = (value: string) => {
  const [, low, dots, high] = /^(\d*)(\.\.)?(\d*)$/.exec(value) ?? [];
  if (!low && !high) return null;
  return {
    low: low ? Number(low) : -Infinity,
    high: high ? Number(high) : dots ? Infinity : Number(low),
  };
};

/** "90..", "..50", "40..60" or "100" */
export function inRange(value: string, number: number) {
  const wanted = range(value);
  return !wanted || (number >= wanted.low && number <= wanted.high);
}
const isRange = (value: string | undefined) =>
  value !== undefined && range(value) !== null;

function rangeLabel(value: string, unit = '') {
  const wanted = range(value);
  if (!wanted) return null;
  const { low, high } = wanted;
  if (low === high) return `${low}${unit}`;
  if (high === Infinity) return `${low}${unit} or more`;
  if (low === -Infinity) return `${high}${unit} or less`;
  return `${low} to ${high}${unit}`;
}

/* ---------- Pokémon ---------- */

const listed = (value: string | undefined) =>
  (value ?? '').split(',').filter(Boolean);

export const statOf = (mon: Mon, stat: string) =>
  stat === 'total'
    ? mon.total
    : mon.stats[STATS.findIndex((s) => s.id === stat)];

const STAT_IDS = [...STATS.map((s) => s.id), 'total'];

/** What a list is in order of, unless it is told otherwise. */
export function sortOf(kind: Kind, filters: Filters) {
  // the closest to a search is no order without one
  if (filters.sort && (filters.sort !== 'match' || filters.q)) {
    return filters.sort;
  }
  if (kind === 'pokemon') {
    return (
      STAT_IDS.find((id) => isRange(filters[id])) ??
      (filters.q ? 'match' : 'number')
    );
  }
  if (kind === 'moves') {
    if (own(MACHINE_LABEL, filters.by)) return 'tm';
    return filters.q
      ? 'match'
      : isRange(filters.accuracy)
        ? 'accuracy'
        : 'power';
  }
  return 'name';
}

export function filterMons(
  filters: Filters,
  {
    game,
    learnsets,
    named = false,
  }: {
    game: GameIndex;
    learnsets?: Learnsets;
    /** The roster is a Pokédex asked for by name, so a search stays in it */
    named?: boolean;
  }
) {
  const types = listed(filters.type);
  const learns = listed(filters.learns).flatMap(
    (slug) => game.moveBySlug.get(slug)?.id ?? -1
  );
  const place = filters.place && game.placeBySlug.get(filters.place);
  // a place the game doesn't have is home to nothing
  const lives = filters.place
    ? new Set(place ? place.mons.map((m) => m.id) : [])
    : null;
  const q = filters.q?.trim();
  // asked for by name, it may be one the game's Pokédex leaves out
  const from =
    filters.all || (!named && (q || place)) ? game.mons : game.roster;

  const found = from.filter(
    (mon) =>
      (!q ||
        (matchesNumber(q, mon.number || mon.id) ??
          matches(q, mon.name, mon.slug))) &&
      types.every((type) => mon.types.includes(type)) &&
      STAT_IDS.every((id) => inRange(filters[id], statOf(mon, id))) &&
      learns.every((move) => learnsets?.get(mon.id)?.all.has(move)) &&
      listed(filters.resists).every((t) => {
        const taken = game.taken(t, mon);
        return taken < 1;
      }) &&
      listed(filters.immune).every((t) => !game.taken(t, mon)) &&
      listed(filters.weak).every((t) => game.taken(t, mon) > 1) &&
      (!filters.ability ||
        mon.abilities.some((a) => a.slug === filters.ability)) &&
      (!filters.egg || mon.eggs.includes(filters.egg)) &&
      inRange(filters.gen, mon.generation) &&
      (!own(RANK_LABEL, filters.rank) ||
        (filters.rank === 'legendary' && mon.legendary) ||
        (filters.rank === 'mythical' && mon.mythical) ||
        (filters.rank === 'baby' && mon.baby) ||
        (filters.rank === 'ordinary' && !mon.legendary && !mon.mythical)) &&
      (!lives || lives.has(mon.id))
  );

  // the game's own Pokédex first, then whoever it leaves out
  const places = new Map(game.roster.map((mon, index) => [mon.id, index]));
  const byNumber = (a: Mon, b: Mon) =>
    (places.get(a.id) ?? Infinity) - (places.get(b.id) ?? Infinity) ||
    a.id - b.id;

  const sort = sortOf('pokemon', filters);
  if (sort === 'name')
    return found.sort((a, b) => a.name.localeCompare(b.name));
  if (STAT_IDS.includes(sort)) {
    return found.sort(
      (a, b) => statOf(b, sort) - statOf(a, sort) || a.id - b.id
    );
  }
  if (q && sort === 'match') {
    return found.sort(
      (a, b) => rankMatch(q, a.name) - rankMatch(q, b.name) || byNumber(a, b)
    );
  }
  return found.sort(byNumber);
}

/* ---------- moves ---------- */

const tmOrder = (move: GameMove) =>
  move.tm
    ? ['TM', 'TR', 'HM'].indexOf(move.tm.slice(0, 2)) * 1000 +
      Number(move.tm.slice(2))
    : 9999;

export function filterMoves(
  filters: Filters,
  { game, learnsets }: { game: GameIndex; learnsets?: Learnsets }
) {
  const types = listed(filters.type);
  const learner = filters.learner && game.monBySlug.get(filters.learner);
  const known = learner ? learnsets?.get(learner.id)?.all : undefined;
  const q = filters.q?.trim();
  const found = game.moves.filter(
    (move) =>
      (!q || matches(q, move.name, move.slug, move.tm ?? '')) &&
      (!types.length || types.includes(move.type)) &&
      (!own(CLASS_LABEL, filters.class) ||
        move.damageClass === filters.class) &&
      (!isRange(filters.power) ||
        (move.power > 0 && inRange(filters.power, move.power))) &&
      // a move that can't miss is as accurate as can be
      inRange(filters.accuracy, move.accuracy || 100) &&
      inRange(filters.pp, move.pp) &&
      inRange(filters.gen, move.generation) &&
      (!own(MACHINE_LABEL, filters.by) ||
        (filters.by === 'tm'
          ? Boolean(move.tm)
          : move.tm?.toLowerCase().startsWith(filters.by))) &&
      (filters.priority !== 'first' || move.priority > 0) &&
      (!filters.learner || (known?.has(move.id) ?? false))
  );
  const by: Record<string, (a: GameMove, b: GameMove) => number> = {
    tm: (a, b) => tmOrder(a) - tmOrder(b),
    name: () => 0,
    match: (a, b) => rankMatch(q ?? '', a.name) - rankMatch(q ?? '', b.name),
    accuracy: (a, b) => (b.accuracy || 101) - (a.accuracy || 101),
    pp: (a, b) => b.pp - a.pp,
    power: (a, b) => b.power - a.power,
  };
  const sort = sortOf('moves', filters);
  const order = Object.hasOwn(by, sort) ? by[sort] : by.power;
  return found.sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
}

/* ---------- how filters read ---------- */

export interface Token {
  key: string;
  label: string;
  /** The filters once this one is taken off */
  without: Filters;
}

const CLASS_LABEL: Record<string, string> = {
  physical: 'Physical',
  special: 'Special',
  status: 'Status',
};
const MACHINE_LABEL: Record<string, string> = {
  tm: 'Taught by a TM',
  hm: 'Taught by an HM',
  tr: 'Taught by a TR',
};
const RANK_LABEL: Record<string, string> = {
  legendary: 'Legendary',
  mythical: 'Mythical',
  baby: 'Baby',
  ordinary: 'Not Legendary',
};

/** A label for a value from the address, which may be anything. */
const own = (labels: Record<string, string>, value: string | undefined) =>
  Object.hasOwn(labels, value ?? '') ? labels[value ?? ''] : undefined;

/** Filters that hold several values, each shown on its own. */
const MANY = new Set(['type', 'learns', 'resists', 'immune', 'weak']);

function labelOf(key: string, value: string, game: GameIndex): string | null {
  const name = getDisplayName(value);
  const stat = STATS.find((s) => s.id === key);
  if (stat) {
    const label = rangeLabel(value);
    return label && `${stat.label} ${label}`;
  }
  switch (key) {
    case 'q':
      return `“${value.trim()}”`;
    case 'type':
      return name;
    case 'total':
      return rangeLabel(value) && `Stats add up to ${rangeLabel(value)}`;
    case 'learns':
      return `Learns ${game.moveBySlug.get(value)?.name ?? name}`;
    case 'learner':
      return `${game.monBySlug.get(value)?.name ?? name} can learn it`;
    case 'resists':
      return `Resists ${name}`;
    case 'immune':
      return `Immune to ${name}`;
    case 'weak':
      return `Weak to ${name}`;
    case 'ability':
      return `Has ${name}`;
    case 'egg':
      return `${name} egg group`;
    case 'gen':
      return rangeLabel(value) && `Generation ${rangeLabel(value)}`;
    case 'rank':
      return own(RANK_LABEL, value) ?? null;
    case 'place':
      return `Lives at ${game.placeBySlug.get(value)?.name ?? name}`;
    case 'all':
      return `Everything in the game`;
    case 'class':
      return own(CLASS_LABEL, value) ?? null;
    case 'power':
      return rangeLabel(value) && `Power ${rangeLabel(value)}`;
    case 'accuracy':
      return rangeLabel(value) && `Accuracy ${rangeLabel(value, '%')}`;
    case 'pp':
      return rangeLabel(value) && `PP ${rangeLabel(value)}`;
    case 'priority':
      return 'Goes first';
    case 'by':
      return own(MACHINE_LABEL, value) ?? null;
    case 'category':
      return name;
    case 'up':
    case 'down': {
      const which = STATS.find((s) => s.id === value)?.label;
      return which ? `${key === 'up' ? 'Raises' : 'Lowers'} ${which}` : null;
    }
  }
  return null;
}

export function tokensOf(filters: Filters, game: GameIndex): Token[] {
  return Object.entries(filters).flatMap(([key, value]) => {
    if (!value.trim()) return [];
    const parts = MANY.has(key) ? listed(value) : [value];
    return parts.flatMap((part): Token[] => {
      const label = labelOf(key, part, game);
      if (!label) return [];
      const { [key]: _, ...rest } = filters;
      const left = parts.filter((p) => p !== part).join(',');
      const without: Filters = {};
      for (const name of Object.keys(filters)) {
        if (name !== key) without[name] = rest[name];
        else if (left) without[name] = left;
      }
      return [{ key: `${key}-${part}`, label, without }];
    });
  });
}

const NOUN: Record<Kind, [one: string, many: string]> = {
  pokemon: ['Pokémon', 'Pokémon'],
  moves: ['move', 'moves'],
  abilities: ['ability', 'abilities'],
  items: ['item', 'items'],
  types: ['type', 'types'],
  natures: ['nature', 'natures'],
};

/** "6 Dragon Pokémon" */
export function listTitle(kind: Kind, filters: Filters, count: number) {
  const types = listed(filters.type).map((type) => getDisplayName(type));
  return [
    count.toLocaleString('en'),
    kind === 'pokemon' && filters.rank !== 'ordinary'
      ? own(RANK_LABEL, filters.rank)
      : undefined,
    kind === 'moves'
      ? own(CLASS_LABEL, filters.class)?.toLowerCase()
      : undefined,
    types.join(kind === 'moves' ? ' or ' : ' and '),
    NOUN[kind][count === 1 ? 0 : 1],
  ]
    .filter(Boolean)
    .join(' ');
}
