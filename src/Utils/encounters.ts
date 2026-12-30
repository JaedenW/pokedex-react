import type { EncounterDetail } from '../types/pokeapi';
import { groupBy } from './groupBy';
import { getDisplayName, versionLabel } from './text';

/** One way of meeting a Pokémon, with the chance of it in that situation. */
export interface EncounterLine {
  method: string;
  /** What has to be true, e.g. "Morning or Day"; empty when nothing does */
  when: string;
  minLevel: number;
  maxLevel: number;
  chance: number;
}

/*
  A condition is a group and one of its values, such as "time-morning". Only
  one value of a group can apply at a time, so their chances never add up.
*/
const GROUPS = [
  'swarm',
  'time-minute',
  'time',
  'radar',
  'slot2',
  'radio',
  'season',
  'weather',
  'weekday',
  'starter',
  'tv-option',
  'story-progress',
  'item',
  'trade',
  'coins',
  'friend-safari-slot',
  'great-marsh-daily-slot',
  'honey-tree-group',
  'headbutt-tree',
  'backlot',
  'bug-catching-contest',
  'save-data',
  'alolan-diglett-found',
  'johto-safari-blocks',
  'max-den-rarity',
  'max-den-rating',
  'berry-tree-type',
  'trash-can-type',
];

// every value these groups have, so one of them always applies
const ALWAYS_ONE_OF: Record<string, string[]> = {
  time: ['morning', 'day', 'night'],
  season: ['spring', 'summer', 'autumn', 'winter'],
  weekday: [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ],
};

/** Whether the values cover every situation there is. */
const coversAll = (group: string, conditions: Iterable<string>) => {
  const found = new Set(conditions);
  return Boolean(
    ALWAYS_ONE_OF[group]?.every((value) => found.has(`${group}-${value}`))
  );
};

function groupOf(condition: string) {
  return (
    GROUPS.find((group) => condition.startsWith(`${group}-`)) ??
    // anything else stands on its own
    condition
  );
}

/** "swarm-no", "radar-off", "slot2-none": how a game is unless you act. */
const isUsual = (condition: string) =>
  /-(no|off|none|inactive|not-mentioned)$/.test(condition);

function conditionLabel(condition: string) {
  const group = groupOf(condition);
  const value = condition.slice(group.length + 1);
  const name = getDisplayName(value);
  switch (group) {
    case 'swarm':
      return 'During a swarm';
    case 'radar':
      return 'With the Poké Radar';
    case 'slot2':
      return `${versionLabel(value)} in the GBA slot`;
    case 'radio':
      return `${name} Sound on the radio`;
    case 'time-minute':
      return `Minutes ${value.replace('-to-', ' to ')}`;
    case 'time':
      return /^\d/.test(value)
        ? value.replace(/(\d\d)-(\d\d)/g, '$1:$2').replace('-to-', ' to ')
        : name;
    case 'weather':
      return value === 'normal' ? 'Normal weather' : name;
    case 'starter':
      return `Chose ${name}`;
    case 'trade':
      return `In trade for ${name}`;
    case 'coins':
      return `${value} coins`;
    case 'item':
      return `With ${name}`;
    case 'tv-option':
      return `${name} on TV`;
    case 'friend-safari-slot':
    case 'great-marsh-daily-slot':
      return `Slot ${value.replaceAll('-', ' ')}`;
    case 'honey-tree-group':
      return `Group ${name}`;
    case 'headbutt-tree':
      return `${name} tree`;
    case 'backlot':
      return 'Mentioned by Mr. Backlot';
    case 'bug-catching-contest':
      return 'During the Bug-Catching Contest';
    case 'save-data':
      return `With save data from ${versionLabel(value.replace(/^from-/, ''))}`;
    case 'alolan-diglett-found':
      return `After finding ${value} Diglett`;
    case 'johto-safari-blocks':
      return `With ${value.replace(/^(.+)-min-(\d+)$/, '$2+ $1 blocks')}`;
    case 'max-den-rarity':
      return `${name} den`;
    case 'max-den-rating':
      return `${value} raid`;
    case 'berry-tree-type':
      return `${name} berry tree`;
    case 'trash-can-type':
      return `${name} trash can`;
    default:
      return getDisplayName(value || condition.replace(/^other-/, ''));
  }
}

const listOr = (values: string[]) =>
  values.length > 1
    ? `${values.slice(0, -1).join(', ')} or ${values.at(-1)}`
    : values[0];

/** A situation: the value each group has, when it isn't the usual one */
type State = Map<string, string>;

// a row can need two values at once, such as both halves of a fossil
const BOTH = '+';

/** "With Fossilized Bird and Fossilized Drake" */
const valueLabel = (value: string) =>
  value
    .split(BOTH)
    .map(conditionLabel)
    .map((label, index) => (index ? label.replace(/^With /, '') : label))
    .join(' and ');

function linesFor(method: string, details: EncounterDetail[]) {
  const rows = details.map((detail) => ({
    detail,
    conditions: detail.condition_values.map((c) => c.name),
  }));

  function lineIn(state: State) {
    const met = rows.filter(({ conditions }) =>
      conditions.every((condition) => {
        const value = state.get(groupOf(condition));
        return value === undefined
          ? isUsual(condition)
          : value.split(BOTH).includes(condition);
      })
    );
    return {
      minLevel: Math.min(...met.map((r) => r.detail.min_level)),
      maxLevel: Math.max(...met.map((r) => r.detail.max_level)),
      chance: Math.min(
        100,
        met.reduce((sum, r) => sum + r.detail.chance, 0)
      ),
    };
  }
  type Numbers = ReturnType<typeof lineIn>;
  const keyOf = (n: Numbers) => `${n.minLevel}|${n.maxLevel}|${n.chance}`;

  const usual = lineIn(new Map());
  const states = new Map<string, State>();
  for (const { conditions } of rows) {
    const special = conditions.filter((c) => !isUsual(c));
    if (special.length) {
      states.set(
        special.join('|'),
        new Map(
          [...groupBy(special, groupOf)].map(([group, values]) => [
            group,
            values.join(BOTH),
          ])
        )
      );
    }
  }

  // situations with the same outcome are told together
  const alike = new Map<string, { numbers: Numbers; states: State[] }>();
  for (const state of states.values()) {
    const numbers = lineIn(state);
    if (keyOf(numbers) === keyOf(usual)) continue; // makes no difference
    const key = `${keyOf(numbers)}|${[...state.keys()].join()}`;
    const entry = alike.get(key) ?? { numbers, states: [] };
    entry.states.push(state);
    alike.set(key, entry);
  }

  const lines: EncounterLine[] = [];
  for (const { numbers, states: same } of alike.values()) {
    const values = [...same[0].keys()].map((group) => [
      ...new Set(same.map((state) => state.get(group)!)),
    ]);
    const describe = (groups: string[][]) =>
      groups
        .filter((g) => !coversAll(groupOf(g[0]), g))
        .map((g) => listOr(g.map(valueLabel)))
        .join(', ');
    // "A or B, C or D" only holds when every combination is there
    const complete =
      values.reduce((product, v) => product * v.length, 1) === same.length;
    const labels = complete
      ? [describe(values)]
      : same.map((state) => describe([...state.values()].map((v) => [v])));
    for (const when of labels) lines.push({ method, when, ...numbers });
  }
  // each time of day having its own line leaves nothing for "otherwise"
  const alone = [...alike.values()]
    .flatMap((entry) => entry.states)
    .filter((state) => state.size === 1)
    .flatMap((state) => [...state.values()]);
  const covered = Object.keys(ALWAYS_ONE_OF).some((group) =>
    coversAll(group, alone)
  );
  if (usual.chance > 0 && !covered) {
    lines.push({ method, when: lines.length ? 'Otherwise' : '', ...usual });
  }
  return lines.sort((a, b) => b.chance - a.chance);
}

/** How a Pokémon can be met in one area of one game, by method. */
export function summarise(details: EncounterDetail[]) {
  const byMethod = groupBy(details, (detail) => detail.method.name);
  return [...byMethod].flatMap(([method, rows]) => linesFor(method, rows));
}

/** "Lv 5" or "Lv 5–9". */
export const levelRange = ({
  minLevel,
  maxLevel,
}: Pick<EncounterLine, 'minLevel' | 'maxLevel'>) =>
  `Lv ${minLevel === maxLevel ? minLevel : `${minLevel}–${maxLevel}`}`;
