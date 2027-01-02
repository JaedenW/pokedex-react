import { useGoBack, useLedFrom } from '../Hooks/useVisited';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type MouseEvent,
} from 'react';
import {
  homeRenderUrl,
  pokemonSpriteUrl,
  versionSpriteUrl,
} from '../api/sprites';
import FallbackImage from '../Components/FallbackImage';
import Link from '../Components/Link';
import type { GameIndex, Mon } from '../data/decode';
import type { GameDesign } from '../theme/games';
import { cn } from '../Utils/cn';
import { typeLabel } from '../Utils/text';
import { typeColours } from '../Utils/typeColours';

/*
  Screens are drawn on each console's own grid of pixels: a Game Boy's is 160
  by 144, and a "12" here is twelve of its pixels however large it is shown.
  Everything is boxes and gradients; the only pictures are the Pokémon.
*/

/** What every screen draws from. */
export interface World {
  game: GameIndex;
  /** The game's name in the API; null with none chosen */
  selected: string | null;
  design: GameDesign;
  /** "Platinum" */
  label: string;
  /** As the console writes names: capitals, up to the fourth generation */
  up: (words: string) => string;
  /** Why a list has nothing in it */
  empty: string;
}
const WorldContext = createContext<World | null>(null);
export const WorldProvider = WorldContext.Provider;
export function useWorld() {
  const world = useContext(WorldContext);
  if (!world) throw new Error('Screens are drawn inside <WorldProvider>');
  return world;
}

const u = (n: number) => `calc(var(--u)*${n})`;

interface Spot {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** Class names */
  c?: string;
  s?: CSSProperties;
  children?: ReactNode;
}
const at = ({ x, y, w, h, s }: Spot): CSSProperties => ({
  ...(x !== undefined && { left: u(x) }),
  ...(y !== undefined && { top: u(y) }),
  ...(w !== undefined && { width: u(w) }),
  ...(h !== undefined && { height: u(h) }),
  ...s,
});

/** A box. */
export const B = ({ children, c, ...spot }: Spot) => (
  <div className={cn('ab', c)} style={at(spot)}>
    {children}
  </div>
);

/** A line of text; `r` sets it against the right, that far from the edge. */
export const T = ({ children, c, r, ...spot }: Spot & { r?: number }) => (
  <span
    className={cn('ab tx', c)}
    style={{ ...at(spot), ...(r !== undefined && { right: u(r) }) }}
  >
    {children}
  </span>
);

/** How wide each console's letters run, as a share of their height. */
const LETTER: Record<GameDesign['family'], number> = {
  gb: 1,
  gbc: 1,
  gba: 0.455,
  gamecube: 0.57,
  ds: 0.47,
  bw: 0.46,
  '3ds': 0.59,
  switch: 0.6,
  hisui: 0.505,
};
/** The Game Boy's letters are all one width, and the pixelled ones nearly so. */
const EVEN = new Set<GameDesign['family']>(['gb', 'gbc']);
const PIXELLED = new Set<GameDesign['family']>(['gba', 'ds']);
const widthOf = (letter: string) =>
  /[mw]/i.test(letter)
    ? 1.5
    : /[ilj.,' ]/i.test(letter)
      ? 0.55
      : /[ftr1]/.test(letter)
        ? 0.75
        : /[A-Z]/.test(letter)
          ? 1.2
          : 1;
/** How tall they are, in its own pixels, unless a class name says otherwise. */
const SIZE: Record<GameDesign['family'], number> = {
  gb: 8,
  gbc: 8,
  gba: 16,
  gamecube: 13,
  ds: 15,
  bw: 17,
  '3ds': 15,
  switch: 13,
  hisui: 14,
};
/** How much room some words take. */
export const lengthOf = (
  words: string,
  family: GameDesign['family'],
  size = SIZE[family]
) =>
  LETTER[family] *
  size *
  (EVEN.has(family)
    ? words.length
    : [...words].reduce(
        (sum, letter) =>
          sum +
          (PIXELLED.has(family)
            ? /[mw]/i.test(letter)
              ? 1.35
              : 1
            : widthOf(letter)),
        0
      ));

/** Smaller letters for a name its place is too short for. */
export function fitted(
  name: string,
  room: number,
  family: GameDesign['family'],
  size = SIZE[family]
): CSSProperties | undefined {
  const share = room / lengthOf(name, family, size);
  return share < 1 ? { fontSize: u(size * Math.max(0.62, share)) } : undefined;
}

/** The one that sets the size of several side by side. */
export const longestOf = (names: string[], family: GameDesign['family']) =>
  names.reduce(
    (a, b) => (lengthOf(b, family) > lengthOf(a, family) ? b : a),
    ''
  );

/** A name, whole: one too long for `w` is written smaller, not cut short. */
export function Name({
  children,
  size,
  c,
  s,
  w,
  ...spot
}: Omit<Spot, 'children'> & { children: string; w: number; size?: number }) {
  const { design } = useWorld();
  return (
    <T
      {...spot}
      w={w}
      c={cn('cut', c)}
      s={{ ...fitted(children, w, design.family, size), ...s }}
    >
      {children}
    </T>
  );
}

/** What a battle says, a line for each half, neither running off the end. */
export function Says({ lines, w }: { lines: [string, string]; w: number }) {
  const { design } = useWorld();
  return lines.map((line, index) => (
    <span
      key={index}
      className="cut block"
      style={fitted(line, w, design.family)}
    >
      {line || '\u00a0'}
    </span>
  ));
}

/** The cursor, in a place of its own so that nothing moves when it does. */
export const Arrow = ({ on = true }: { on?: boolean }) => (
  <i aria-hidden="true" className={cn('arw', !on && 'off')} />
);

/** Words over several lines, cut off where their window ends. */
export const P = ({
  children,
  c,
  lines,
  ...spot
}: Spot & { lines?: number }) => (
  <p
    className={cn('ab tp', c)}
    style={{ ...at(spot), ...(lines && { WebkitLineClamp: lines }) }}
  >
    {children}
  </p>
);

interface Press extends Spot {
  /** Where it leads; a button without one */
  to?: string;
  onPress?: () => void;
  /** The cursor has come to it */
  onPoint?: () => void;
  label?: string;
  /** Before it leads there */
  onFollow?: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** Its place in a list the arrow keys move through */
  row?: number;
  pressed?: boolean;
  disabled?: boolean;
  /** Left out of the tab order, where the page has the same thing */
  skip?: boolean;
}

/** Something to press. */
export function K({
  to,
  onPress,
  onPoint,
  onFollow,
  label,
  row,
  pressed,
  disabled,
  skip,
  c,
  children,
  ...spot
}: Press) {
  const shared = {
    'aria-label': label,
    'data-row': row,
    tabIndex: skip ? -1 : undefined,
    onFocus: onPoint,
    onPointerEnter: onPoint,
    className: cn(spot.x !== undefined && 'ab', c),
    style: at(spot),
  };
  return to ? (
    <Link to={to} onClick={onFollow} {...shared}>
      {children}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={pressed}
      disabled={disabled}
      {...shared}
    >
      {children}
    </button>
  );
}

/** To the page that led here, as it was left; to `to` when none did. */
export function BackKey({ to, ...props }: Press & { to: string }) {
  const page = useLedFrom(to);
  const goBack = useGoBack();
  return <K {...props} to={page} onFollow={(event) => goBack(event, page)} />;
}

/** A game's picture of a Pokémon, with its feet at (x, y). */
export function Sprite({
  mon,
  x,
  y,
  z,
  view = 'front',
  c,
}: {
  mon: Pick<Mon, 'form' | 'id'>;
  x?: number;
  y?: number;
  /** Across and up; what the console draws, when left out */
  z?: number;
  view?: 'front' | 'back' | 'icon' | 'model';
  c?: string;
}) {
  const { design } = useWorld();
  const { sprites, family } = design;
  const own = !sprites.heavy && sprites.extension === 'png';
  const front = [
    ...(own && family !== '3ds' ? [versionSpriteUrl(sprites, mon.form)] : []),
    pokemonSpriteUrl(mon.form),
    pokemonSpriteUrl(mon.id),
  ];
  const folder = (name: string) =>
    versionSpriteUrl(
      { ...sprites, transparent: false, game: `${sprites.game}/${name}` },
      mon.form
    );
  const back = [
    ...(sprites.transparent ? [folder('transparent/back')] : []),
    folder('back'),
    pokemonSpriteUrl(mon.form).replace('/pokemon/', '/pokemon/back/'),
  ];
  const icon = {
    generation: 'generation-vii',
    game: 'icons',
    extension: 'png',
  };
  const sources =
    view === 'icon'
      ? [versionSpriteUrl(icon, mon.form), ...front]
      : view === 'model'
        ? [homeRenderUrl(mon.form), ...front]
        : view === 'back'
          ? [...back, ...front]
          : front;
  const size = z ?? CELL[family];
  return (
    <FallbackImage
      key={`${view}${mon.form}`}
      lazy={view !== 'front'}
      centred={view === 'icon'}
      sources={sources}
      previews={view === 'model' ? [pokemonSpriteUrl(mon.form)] : undefined}
      className={cn(
        'mon',
        `mon-${view}`,
        view !== 'model' && 'pixels',
        x !== undefined && 'ab',
        c
      )}
      style={{
        width: u(size),
        height: u(size),
        ...(x !== undefined &&
          y !== undefined && { left: u(x - size / 2), top: u(y - size) }),
      }}
    />
  );
}
/** How large each console draws a Pokémon in battle, in its own pixels. */
const CELL: Record<GameDesign['family'], number> = {
  gb: 56,
  gbc: 56,
  gba: 64,
  gamecube: 128,
  ds: 80,
  bw: 96,
  '3ds': 140,
  switch: 200,
  hisui: 200,
};

/** A bar of health, 0 to 1. */
export const Hp = ({ share = 1, c, ...spot }: Spot & { share?: number }) => (
  <div
    aria-hidden="true"
    className={cn(
      'hpb',
      spot.x !== undefined && 'ab',
      share < 0.2 ? 'lo' : share <= 0.5 && 'mid',
      c
    )}
    style={at(spot)}
  >
    <i style={{ width: `${100 * Math.max(0, Math.min(1, share))}%` }} />
  </div>
);

/** A type's name on its colour. */
export const Chip = ({ type, c = 'chp', ...spot }: Spot & { type: string }) => (
  <span
    className={cn(spot.x !== undefined && 'ab', c)}
    style={{ ...at(spot), background: colourOf(type) }}
  >
    {typeLabel(type)}
  </span>
);
export const colourOf = (type: string) => typeColours[type] ?? '#606070';

export const Ball = ({ on = true, c, ...spot }: Spot & { on?: boolean }) => (
  <i
    aria-hidden="true"
    className={cn('pball', spot.x !== undefined && 'ab', !on && 'off', c)}
    style={at(spot)}
  />
);

/** One screen of a console. */
export const Glass = ({
  w,
  h,
  c,
  children,
}: {
  w: number;
  h: number;
  c?: string;
  children: ReactNode;
}) => (
  <div className="glass">
    <div
      className={cn('scr', c)}
      style={{ '--w': w, width: u(w), height: u(h) } as CSSProperties}
    >
      {children}
    </div>
  </div>
);

/**
 * A place in a list, moved by pointing at things, by buttons and by the arrow
 * keys, with the rows that fit on the screen around it.
 */
export function useCursor<Item>(list: Item[], fits: number, start = 0) {
  const [spot, setSpot] = useState({ list, at: start });
  // a new list is read from its top
  const now = spot.list === list ? spot.at : start;
  const last = list.length - 1;
  const cursor = Math.max(0, Math.min(last, now));
  const [top, setTop] = useState(0);
  const from = Math.max(
    0,
    Math.min(
      cursor < top || cursor >= top + fits || spot.list !== list
        ? cursor - Math.floor(fits / 2)
        : top,
      list.length - fits
    )
  );
  const box = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const put = (index: number, center = false) => {
    setSpot({ list, at: Math.max(0, Math.min(last, index)) });
    setTop(
      center
        ? Math.max(
            0,
            Math.min(list.length - fits, index - Math.floor(fits / 2))
          )
        : from
    );
  };
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    box.current
      ?.querySelector<HTMLElement>(`[data-row="${cursor}"]`)
      ?.focus({ preventScroll: true });
  }, [cursor]);
  return {
    at: cursor,
    item: list[cursor] as Item | undefined,
    /** What shows, each with its place in the whole list */
    rows: list
      .slice(from, from + fits)
      .map((item, index) => ({ item, index: from + index })),
    point: (index: number) => index !== cursor && put(index),
    step: (by: number) => put(cursor + by, true),
    keys: {
      ref: box,
      onKeyDown: (event: KeyboardEvent) => {
        const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -fits, PageDown: fits }[
          event.key
        ];
        if (!by || !(event.target as HTMLElement).closest('[data-row]')) return;
        event.preventDefault();
        // at either end nothing moves, and there is nothing to follow
        refocus.current = Math.max(0, Math.min(last, cursor + by)) !== cursor;
        put(cursor + by, true);
      },
    },
  };
}

export const number = (mon: Mon) =>
  String(mon.number || mon.id).padStart(3, '0');
