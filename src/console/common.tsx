import type React from 'react';
import { useMemo, useState } from 'react';
import { useCatch } from '../Components/kit';
import type { GameMove, Mon, Place } from '../data/decode';
import { change } from '../data/journal';
import { useLearnsets } from '../data/load';
import { nextInLine, spotsOf } from '../data/places';
import type { Family } from '../theme/games';
import { getDisplayName } from '../Utils/text';
import {
  B,
  Ball,
  Chip,
  Glass,
  K,
  P,
  Sprite,
  T,
  number,
  useCursor,
  useWorld,
} from './draw';
import { placeOf } from './facts';
import type { Answer } from './Screen';

/*
  The screens every console has in much the same place: its field, a place, its
  PC box, a move, the pocket and the keyboard. Each is laid out once and fitted
  to the console: its grid, the height of its lines and, from .cm in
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
  menu: number;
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
    menu: 72,
    c: 'gb',
  },
  gbc: {
    top: [160, 144],
    low: [160, 144],
    bar: 14,
    row: 17,
    key: 17,
    say: 38,
    menu: 72,
    c: 'gb gbc',
  },
  gba: {
    top: [240, 160],
    low: [240, 160],
    bar: 18,
    row: 19,
    key: 22,
    say: 42,
    menu: 78,
    c: 'gba',
  },
  gamecube: {
    top: [320, 240],
    low: [320, 240],
    bar: 26,
    row: 26,
    key: 26,
    say: 48,
    menu: 104,
    c: 'xd',
  },
  ds: {
    top: [256, 192],
    low: [256, 192],
    bar: 20,
    row: 23,
    key: 28,
    say: 44,
    menu: 92,
    c: 'dsx',
  },
  bw: {
    top: [256, 192],
    low: [256, 192],
    bar: 20,
    row: 24,
    key: 27,
    say: 44,
    menu: 88,
    c: 'bw',
  },
  '3ds': {
    top: [400, 240],
    low: [320, 240],
    bar: 28,
    row: 29,
    key: 32,
    say: 50,
    menu: 124,
    c: 'xy',
  },
  switch: {
    top: [320, 220],
    low: [320, 220],
    bar: 28,
    row: 28,
    key: 30,
    say: 48,
    menu: 104,
    c: 'nx',
  },
  hisui: {
    top: [320, 220],
    low: [320, 220],
    bar: 28,
    row: 28,
    key: 30,
    say: 48,
    menu: 104,
    c: 'nx hs',
  },
};
const PAD = 4;
const useKit = () => {
  const { design } = useWorld();
  return { ...KITS[design.family], family: design.family };
};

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
  return <div className="ab cm-sign">{up(children)}</div>;
};

/** Grass, a path, a house and trees, with whoever lives in the grass. */
function Field({ mons, house = true }: { mons: Mon[]; house?: boolean }) {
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
      {house && w > 200 && (
        <B x={w * 0.06} y={row - 44} w={70} h={40} c="hut">
          <B x={8} y={17} w={14} h={12} c="wd" />
          <B x={48} y={17} w={14} h={12} c="wd" />
          <B x={28} y={19} w={14} h={20} c="dr" />
        </B>
      )}
      {[0, 1, 2, 3].map((k) => (
        <B key={k} x={4 + k * 34} y={row} w={30} h={tree} c="tree" />
      ))}
      {mons.slice(0, 2).map((mon, k) => {
        const x = house ? w * (w > 200 ? 0.5 : 0.27) : w * (0.3 + k * 0.42);
        if (house && k) return null;
        return (
          <span key={mon.id}>
            <B x={x - z * 0.6} y={row - 14} w={z * 1.2} h={24} c="grs" />
            <Sprite mon={mon} x={x} y={row + 4} z={z} />
          </span>
        );
      })}
    </div>
  );
}

/* ---------- Journey ---------- */

const MENU = [
  ['Dex', '/dex'],
  ['Team', '/team'],
  ['Ask', '/ask'],
  ['Pocket', '/pocket'],
  ['Caught', '/caught'],
];

export function Journey() {
  const { game, caught, label, up, design } = useWorld();
  const kit = useKit();
  const [w] = kit.top;
  const [w2, h2] = kit.low;
  const spots = useMemo(() => spotsOf(game, caught), [game, caught]);
  const next = spots.find((spot) => spot.left.length);
  const missing = game.roster.filter((mon) => !caught.has(mon.id));
  const line = nextInLine(game, caught);
  const list = spots.length
    ? spots.map(({ place, left }) => ({
        to: `/location/${place.slug}`,
        name: place.name,
        note: left.length ? String(left.length) : 'OK',
        mon: undefined as Mon | undefined,
      }))
    : [...line, ...missing.filter((mon) => !line.includes(mon))].map((mon) => ({
        to: `/pokemon/${mon.slug}`,
        name: mon.name,
        note: number(mon),
        mon,
      }));
  const watch = design.family === 'ds';
  const fits = watch
    ? 4
    : Math.floor((h2 - kit.bar - kit.key - PAD * 2) / kit.row);
  const cursor = useCursor(list, fits);
  const rowsOf = (
    x: number,
    y: number,
    width: number,
    row: number,
    c: string
  ) =>
    cursor.rows.map(({ item, index }, k) => (
      <K
        key={item.to}
        row={index}
        to={item.to}
        onPoint={() => cursor.point(index)}
        x={x}
        y={y + k * row}
        w={width}
        h={row}
        c={`${c} ${index === cursor.at ? 'on' : ''}`}
      >
        {item.mon && <Sprite mon={item.mon} view="icon" z={kit.row} />}
        <span className="cut">{up(item.name)}</span>
        <span>{item.note}</span>
      </K>
    ));
  return (
    <Pair>
      <Face>
        <Field mons={next?.left ?? missing} />
        <Sign>{next?.place.name ?? label}</Sign>
        <B
          x={w - kit.menu - PAD}
          y={PAD}
          w={kit.menu}
          h={MENU.length * kit.row + 8}
          c="cm-win"
        >
          {MENU.map(([name, to], k) => (
            <K
              key={to}
              to={to}
              x={2}
              y={2 + k * kit.row}
              w={kit.menu - 8}
              h={kit.row}
              c="cm-menu"
            >
              <i className={`mi mi${k}`} />
              <span>{up(name)}</span>
            </K>
          ))}
        </B>
        <Say>
          {next
            ? `${next.place.name} still has ${next.left.length} you have not caught.`
            : missing.length
              ? `${missing.length} Pokémon are still out there.`
              : 'You have caught them all!'}
        </Say>
      </Face>
      {watch ? (
        <Glass w={256} h={192} c="dsx">
          <B x={0} y={0} w={256} h={192} c="pkc">
            <B x={14} y={10} w={192} h={172} c="pkf">
              <B x={8} y={8} w={176} h={156} c="lcd">
                <T x={10} y={8} c="lc">
                  LEFT TO FIND
                </T>
                <T x={10} y={24} c="lcb">
                  {missing.length}
                </T>
                <T r={10} y={46} c="lc">
                  of {game.roster.length}
                </T>
                <div {...cursor.keys}>{rowsOf(6, 74, 164, 19.5, 'lrow')}</div>
              </B>
            </B>
            <K
              onPress={() => cursor.step(-4)}
              label="Up the list"
              x={214}
              y={36}
              w={34}
              h={52}
              c="pkb"
            >
              ▲
            </K>
            <K
              onPress={() => cursor.step(4)}
              label="Down the list"
              x={214}
              y={104}
              w={34}
              h={52}
              c="pkb"
            >
              ▼
            </K>
          </B>
        </Glass>
      ) : (
        <Face low>
          <Bar
            low
            title={spots.length ? 'Where to go' : 'Next to find'}
            note={w2 < 200 ? String(missing.length) : `${missing.length} left`}
          />
          <div {...cursor.keys}>
            {rowsOf(PAD, kit.bar + 2, w2 - PAD * 2, kit.row - 1, 'cm-row')}
          </div>
          <Keys
            keys={[
              { name: '▲', onPress: () => cursor.step(-fits) },
              { name: '▼', onPress: () => cursor.step(fits) },
              spots.length
                ? { name: w2 < 200 ? 'All' : 'Places', to: '/places' }
                : { name: 'Caught', to: '/caught' },
            ]}
          />
        </Face>
      )}
    </Pair>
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
        { name: '◀', onPress: () => turn(-1) },
        { name: '▶', onPress: () => turn(1) },
      ]
    : [];

export function PlaceScreen({ place }: { place: Place }) {
  const { caught, up } = useWorld();
  const kit = useKit();
  const [w2, h2] = kit.low;
  const down = Math.floor((h2 - kit.bar - kit.key - PAD * 2 - 2) / kit.row);
  // the Game Boy's lines are too short for two side by side
  const across = w2 < 200 ? 1 : 2;
  const book = usePages(place.mons, down * across);
  const left = place.mons.filter((mon) => !caught.has(mon.id));
  const wide = (w2 - PAD * (across + 1)) / across;
  const two = (left.length ? left : place.mons).slice(0, 2);
  return (
    <Pair>
      <Face>
        <Field mons={two} house={false} />
        <Sign>{place.name}</Sign>
        <Say>
          {left.length
            ? `${two.map((mon) => up(mon.name)).join(' and ')} ${two.length > 1 ? 'are' : 'is'} here, still to catch.`
            : 'You have caught all that live here.'}
        </Say>
      </Face>
      <Face low>
        <Bar
          low
          title="Wild Pokémon"
          note={left.length ? `${left.length} left` : 'All caught'}
        />
        {book.shown.map((mon, k) => (
          <K
            key={mon.id}
            to={`/pokemon/${mon.slug}`}
            x={PAD + (k % across) * (wide + PAD)}
            y={kit.bar + 2 + Math.floor(k / across) * kit.row}
            w={wide}
            h={kit.row - 1}
            c="cm-row"
          >
            <Sprite mon={mon} view="icon" z={kit.row} />
            <span className="cut">{up(mon.name)}</span>
            <Ball c="sm" on={caught.has(mon.id)} />
          </K>
        ))}
        <Keys
          keys={[...turning(book), { name: 'All places', to: '/places' }]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- The PC box ---------- */

const ACROSS = 6;
const DOWN = 5;
export function Box() {
  const { game, caught, up, label } = useWorld();
  const kit = useKit();
  const mark = useCatch();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const { roster } = game;
  const gap = Math.max(
    0,
    roster.findIndex((mon) => !caught.has(mon.id))
  );
  // where it opens is settled once: marking one must not turn the page
  const [start] = useState(gap);
  const book = usePages(roster, ACROSS * DOWN, start);
  const [at, setAt] = useState(start);
  const inside = at >= book.from && at < book.from + book.shown.length;
  const mon = (inside ? roster[at] : book.shown[0]) as Mon | undefined;
  if (!mon) return null;
  const has = caught.has(mon.id);
  const place = placeOf(game, mon);
  const cw = (w - PAD * 2 - 8) / ACROSS;
  const ch = (h - kit.bar - PAD * 2 - 6) / DOWN;
  const art = Math.min(h2 - kit.key * 2 - PAD * 4, w2 * 0.42);
  return (
    <Pair>
      <Face c="cm-pc">
        <B x={PAD} y={2} w={w - PAD * 2} h={kit.bar} c="cm-tab">
          <K label="Previous box" onPress={() => book.turn(-1)} c="cm-turn">
            ◀
          </K>
          <span className="cut">
            {up(label)} {book.from + 1}-{book.from + book.shown.length}
          </span>
          <K label="Next box" onPress={() => book.turn(1)} c="cm-turn">
            ▶
          </K>
        </B>
        <B
          x={PAD}
          y={kit.bar + PAD}
          w={w - PAD * 2}
          h={h - kit.bar - PAD * 2}
          c="cm-box"
        >
          {book.shown.map((one, k) => (
            <K
              key={one.id}
              label={`${one.name}, ${caught.has(one.id) ? 'caught' : 'missing'}`}
              onPress={() => setAt(book.from + k)}
              onPoint={() => setAt(book.from + k)}
              x={(k % ACROSS) * cw}
              y={Math.floor(k / ACROSS) * ch}
              w={cw}
              h={ch}
              c={`cm-cell ${one === mon ? 'cur' : ''}`}
            >
              <Sprite
                mon={one}
                view="icon"
                z={Math.min(cw * 1.1, ch * 1.3)}
                c={caught.has(one.id) ? undefined : 'shd'}
              />
            </K>
          ))}
        </B>
      </Face>
      <Face low>
        <B x={PAD} y={PAD} w={art} h={art} c="cm-art" />
        <Sprite mon={mon} x={PAD + art / 2} y={PAD + art - 3} z={art - 6} />
        <B
          x={art + PAD * 2}
          y={PAD}
          w={w2 - art - PAD * 3}
          h={art}
          c="cm-win cm-lines"
        >
          <span className="cut">{up(mon.name)}</span>
          <span>No. {number(mon)}</span>
          <span className="cut">
            {mon.types.map((type) => up(getDisplayName(type))).join('/')}
          </span>
          <span>{has ? 'Caught' : 'Missing'}</span>
        </B>
        <K
          onPress={() => mark([mon], !has)}
          pressed={has}
          x={PAD}
          y={h2 - kit.key * 2 - PAD * 2 + 1}
          w={w2 - PAD * 2}
          h={kit.key}
          c="cm-key main"
        >
          <span>{up(has ? 'Not caught after all' : 'I caught it')}</span>
        </K>
        <Keys
          keys={[
            place
              ? { name: 'Where', to: `/location/${place.slug}` }
              : { name: 'Where', to: `/pokemon/${mon.slug}?tab=locations` },
            { name: 'Its page', to: `/pokemon/${mon.slug}` },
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
  const { learnsets } = useLearnsets(selected);
  const learners = useMemo(
    () =>
      learnsets
        ? game.roster.filter((mon) => learnsets.get(mon.id)?.all.has(move.id))
        : [],
    [learnsets, game, move]
  );
  const cols = 5;
  const cw = (w2 - PAD * 2) / cols;
  const area = h2 - kit.bar - kit.key - PAD * 2 - 2;
  const rows = 3;
  const book = usePages(learners, cols * rows);
  const strong =
    move.power > 1 && move.damageClass !== 'status'
      ? game.types.filter((type) => game.effect(move.type, [type]) > 1)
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
  const half = w * (w < 200 ? 0.55 : 0.52);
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
                : 'Does no set damage'}
          </span>
          {strong.slice(0, 4).map((type) => (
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
            key={mon.id}
            to={`/pokemon/${mon.slug}`}
            label={mon.name}
            x={PAD + (k % cols) * cw}
            y={kit.bar + 2 + Math.floor(k / cols) * (area / rows)}
            w={cw - 2}
            h={area / rows - 2}
            c="cm-row cm-cell"
          >
            <Sprite
              mon={mon}
              view="icon"
              z={Math.min(cw * 0.95, (area / rows) * 1.25)}
            />
          </K>
        ))}
        {!learners.length && (
          <P x={PAD * 2} y={kit.bar + 8} w={w2 - PAD * 4} c="cm-ink">
            {!selected
              ? 'Choose a game to see who learns it.'
              : learnsets
                ? 'Nobody in this Pokédex does.'
                : 'Looking…'}
          </P>
        )}
        <Keys
          keys={[
            ...turning(book),
            learners.length
              ? {
                  name: w2 < 200 ? 'All' : 'All of them',
                  to: `/dex?learns=${move.slug}`,
                }
              : { name: 'All moves', to: '/dex?kind=moves' },
          ]}
        />
      </Face>
    </Pair>
  );
}

/* ---------- The pocket ---------- */

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
export function PocketScreen({ mons }: { mons: Mon[] }) {
  const { up } = useWorld();
  const kit = useKit();
  const [w, h] = kit.top;
  const [w2, h2] = kit.low;
  const n = mons.length;
  const each = (w - PAD * (n + 1)) / n;
  const tall = h - kit.bar - kit.row - PAD * 3;
  const quick = mons.toSorted((a, b) => b.stats[5] - a.stats[5]);
  const row = (h2 - kit.bar - kit.key - PAD * 2 - 2) / 6;
  const name = w2 * 0.3;
  const cw = (w2 - PAD * 2 - name) / n;
  return (
    <Pair>
      <Face>
        <Bar title="Pocket" note="Speed" />
        {mons.map((mon, k) => (
          <K
            key={mon.id}
            to={`/pokemon/${mon.slug}`}
            x={PAD + k * (each + PAD)}
            y={kit.bar + PAD}
            w={each}
            h={tall}
            c={`cm-win cm-stand ${mon === quick[0] ? 'on' : ''}`}
          >
            <Sprite mon={mon} z={Math.min(each - 6, tall - kit.row * 2 - 8)} />
            <span className="cut">{up(mon.name)}</span>
            <b>{mon.stats[5]}</b>
          </K>
        ))}
        <T x={PAD * 2} y={h - kit.row} w={w - PAD * 4} c="cm-ink cut">
          {n < 2
            ? 'Put another in to compare.'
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
              y={kit.bar + 2 + s * row}
              w={w2 - PAD * 2}
              h={row - 1}
              c="cm-row"
            >
              <T x={5} y={0} c="cm-mid">
                {up(
                  w2 < 200
                    ? stat
                        .replace('Attack', 'Atk')
                        .replace('Defense', 'Def')
                        .replace(' ', '')
                    : stat
                )}
              </T>
              {mons.map((mon, k) => (
                <T
                  key={mon.id}
                  x={name + k * cw}
                  y={0}
                  w={cw - 4}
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
            { name: 'Empty it', onPress: () => change({ do: 'empty' }) },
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
}: {
  words: string;
  answers: Answer[];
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
              <span className="cut">{up(item.name)}</span>
              <span>{item.note}</span>
            </K>
          ))}
        </div>
        {!answers.length && (
          <P x={PAD * 2} y={kit.row + 14} w={w - PAD * 4} c="cm-ink">
            {words ? 'Nothing by that name.' : 'A name, a type, or a question.'}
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
