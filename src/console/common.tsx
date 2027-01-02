import type React from 'react';
import { useMemo, useState } from 'react';
import type { GameMove, Mon, Place } from '../data/decode';
import { strongAgainst } from '../data/battle';
import { dealsFixedDamage } from '../Utils/teamPlan';
import { useLearnsets } from '../data/load';
import type { Family } from '../theme/games';
import { getDisplayName } from '../Utils/text';
import {
  B,
  Chip,
  Glass,
  K,
  P,
  Sprite,
  T,
  fitted,
  lengthOf,
  longestOf,
  number,
  useCursor,
  useWorld,
} from './draw';
import type { Answer } from './Screen';

/*
  The screens every console has in much the same place: a place, a move, a
  comparison and the keyboard. Each is laid out once and fitted to the console: its grid, the height of its lines and, from .cm in
  console.css, its own windows, bars and buttons.
*/
interface Kit {
  /** The two screens, across and down */
  top: [number, number];
  low: [number, number];
  /** Heights of a title bar, a list's row, a button and a message */
  bar: number;
  row: number;
  key: number;
  say: number;
  /** Class names that set its lettering */
  c: string;
}
const KITS: Record<Family, Kit> = {
  gb: {
    top: [160, 144],
    low: [160, 144],
    bar: 14,
    row: 17,
    key: 17,
    say: 38,
    c: 'gb',
  },
  gbc: {
    top: [160, 144],
    low: [160, 144],
    bar: 14,
    row: 17,
    key: 17,
    say: 38,
    c: 'gb gbc',
  },
  gba: {
    top: [240, 160],
    low: [240, 160],
    bar: 18,
    row: 19,
    key: 22,
    say: 42,
    c: 'gba',
  },
  gamecube: {
    top: [320, 240],
    low: [320, 240],
    bar: 26,
    row: 26,
    key: 26,
    say: 48,
    c: 'xd',
  },
  ds: {
    top: [256, 192],
    low: [256, 192],
    bar: 20,
    row: 23,
    key: 28,
    say: 44,
    c: 'dsx',
  },
  bw: {
    top: [256, 192],
    low: [256, 192],
    bar: 20,
    row: 24,
    key: 27,
    say: 44,
    c: 'bw',
  },
  '3ds': {
    top: [400, 240],
    low: [320, 240],
    bar: 28,
    row: 29,
    key: 32,
    say: 50,
    c: 'xy',
  },
  switch: {
    top: [320, 220],
    low: [320, 220],
    bar: 28,
    row: 28,
    key: 30,
    say: 48,
    c: 'nx',
  },
  hisui: {
    top: [320, 220],
    low: [320, 220],
    bar: 28,
    row: 28,
    key: 30,
    say: 48,
    c: 'nx hs',
  },
};
const PAD = 4;
const useKit = () => {
  const { design } = useWorld();
  return { ...KITS[design.family], family: design.family };
};

/** How much room a row leaves its name, beside a picture or a type and a note. */
const INSET: Partial<Record<Family, [number, number]>> = {
  gb: [6, 7],
  gbc: [6, 7],
  bw: [14, 5],
  gamecube: [16, 5],
  switch: [22, 5],
};
function roomFor(family: Family, wide: number, note: string, beside = 0) {
  const [pad, gap] = INSET[family] ?? [12, 5];
  return wide - pad - gap * (beside ? 2 : 1) - beside - lengthOf(note, family);
}

const Pair = ({ children }: { children: React.ReactNode }) => {
  const { family } = useKit();
  return (
    <div className="console-duo" data-family={family}>
      {children}
    </div>
  );
};
const Face = ({
  low,
  c,
  children,
  back,
}: {
  low?: boolean;
  c?: string;
  back?: string;
  children: React.ReactNode;
}) => {
  const kit = useKit();
  const [w, h] = low ? kit.low : kit.top;
  return (
    <Glass w={w} h={h} c={`${kit.c} cm ${back ?? 'cm-bg'} ${c ?? ''}`}>
      {children}
    </Glass>
  );
};
const Bar = ({
  title,
  note,
  low,
}: {
  title: string;
  note?: string;
  low?: boolean;
}) => {
  const kit = useKit();
  const { up } = useWorld();
  return (
    <B x={0} y={0} w={(low ? kit.low : kit.top)[0]} h={kit.bar} c="cm-bar">
      <span className="cut">{up(title)}</span>
      {note && <span>{up(note)}</span>}
    </B>
  );
};
interface Key {
  to?: string;
  onPress?: () => void;
  name: string;
  /** When the name is only a sign */
  label?: string;
  pressed?: boolean;
  off?: boolean;
}
/** Buttons along the foot of a screen. */
const Keys = ({ keys, low = true }: { keys: Key[]; low?: boolean }) => {
  const kit = useKit();
  const { up } = useWorld();
  const [w, h] = low ? kit.low : kit.top;
  const each = (w - PAD * (keys.length + 1)) / keys.length;
  return keys.map(({ name, off, ...key }, k) => (
    <K
      key={k}
      {...key}
      disabled={off}
      x={PAD + k * (each + PAD)}
      y={h - kit.key - PAD + 1}
      w={each}
      h={kit.key}
      c="cm-key"
    >
      <span className="cut">{up(name)}</span>
    </K>
  ));
};
const Say = ({ children }: { children: React.ReactNode }) => {
  const kit = useKit();
  const [w, h] = kit.top;
  return (
    <B x={2} y={h - kit.say - 2} w={w - 4} h={kit.say} c="cm-say">
      <p>{children}</p>
    </B>
  );
};
const Sign = ({ children }: { children: string }) => {
  const { up } = useWorld();
  const { family, top } = useKit();
  return (
    <div
      className="ab cm-sign"
      style={fitted(children, top[0] - (top[0] < 200 ? 16 : 30), family)}
    >
      {up(children)}
    </div>
  );
};

/** Grass, a path and trees, with whoever lives in the grass. */
function Field({ mons }: { mons: Mon[] }) {
  const kit = useKit();
  const [w, h] = kit.top;
  const ground = h - kit.say - 4;
  const tree = 32;
  const row = ground - tree;
  const z = Math.min(64, h * 0.34);
  return (
    <div
      className="ab fill cm-field"
      aria-hidden="true"
      style={{ '--path': row - 24 } as React.CSSProperties}
    >
      {[0, 1, 2, 3].map((k) => (
        <B key={k} x={4 + k * 34} y={row} w={30} h={tree} c="tree" />
      ))}
      {mons.slice(0, 2).map((mon, k) => {
        const x = w * (0.3 + k * 0.42);
        return (
          <span key={mon.form}>
            <B x={x - z * 0.6} y={row - 14} w={z * 1.2} h={24} c="grs" />
            <Sprite mon={mon} x={x} y={row + 4} z={z} />
          </span>
        );
      })}
    </div>
  );
}

/* ---------- A place ---------- */

/** A list a page at a time. */
function usePages<Item>(list: Item[], fits: number, start = 0) {
  const [spot, setSpot] = useState({ list, page: Math.floor(start / fits) });
  const pages = Math.max(1, Math.ceil(list.length / fits));
  const page = (spot.list === list ? spot.page : 0) % pages;
  const turn = (by: number) =>
    setSpot({ list, page: (page + by + pages) % pages });
  return {
    page,
    pages,
    from: page * fits,
    shown: list.slice(page * fits, (page + 1) * fits),
    turn,
  };
}
const turning = ({
  pages,
  turn,
}: {
  pages: number;
  turn: (by: number) => void;
}): Key[] =>
  pages > 1
    ? [
        { name: '◀', label: 'Previous page', onPress: () => turn(-1) },
        { name: '▶', label: 'Next page', onPress: () => turn(1) },
      ]
    : [];

export function PlaceScreen({ place }: { place: Place }) {
  const { up } = useWorld();
  const kit = useKit();
  const [w2, h2] = kit.low;
  const down = Math.floor((h2 - kit.bar - kit.key - PAD * 3 + 1) / kit.row);
  // the Game Boy's lines are too short for two side by side
  const across = w2 < 200 ? 1 : 2;
  const book = usePages(place.mons, down * across);
  const wide = (w2 - PAD * (across + 1)) / across;
  const live = place.mons.filter((mon) => !place.given.has(mon));
  const met = live.length ? live : place.mons;
  const two = met.slice(0, 2);
  const does = live.length
    ? two.length > 1
      ? 'live here'
      : 'lives here'
    : two.length > 1
      ? 'are given here'
      : 'is given here';
  return (
    <Pair>
      <Face>
        <Field mons={two} />
        <Sign>{place.name}</Sign>
        <Say>
          {`${two.map((mon) => up(mon.name)).join(' and ')} ${does}${met.length > 2 && kit.top[0] > 200 ? `, with ${met.length - 2} more` : ''}.`}
        </Say>
      </Face>
      <Face low>
        <Bar
          low
          title={live.length ? 'Wild Pokémon' : 'Pokémon'}
          note={String(place.mons.length)}
        />
        {book.shown.map((mon, k) => (
          <K
            key={mon.form}
            to={`/pokemon/${mon.slug}`}
            x={PAD + (k % across) * (wide + PAD)}
            y={kit.bar + PAD + Math.floor(k / across) * kit.row}
            w={wide}
            h={kit.row - 1}
            c="cm-row"
          >
            <Sprite mon={mon} view="icon" z={kit.row} />
            <span
              className="cut"
              style={fitted(
                up(mon.name),
                roomFor(kit.family, wide, number(mon), kit.row),
                kit.family
              )}
            >
              {up(mon.name)}
            </span>
            <span>{number(mon)}</span>
          </K>
        ))}
        <Keys
          keys={[
            ...turning(book),
            { name: 'All places', to: '/dex?kind=places' },
          ]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- A move ---------- */

export function MoveScreen({ move }: { move: GameMove }) {
  const { game, selected, up, label } = useWorld();
  const kit = useKit();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const { learnsets, missing } = useLearnsets(selected);
  const learners = useMemo(
    () =>
      learnsets
        ? game.roster.filter((mon) => learnsets.get(mon.id)?.all.has(move.id))
        : [],
    [learnsets, game, move]
  );
  const cols = 5;
  const cw = (w2 - PAD * 2) / cols;
  const area = h2 - kit.bar - kit.key - PAD * 3 + 1;
  const rows = 3;
  const book = usePages(learners, cols * rows);
  const strong =
    move.power > 1 && move.damageClass !== 'status'
      ? strongAgainst(game, move)
      : [];
  const facts = [
    ['Power', move.power > 1 ? move.power : '-'],
    [w < 200 ? 'Acc.' : 'Accuracy', move.accuracy || '-'],
    ['PP', move.pp],
    [
      'Kind',
      w < 200 ? move.damageClass.slice(0, 4) : getDisplayName(move.damageClass),
    ],
  ] as const;
  const half = w * (w < 200 ? 0.5 : 0.52);
  return (
    <Pair>
      <Face>
        <Bar title={move.name} note={w < 200 ? undefined : label} />
        <B
          x={PAD}
          y={kit.bar + PAD}
          w={half}
          h={h - kit.bar - PAD * 2}
          c="cm-win cm-table"
        >
          {facts.map(([name, value]) => (
            <span key={name}>
              <i>{up(name)}</i>
              <b>{typeof value === 'string' ? up(value) : value}</b>
            </span>
          ))}
          {move.tm && (
            <span>
              <i>{up(w < 200 ? 'By' : 'Machine')}</i>
              <b>{move.tm.toUpperCase()}</b>
            </span>
          )}
        </B>
        <B
          x={half + PAD * 2}
          y={kit.bar + PAD}
          w={w - half - PAD * 3}
          h={h - kit.bar - PAD * 2}
          c="cm-win cm-lines"
        >
          <Chip type={move.type} />
          <span className="wrap">
            {strong.length
              ? 'Strong against'
              : move.power > 1
                ? 'Nothing is weak to it'
                : move.damageClass === 'status'
                  ? 'Deals no damage'
                  : dealsFixedDamage(move.slug)
                    ? 'Takes a set amount'
                    : 'Its power varies'}
          </span>
          {strong.map((type) => (
            <span key={type} className="cut">
              {up(getDisplayName(type))}
            </span>
          ))}
        </B>
      </Face>
      <Face low>
        <Bar
          low
          title="Who learns it"
          note={learnsets ? String(learners.length) : ''}
        />
        {book.shown.map((mon, k) => (
          <K
            key={mon.form}
            to={`/pokemon/${mon.slug}`}
            label={mon.name}
            x={PAD + 1 + (k % cols) * cw}
            y={kit.bar + PAD + Math.floor(k / cols) * (area / rows)}
            w={cw - 2}
            h={area / rows - 2}
            c="cm-row cm-cell"
          >
            <Sprite
              mon={mon}
              view="icon"
              z={Math.min(cw * 0.95, area / rows)}
            />
          </K>
        ))}
        {!learners.length && (
          <P x={PAD * 2} y={kit.bar + 8} w={w2 - PAD * 4} c="cm-ink">
            {!selected
              ? 'Choose a game to see who learns it.'
              : learnsets
                ? 'Nobody in this Pokédex does.'
                : missing
                  ? 'Nobody has recorded who does.'
                  : 'Looking…'}
          </P>
        )}
        <Keys
          keys={[
            ...turning(book),
            learners.length
              ? {
                  name: w2 < 256 ? 'All' : 'All of them',
                  to: `/dex?learns=${move.slug}`,
                }
              : { name: 'All moves', to: '/dex?kind=moves' },
          ]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- Side by side ---------- */

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
export function CompareScreen({ mons }: { mons: Mon[] }) {
  const { up } = useWorld();
  const kit = useKit();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const n = mons.length;
  const each = (w - PAD * (n + 1)) / n;
  const tall = h - kit.bar - kit.row - PAD * 3;
  const longest = longestOf(
    mons.map((mon) => up(mon.name)),
    kit.family
  );
  const quick = mons.toSorted((a, b) => b.stats[5] - a.stats[5]);
  const row = (h2 - kit.bar - kit.key - PAD * 3 + 1) / 6;
  const name = w2 < 200 ? 44 : w2 * 0.3;
  const cw = (w2 - PAD * 2 - name) / n;
  return (
    <Pair>
      <Face>
        <Bar title="Compare" note="Speed" />
        {mons.map((mon, k) => {
          const on =
            n > 1 && mon === quick[0] && mon.stats[5] > quick[1].stats[5]
              ? 'on'
              : '';
          // four names side by side would not fit on a Game Boy
          return w < 200 ? (
            <K
              key={mon.form}
              to={`/pokemon/${mon.slug}`}
              x={PAD}
              y={kit.bar + PAD + k * (tall / 4)}
              w={w - PAD * 2}
              h={tall / 4 - 1}
              c={`cm-row ${on}`}
            >
              <Sprite mon={mon} z={tall / 4 - 3} />
              <span className="cut">{up(mon.name)}</span>
              <span>{mon.stats[5]}</span>
            </K>
          ) : (
            <K
              key={mon.form}
              to={`/pokemon/${mon.slug}`}
              x={PAD + k * (each + PAD)}
              y={kit.bar + PAD}
              w={each}
              h={tall}
              c={`cm-win cm-stand ${on}`}
            >
              <Sprite
                mon={mon}
                z={Math.min(each - 6, tall - kit.row * 2 - 8)}
              />
              <span
                className="cut"
                style={fitted(longest, each - 11, kit.family)}
              >
                {up(mon.name)}
              </span>
              <b>{mon.stats[5]}</b>
            </K>
          );
        })}
        <T x={PAD * 2} y={h - kit.row} w={w - PAD * 4} c="cm-ink cut">
          {n < 2
            ? 'Add another to compare.'
            : quick[0].stats[5] === quick[1].stats[5]
              ? 'None is the quickest.'
              : `${up(quick[0].name)} ${w < 200 ? 'is 1st.' : 'moves first.'}`}
        </T>
      </Face>
      <Face low>
        <Bar low title="Side by side" />
        {STATS.map((stat, s) => {
          const most = Math.max(...mons.map((mon) => mon.stats[s]));
          return (
            <B
              key={stat}
              x={PAD}
              y={kit.bar + PAD + s * row}
              w={w2 - PAD * 2}
              h={row - 1}
              c="cm-row cm-sums"
            >
              <T x={w2 < 200 ? 2 : 5} y={0} c="cm-mid">
                {up(
                  w2 < 200
                    ? stat
                        .replace('Attack', 'Atk')
                        .replace('Defense', 'Def')
                        .replace(/ (A|D).*/, '$1')
                    : stat
                )}
              </T>
              {mons.map((mon, k) => (
                <T
                  key={mon.form}
                  x={name + k * cw}
                  y={0}
                  w={cw - (w2 < 200 ? 1 : 4)}
                  c={`cm-mid mid-text ${mon.stats[s] === most && n > 1 ? 'cm-best' : ''}`}
                >
                  {mon.stats[s]}
                </T>
              ))}
            </B>
          );
        })}
        <Keys
          keys={[
            { name: 'Team', to: '/team' },
            { name: 'Dex', to: '/dex' },
          ]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- A list of anything else ---------- */

export function ListScreen({
  title,
  rows,
  empty = 'Nothing by that name.',
}: {
  title: string;
  rows: Answer[];
  /** Why there is nothing on it */
  empty?: string;
}) {
  const { up } = useWorld();
  const kit = useKit();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const fits = Math.floor((h2 - kit.key - PAD * 3 + 1) / kit.row);
  const cursor = useCursor(rows, fits);
  const one = cursor.item;
  return (
    <Pair>
      <Face>
        <Bar
          title={title}
          note={rows.length ? String(rows.length) : undefined}
        />
        <B
          x={PAD}
          y={kit.bar + PAD}
          w={w - PAD * 2}
          h={h - kit.bar - PAD * 2}
          c="cm-win cm-lines cm-about"
        >
          {one ? (
            <>
              <b>{up(one.name)}</b>
              {one.type && <Chip type={one.type} />}
              {one.about && <span className="wrap">{one.about}</span>}
            </>
          ) : (
            <span className="wrap">{empty}</span>
          )}
        </B>
      </Face>
      <Face low>
        <div {...cursor.keys}>
          {cursor.rows.map(({ item, index }, k) => (
            <K
              key={item.to}
              row={index}
              to={item.to}
              onPoint={() => cursor.point(index)}
              x={PAD}
              y={PAD + k * kit.row}
              w={w2 - PAD * 2}
              h={kit.row - 1}
              c={`cm-row ${index === cursor.at ? 'on' : ''}`}
            >
              <span
                className="cut"
                style={fitted(
                  up(item.name),
                  roomFor(kit.family, w2 - PAD * 2, item.note ?? ''),
                  kit.family
                )}
              >
                {up(item.name)}
              </span>
              <span>{item.note}</span>
            </K>
          ))}
        </div>
        <Keys
          keys={[
            ...turning({
              pages: Math.ceil(rows.length / fits),
              turn: (by) => cursor.step(by * fits),
            }),
            { name: 'Dex', to: '/dex' },
            { name: 'Ask', to: '/ask' },
          ]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- Ask ---------- */

const LETTERS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
export function AskScreen({
  words,
  answers,
  onWords,
  empty = 'Nothing by that name.',
}: {
  words: string;
  answers: Answer[];
  /** Why there is no answer */
  empty?: string;
  onWords: (words: string) => void;
}) {
  const { up } = useWorld();
  const kit = useKit();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const fits = Math.floor((h - kit.row - PAD * 3) / kit.row);
  const cursor = useCursor(answers, fits);
  const kw = (w2 - PAD * 2) / 10;
  const kh = (h2 - kit.key - PAD * 2) / LETTERS.length;
  const first = cursor.item;
  return (
    <Pair>
      <Face>
        <B x={PAD} y={PAD} w={w - PAD * 2} h={kit.row + 2} c="cm-win cm-type">
          <span className="cut">{words || '…'}</span>
          <i />
        </B>
        <div {...cursor.keys}>
          {cursor.rows.map(({ item, index }, k) => (
            <K
              key={item.to}
              row={index}
              to={item.to}
              onPoint={() => cursor.point(index)}
              x={PAD}
              y={kit.row + PAD * 2 + 4 + k * kit.row}
              w={w - PAD * 2}
              h={kit.row - 1}
              c={`cm-row ${index === cursor.at ? 'on' : ''}`}
            >
              {item.type && w > 200 && <Chip type={item.type} />}
              <span
                className="cut"
                style={fitted(
                  up(item.name),
                  roomFor(
                    kit.family,
                    w - PAD * 2,
                    item.note ?? '',
                    item.type && w > 200 ? 50 : 0
                  ),
                  kit.family
                )}
              >
                {up(item.name)}
              </span>
              <span>{item.note}</span>
            </K>
          ))}
        </div>
        {!answers.length && (
          <P x={PAD * 2} y={kit.row + 14} w={w - PAD * 4} c="cm-ink">
            {words ? empty : 'A name, a type, or a question.'}
          </P>
        )}
      </Face>
      {/* the page's own field takes typing: this is for tapping */}
      <Face low c="cm-board">
        <div aria-hidden="true">
          {LETTERS.map((line, y) =>
            [...line].map((letter, x) => (
              <K
                key={letter}
                skip
                onPress={() => onWords(words + letter.toLowerCase())}
                x={PAD + x * kw + (y > 1 ? (y - 1) * kw * 0.5 : 0)}
                y={PAD + y * kh}
                w={kw - 2}
                h={kh - 3}
                c="cm-letter"
              >
                {letter}
              </K>
            ))
          )}
        </div>
        <Keys
          keys={[
            {
              name: w2 < 200 ? 'Del' : 'Delete',
              onPress: () => onWords(words.slice(0, -1)),
              off: !words,
            },
            { name: 'Space', onPress: () => onWords(`${words} `), off: !words },
            first ? { name: 'OK', to: first.to } : { name: 'OK', off: true },
          ]}
        />
      </Face>
    </Pair>
  );
}
