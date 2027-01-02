import { TYPES } from '../Utils/typeChart';
import type { GameIndex } from './decode';
import { range, STATS, type Filters, type Kind } from './filters';

/*
  Reads a question. It knows the names of things and a few dozen words, and
  every word has to be accounted for: one it doesn't know means it can't be
  sure what was asked, so it says so rather than guess.
*/

export type Answer =
  | { type: 'list'; kind: Kind; filters: Filters }
  | { type: 'open'; kind: OpenKind; slug: string }
  | { type: 'where'; mon: string }
  | { type: 'beats'; mon: string }
  | { type: 'compare'; mons: string[] }
  | { type: 'none' };
type OpenKind = 'pokemon' | 'move' | 'ability' | 'location';

export interface Vocabulary {
  game: GameIndex;
  abilities: { slug: string; name: string }[];
}

const normalise = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // é is an e with a mark
    .toLowerCase()
    .replaceAll('♀', ' f')
    .replaceAll('♂', ' m')
    .replace(/[’']s\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
/** The same with its commas, which keep apart what is on each side. */
const inParts = (text: string) =>
  text
    .replace(/>=|≥/g, ' at least ')
    .replace(/<=|≤/g, ' at most ')
    .replaceAll('>', ' over ')
    .replaceAll('<', ' under ')
    .replace(/(\d)\+/g, '$1 or more')
    .split(',')
    .map(normalise)
    .filter(Boolean)
    .join(' , ');

// they join a sentence up without changing what is asked for
const FILLER = new Set(
  `a all an and any are be by can could do does for from get give have has i in
   is it list me my of on one ones please show some than that the their
   there they to types type what which who whose with you your game games out
   every find me all ,`.split(/\s+/)
);

const STAT_WORDS: [string, string][] = [
  ['special attack', 'sp-attack'],
  ['special defense', 'sp-defense'],
  ['special defence', 'sp-defense'],
  ['sp attack', 'sp-attack'],
  ['sp atk', 'sp-attack'],
  ['sp defense', 'sp-defense'],
  ['sp def', 'sp-defense'],
  ['hit points', 'hp'],
  ['base stat total', 'total'],
  ['stat total', 'total'],
  ['total stats', 'total'],
  ['total', 'total'],
  ['hp', 'hp'],
  ['health', 'hp'],
  ['attack', 'attack'],
  ['defense', 'defense'],
  ['defence', 'defense'],
  ['speed', 'speed'],
  ['power', 'power'],
  ['accuracy', 'accuracy'],
  ['pp', 'pp'],
];
const MOVE_ONLY = new Set([
  'power',
  'accuracy',
  'pp',
  'class',
  'by',
  'priority',
]);

// and what only a list of Pokémon can be narrowed by
const MON_ONLY = new Set([
  ...STATS.map((s) => s.id),
  'total',
  'rank',
  'resists',
  'immune',
  'weak',
  'learns',
  'ability',
  'place',
]);

/** Ways to put a limit on a number, and the range each stands for. */
const LIMITS: [RegExp, (n: number) => string][] = [
  [
    /^(?:over|above|more than|greater than|higher than|faster than)$/,
    (n) => `${n + 1}..`,
  ],
  [/^(?:under|below|less than|lower than|slower than)$/, (n) => `..${n - 1}`],
  [/^(?:at least|minimum|min|from)$/, (n) => `${n}..`],
  [/^(?:at most|up to|maximum|max)$/, (n) => `..${n}`],
  [/^(?:of|is|exactly|equal to)?$/, (n) => `${n}`],
];
const LIMIT_WORDS =
  'over|above|more than|greater than|higher than|faster than|under|below|less than|lower than|slower than|at least|minimum|min|from|at most|up to|maximum|max|of|is|exactly|equal to';
const STAT_PATTERN = STAT_WORDS.map(([word]) => word).join('|');
// "speed over 50 and under 100" and "over 50 and under 100 speed"
const BOUND =
  '(?:over|above|more than|under|below|less than|at least|at most|up to) \\d+';
const TWO_BOUNDS: [RegExp, string][] = [
  [/\bbetween (\d+) and (\d+)\b/g, 'at least $1 and at most $2'],
  [
    new RegExp(
      `\\b(${STAT_PATTERN}) (${BOUND}) (?:and|but) (${BOUND})\\b(?! (?:${STAT_PATTERN}))`,
      'g'
    ),
    '$1 $2 and $1 $3',
  ],
  [
    new RegExp(
      `\\b(${BOUND}) (?:and|but) (${BOUND}) (${STAT_PATTERN})\\b`,
      'g'
    ),
    '$1 $3 and $2 $3',
  ],
];
const NUMBER_PATTERNS = [
  // "speed over 100", "attack of 120 or more"
  new RegExp(
    `\\b(?<stat>${STAT_PATTERN}) (?:(?<limit>${LIMIT_WORDS}) )?(?<n>\\d+)(?: (?<after>or more|or higher|or above|or less|or lower|or under|plus))?\\b`
  ),
  // "over 100 speed", "100 or more speed"
  new RegExp(
    `\\b(?:(?<limit>${LIMIT_WORDS}) )?(?<n>\\d+)(?: (?<after>or more|or higher|or above|or less|or lower|or under|plus))? (?<stat>${STAT_PATTERN})\\b`
  ),
];

/** Words that stand for a filter on their own. */
const SAYINGS: [RegExp, Filters, Kind?][] = [
  [/\b(?:very )?fast\b/, { speed: '90..' }, 'pokemon'],
  [/\bslow\b/, { speed: '..50' }, 'pokemon'],
  [/\b(?:bulky|strong|powerful)\b/, { total: '480..' }, 'pokemon'],
  [/\blegendar(?:y|ies)\b/, { rank: 'legendary' }, 'pokemon'],
  [/\bmythicals?\b/, { rank: 'mythical' }, 'pokemon'],
  [/\bbab(?:y|ies)\b/, { rank: 'baby' }, 'pokemon'],
  [/\bphysical\b/, { class: 'physical' }, 'moves'],
  [/\bspecial\b/, { class: 'special' }, 'moves'],
  [/\bstatus\b/, { class: 'status' }, 'moves'],
  [
    /\b(?:priority|go(?:es)? first|move first)\b/,
    { priority: 'first' },
    'moves',
  ],
  [/\b(?:tms? (?:and|or) hms?|tms?|machines?)\b/, { by: 'tm' }, 'moves'],
  [/\bhms?\b/, { by: 'hm' }, 'moves'],
  [/\btrs?\b/, { by: 'tr' }, 'moves'],
];

// the same words, said of moves
const OF_MOVES: typeof SAYINGS = [
  [/\b(?:very )?fast\b/, { priority: 'first' }, 'moves'],
  [/\b(?:strong|powerful)\b/, { power: '80..' }, 'moves'],
];

const TYPE_WORD = `(${TYPES.join('|')})`;
// "fire", "fire and water", "fire, water and ice"
const TYPES_WORD = `${TYPE_WORD}(?:(?: , and| ,| and) ${TYPE_WORD})*`;
/** What two ranges have in common; null when that is nothing. */
function overlap(one: string, other: string) {
  const [a, b] = [range(one), range(other)];
  if (!a || !b) return null;
  const low = Math.max(a.low, b.low);
  const high = Math.min(a.high, b.high);
  if (low > high) return null;
  const end = (n: number) => (Number.isFinite(n) ? n : '');
  return low === high ? `${low}` : `${end(low)}..${end(high)}`;
}
const add = (filters: Filters, key: string, value: string) => {
  filters[key] = filters[key] ? `${filters[key]},${value}` : value;
};

interface Name {
  kind: OpenKind;
  slug: string;
  words: string;
}

let known: { game: GameIndex; names: Map<string, Name[]> } | undefined;
function namesIn({ game, abilities }: Vocabulary) {
  if (known?.game === game) return known.names;
  const names = new Map<string, Name[]>();
  const put = (kind: OpenKind, slug: string, name: string) => {
    for (const words of new Set([normalise(name), normalise(slug)])) {
      if (words)
        names.set(words, [...(names.get(words) ?? []), { kind, slug, words }]);
    }
  };
  game.mons.forEach((m) => put('pokemon', m.slug, m.name));
  game.moves.forEach((m) => put('move', m.slug, m.name));
  game.places.forEach((p) => put('location', p.slug, p.name));
  abilities.forEach((a) => put('ability', a.slug, a.name));
  known = { game, names };
  return names;
}

// moves that share a name with something people ask about more often
const COMMON = new Set([...TYPES, 'counter']);
const LEARNS = /^(?:learn(?:s|ing)?|know(?:s|ing)?)$/;
const HAS = /^(?:with|has|have|having)$/;

/** Finds the names in a sentence, longest first, and takes them out of it. */
function takeNames(text: string, names: Map<string, Name[]>) {
  const words = text.split(' ');
  const found: Name[][] = [];
  const rest: string[] = [];
  // "psychic types" are a type; what "learns psychic" knows a move
  const isName = (from: number, phrase: string) =>
    !COMMON.has(phrase) ||
    (!/^(?:types?|moves?|attacks)$/.test(words[from + 1] ?? '') &&
      (LEARNS.test(words[from - 1] ?? '') ||
        (HAS.test(words[from - 1] ?? '') &&
          !words.slice(from).some((word) => /^types?$/.test(word))) ||
        // "learns surf and psychic"
        (rest.at(-1) === 'and' &&
          rest.at(-2) === '@' &&
          rest.some((word) => LEARNS.test(word)))));
  for (let i = 0; i < words.length;) {
    let length = Math.min(5, words.length - i);
    let hit: Name[] | undefined;
    for (; length; length--) {
      const phrase = words.slice(i, i + length).join(' ');
      hit = isName(i, phrase) ? names.get(phrase) : undefined;
      if (hit) break;
    }
    if (hit) {
      found.push(hit);
      rest.push('@');
      i += length;
    } else rest.push(words[i++]);
  }
  return { found, rest: rest.join(' ') };
}

export function ask(question: string, vocabulary: Vocabulary): Answer {
  const text = normalise(question);
  if (!text) return { type: 'none' };
  const names = namesIn(vocabulary);
  const whole = names.get(text)?.[0];
  if (whole) return { type: 'open', kind: whole.kind, slug: whole.slug };

  const filters: Filters = {};
  let kind: Kind | undefined;
  let left = inParts(question);
  // two limits that leave nothing between them, or two answers to one question
  let muddled = false;
  type Use = (match: RegExpExecArray) => void;
  const takeOne = (pattern: RegExp, use: Use) => {
    const match = pattern.exec(left);
    if (!match) return false;
    use(match);
    left =
      `${left.slice(0, match.index)} ${left.slice(match.index + match[0].length)}`
        .replace(/ +/g, ' ')
        .trim();
    return true;
  };
  const take = (pattern: RegExp, use: Use) => {
    while (takeOne(pattern, use));
  };

  // numbers first: "special attack" is a stat before "special" is a class
  for (const [pattern, said] of TWO_BOUNDS) left = left.replace(pattern, said);
  // whichever comes first, or "80 power 100 accuracy" would swap the two
  const firstNumber = () =>
    NUMBER_PATTERNS.flatMap((pattern) => {
      const at = left.search(pattern);
      return at < 0 ? [] : [{ pattern, at }];
    }).sort((a, b) => a.at - b.at)[0]?.pattern;
  for (let pattern; (pattern = firstNumber());) {
    takeOne(pattern, ({ groups = {} }) => {
      const stat = STAT_WORDS.find(([word]) => word === groups.stat)![1];
      const n = Number(groups.n);
      const value = /more|higher|above|plus/.test(groups.after ?? '')
        ? `${n}..`
        : /less|lower|under/.test(groups.after ?? '')
          ? `..${n}`
          : LIMITS.find(([word]) => word.test(groups.limit ?? ''))![1](n);
      const both = filters[stat] ? overlap(filters[stat], value) : value;
      if (both) filters[stat] = both;
      else muddled = true;
      if (MOVE_ONLY.has(stat)) kind = 'moves';
    });
  }
  take(/\bgen(?:eration)? (\d)\b/, ([, n]) => {
    if (filters.gen && filters.gen !== n) muddled = true;
    filters.gen = n;
  });

  // what a type does to them, before a type is taken as theirs
  for (const [words, key] of [
    ['(?:resists?|resistant to|resisting)', 'resists'],
    ['(?:immune to|unaffected by)', 'immune'],
    ['(?:weak to|weak against|hurt by)', 'weak'],
  ]) {
    take(new RegExp(`\\b${words} (${TYPES_WORD})\\b`), ([, types]) => {
      for (const [type] of types.matchAll(new RegExp(TYPE_WORD, 'g')))
        add(filters, key, type);
      kind = 'pokemon';
    });
  }

  const named = takeNames(left, names);
  left = named.rest;
  const pick = (of: OpenKind) =>
    named.found.flatMap((all) => all.find((name) => name.kind === of) ?? []);
  const mons = pick('pokemon');
  const moves = pick('move').filter(
    (m) => !mons.some((p) => p.words === m.words)
  );
  // a name is taken as one thing, the likeliest it could be
  const taken = new Set([...mons, ...moves].map((name) => name.words));
  const free = (name: Name) => !taken.has(name.words);
  const abilities = pick('ability').filter(free);
  abilities.forEach((name) => taken.add(name.words));
  const places = pick('location').filter(free);
  const only = (pattern: RegExp) => pattern.test(left);

  if (
    named.found.length === 1 &&
    !Object.keys(filters).length &&
    only(
      /^(?:(?:what|who|which)(?: type)? is|tell me about|show me) (?:the )?(?:move |ability |pokemon )?@$|^what does (?:the )?(?:move |ability )?@ do$|^(?:the )?@ (?:move|ability)$/
    )
  ) {
    const [[{ kind: of, slug }]] = named.found;
    return { type: 'open', kind: of, slug };
  }

  if (
    mons.length === 1 &&
    named.found.length === 1 &&
    !Object.keys(filters).length
  ) {
    const mon = mons[0].slug;
    if (
      only(
        /^(?:where (?:is|are|can i (?:find|catch|get)|do i (?:find|catch|get)|to (?:find|catch|get))|how (?:to|do i|can i) (?:get|find|catch)|find|catch|get) (?:a |an |the )?@$/
      )
    ) {
      return { type: 'where', mon };
    }
    if (
      only(
        /^(?:(?:what|who|which pokemon) (?:beats|counters|can beat|is good against|to use against)|how (?:to|do i|can i) (?:beat|counter|defeat|win against)|beat|counter|counters (?:for|to)|against) @$/
      ) ||
      only(/^@ (?:counters?|weakness(?:es)?)$/)
    ) {
      return { type: 'beats', mon };
    }
  }
  if (
    mons.length > 1 &&
    mons.length === named.found.length &&
    only(
      /^(?:compare |which is (?:better|faster) |is )?@(?:(?: ,)?(?: (?:or|vs|versus|and|against|with|better than|faster than))? @)+$/
    )
  ) {
    return { type: 'compare', mons: [...new Set(mons.map((m) => m.slug))] };
  }

  // a yes or no isn't something to list
  if (/^(?:is|are) (?!there )/.test(text)) return { type: 'none' };

  const asksForMoves = /\b(?:moves?|attacks|tms?|hms?|trs?|machines?)\b/.test(
    text
  );
  const onlyMoves = asksForMoves && !/\b(?:pokemon|mons?)\b/.test(text);
  for (const [pattern, means, about] of onlyMoves
    ? [...OF_MOVES, ...SAYINGS]
    : SAYINGS) {
    take(pattern, () => {
      // a number that was given says it better
      for (const [key, value] of Object.entries(means)) {
        if (filters[key] && filters[key] !== value && !range(value))
          muddled = true;
        filters[key] ??= value;
      }
      kind ??= about;
    });
  }
  take(/\b(?:moves?|attacks)\b/, () => (kind = 'moves'));
  take(/\b(?:pokemon|mons?)\b/, () => (kind ??= 'pokemon'));
  // a move has one type, so either will do; a Pokémon is asked to have both
  if (kind === 'moves') {
    left = left.replace(
      new RegExp(`\\b${TYPE_WORD}(?: ,)? or (?=${TYPE_WORD}\\b)`, 'g'),
      '$1 '
    );
  }
  take(new RegExp(`\\b${TYPE_WORD}s?\\b`), ([, type]) => {
    if (kind === 'moves' || (filters.type ?? '').split(',').length < 3) {
      add(filters, 'type', type);
    }
  });

  if (mons.length) {
    // the moves of one Pokémon
    if (mons.length > 1 || moves.length || !asksForMoves)
      return { type: 'none' };
    kind = 'moves';
    filters.learner = mons[0].slug;
  } else if (moves.length) {
    kind = 'pokemon';
    filters.learns = moves.map((m) => m.slug).join(',');
  }
  // there is room for one of each
  if (abilities.length > 1 || places.length > 1) return { type: 'none' };
  if (abilities.length) {
    kind ??= 'pokemon';
    filters.ability = abilities[0].slug;
  }
  if (places.length) {
    kind ??= 'pokemon';
    filters.place = places[0].slug;
  }
  if (Object.keys(filters).some((key) => MOVE_ONLY.has(key))) kind = 'moves';
  kind ??=
    filters.type ||
    filters.gen ||
    filters.total ||
    STATS.some((s) => filters[s.id])
      ? 'pokemon'
      : undefined;

  take(/@/, () => undefined);
  take(
    /\b(?:learns?|knows?|teach(?:es)?|lives?|found|at|yet|having|damage)\b/,
    () => undefined
  );
  // which Pokémon know moves of some kind is more than a list can be asked
  if (
    kind === 'moves' &&
    !filters.learner &&
    /\b(?:pokemon|mons?|who|whose|learns?|knows?)\b(?! moves)/.test(text)
  ) {
    return { type: 'none' };
  }
  // part of the question would go unanswered
  if (kind === 'moves' && Object.keys(filters).some((k) => MON_ONLY.has(k))) {
    return { type: 'none' };
  }
  const strange = left.split(' ').filter((word) => word && !FILLER.has(word));
  if (muddled || strange.length || !kind || !Object.keys(filters).length) {
    return { type: 'none' };
  }
  return { type: 'list', kind, filters };
}

/* ---------- slips of the finger ---------- */

function distance(a: string, b: string) {
  let before = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) {
      now[j] = Math.min(
        before[j] + 1,
        now[j - 1] + 1,
        before[j - 1] + Number(a[i - 1] !== b[j - 1])
      );
    }
    before = now;
  }
  return before[b.length];
}

/** The names nearest to one that isn't right, best first. */
export function closest(query: string, names: string[], limit = 5) {
  const wanted = normalise(query);
  if (wanted.length < 3) return [];
  return names
    .map((name) => ({ name, off: distance(wanted, normalise(name)) }))
    .filter(({ off }) => off <= Math.max(1, Math.floor(wanted.length / 3)))
    .sort((a, b) => a.off - b.off || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ name }) => name);
}
