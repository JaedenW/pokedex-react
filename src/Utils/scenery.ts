/**
 * Places to have a battle in, painted from a few colours and a seed, so that
 * every simulator has somewhere to stand without a picture to download.
 */

export type Biome =
  | 'meadow'
  | 'forest'
  | 'shore'
  | 'snow'
  | 'canyon'
  | 'volcano'
  | 'cave'
  | 'arena';

const HOME: Record<string, Biome> = {
  normal: 'meadow',
  flying: 'meadow',
  fairy: 'meadow',
  grass: 'forest',
  bug: 'forest',
  poison: 'forest',
  water: 'shore',
  ice: 'snow',
  ground: 'canyon',
  rock: 'canyon',
  fire: 'volcano',
  dragon: 'volcano',
  ghost: 'cave',
  dark: 'cave',
};

/** Where you would expect to meet a Pokémon of this type. */
export const biomeOf = (type: string): Biome => HOME[type] ?? 'arena';

interface Palette {
  sky: [string, string];
  /** The hills, from the furthest to the nearest */
  hills: [string, string, string];
  ground: [string, string];
  /** What grows or lies on the ground: its light and dark side */
  tuft: [string, string];
  stand: [string, string];
}

const PALETTE: Record<Biome, Palette> = {
  meadow: {
    sky: ['#58a8e8', '#dcf2fa'],
    hills: ['#9cc4dc', '#7cb890', '#4c9450'],
    ground: ['#a4d470', '#5ca044'],
    tuft: ['#c8ec88', '#3c8038'],
    stand: ['#c0e88c', '#4c8c3c'],
  },
  forest: {
    sky: ['#78b8b0', '#e0f0c8'],
    hills: ['#88b898', '#4c8860', '#285c40'],
    ground: ['#84b458', '#3c7038'],
    tuft: ['#a8d468', '#24582c'],
    stand: ['#a4cc6c', '#386c34'],
  },
  shore: {
    sky: ['#3c98e0', '#d8f4f8'],
    hills: ['#a0cce0', '#70a8c0', '#4c8c80'],
    ground: ['#f4e4b0', '#d0ac70'],
    tuft: ['#fcf4d0', '#b08c58'],
    stand: ['#f8ecc0', '#b89460'],
  },
  snow: {
    sky: ['#7098c8', '#e8f0f8'],
    hills: ['#b4c8e0', '#90acd0', '#5c7ca0'],
    ground: ['#f4f8fc', '#b0c8e0'],
    tuft: ['#ffffff', '#88a8c8'],
    stand: ['#ffffff', '#90b0d0'],
  },
  canyon: {
    sky: ['#60a8d8', '#f8e8c8'],
    hills: ['#d8b898', '#c08860', '#945838'],
    ground: ['#e4c088', '#b07c48'],
    tuft: ['#f4d8a4', '#8c5c34'],
    stand: ['#ecd09c', '#98683c'],
  },
  volcano: {
    sky: ['#48284c', '#f08850'],
    hills: ['#98505c', '#68343c', '#40242c'],
    ground: ['#8c5c50', '#4c2c30'],
    tuft: ['#b07c68', '#30181c'],
    stand: ['#a87460', '#442428'],
  },
  cave: {
    sky: ['#181830', '#484c78'],
    hills: ['#40446c', '#303458', '#202440'],
    ground: ['#70709c', '#34345c'],
    tuft: ['#9c9cc8', '#20203c'],
    stand: ['#8c8cb8', '#2c2c50'],
  },
  arena: {
    sky: ['#101c40', '#3c5c98'],
    hills: ['#2c4070', '#203058', '#142040'],
    ground: ['#78b870', '#3c7c50'],
    tuft: ['#98d088', '#2c6440'],
    stand: ['#a0d490', '#387448'],
  },
};

/** The same numbers from the same seed, so that a place stays as it was. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * The heights of a ridge from left to right, each from 0 to 1. Rough ones have
 * peaks and the others roll.
 */
export function ridge(seed: number, points: number, rough: number): number[] {
  const roll = dice(seed);
  const waves = [1, 2.3, 4.1, 8.7, 17].map((often, i) => ({
    often,
    tall: i < 2 ? 1 : rough / (i - 0.5),
    from: roll() * 7,
  }));
  const heights = Array.from({ length: points }, (_, i) => {
    const x = (i / (points - 1)) * 7;
    return waves.reduce((sum, { often, tall, from }) => {
      const wave = Math.sin(x * often * 0.5 + from);
      return sum + tall * (rough > 0.4 ? 1 - 2 * Math.abs(wave) : wave);
    }, 0);
  });
  const low = Math.min(...heights);
  const high = Math.max(...heights);
  return heights.map((height) => (height - low) / (high - low));
}

export interface Scene {
  biome: Biome;
  /** Where the sky ends, as a share of the height */
  horizon: number;
  /** What the two stand on: the middle and half the width, all in shares */
  stands: { x: number; y: number; r: number }[];
  /** How many pixels wide a detail is */
  grain: number;
}

const TAU = Math.PI * 2;

/** Paints a place over a whole canvas. */
export function paint(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  { biome, horizon, stands, grain: g }: Scene
) {
  const palette = PALETTE[biome];
  const roll = dice(biome.length * 977 + biome.charCodeAt(0));
  const top = H * horizon;
  const between = (a: number, b: number) => a + roll() * (b - a);
  const down = (from: number, to: number, ...colours: string[]) => {
    const fill = ctx.createLinearGradient(0, from, 0, to);
    colours.forEach((c, i) => fill.addColorStop(i / (colours.length - 1), c));
    return fill;
  };
  const glow = (x: number, y: number, r: number, colour: string) => {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, colour);
    fill.addColorStop(1, `${colour.slice(0, 7)}00`);
    ctx.fillStyle = fill;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const oval = (x: number, y: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  const shape = (...points: [number, number][]) => {
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
  };
  /** A ridge standing on `foot`, with the sunlit edge along its top */
  const hills = (
    seed: number,
    foot: number,
    tall: number,
    rough: number,
    colour: string | CanvasGradient,
    edge?: string
  ) => {
    const heights = ridge(seed, 97, rough);
    const line = new Path2D();
    heights.forEach((h, i) => line.lineTo((i / 96) * W, foot - h * tall));
    const body = new Path2D(line);
    body.lineTo(W, foot + 1);
    body.lineTo(0, foot + 1);
    ctx.fillStyle = colour;
    ctx.fill(body);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = g * 1.5;
      ctx.stroke(line);
    }
    return heights;
  };
  const cloud = (x: number, y: number, size: number) => {
    const puffs = Array.from({ length: 6 }, (_, i) => ({
      x: x + (i - 2.5) * size * 0.42,
      r: size * (0.3 + 0.32 * Math.sin(((i + 0.5) / 6) * Math.PI)),
    }));
    ctx.fillStyle = '#b8d4e8b0';
    puffs.forEach((p) => oval(p.x, y + size * 0.12, p.r * 1.1, p.r * 0.62));
    ctx.fillStyle = '#ffffffe8';
    puffs.forEach((p) => oval(p.x, y - size * 0.04, p.r, p.r * 0.6));
  };
  const pine = (x: number, y: number, tall: number, colour: string) => {
    ctx.fillStyle = colour;
    for (let i = 0; i < 4; i++) {
      const wide = tall * (0.12 + i * 0.07);
      const at = y - tall + i * tall * 0.2;
      shape(
        [x, at],
        [x + wide, at + tall * 0.36],
        [x - wide, at + tall * 0.36]
      );
    }
    ctx.fillRect(x - tall * 0.03, y - tall * 0.1, tall * 0.06, tall * 0.1);
  };
  const tree = (x: number, y: number, tall: number, colour: string) => {
    ctx.fillStyle = PALETTE.forest.tuft[1];
    ctx.fillRect(x - tall * 0.05, y - tall * 0.5, tall * 0.1, tall * 0.5);
    for (const [dx, dy, r] of [
      [-0.2, 0.52, 0.22],
      [0.2, 0.5, 0.22],
      [0, 0.72, 0.28],
    ]) {
      ctx.fillStyle = colour;
      oval(x + dx * tall, y - dy * tall, r * tall, r * tall);
      ctx.fillStyle = '#d8f08838';
      oval(
        x + (dx - 0.05) * tall,
        y - (dy + 0.08) * tall,
        r * tall * 0.62,
        r * tall * 0.5
      );
    }
  };

  // the sky, and what hangs in it
  ctx.fillStyle = down(0, top, ...palette.sky);
  ctx.fillRect(0, 0, W, H);
  if (biome === 'cave') {
    glow(W * 0.56, top * 0.72, W * 0.34, '#7c88d0a0');
  } else if (biome === 'arena') {
    glow(W * 0.5, top, W * 0.6, '#88b0f080');
  } else {
    const warm = biome === 'volcano' ? '#ffd070c0' : '#fffce0d0';
    glow(W * 0.62, top * 0.42, W * 0.3, warm);
    if (biome !== 'volcano' && biome !== 'forest') {
      cloud(W * 0.16, top * 0.34, W * 0.1);
      cloud(W * 0.47, top * 0.2, W * 0.06);
      cloud(W * 0.9, top * 0.4, W * 0.1);
    }
  }

  // the distance
  const [far, mid, near] = palette.hills;
  const rough = { snow: 1, volcano: 0.7, canyon: 0.2, cave: 0.9 }[
    biome as string
  ];
  if (biome === 'arena') {
    // rows of seats, with people in them
    for (let row = 0; row < 7; row++) {
      const y = top * (0.3 + row * 0.1);
      const bend = (x: number) => y - ((x / W - 0.5) * 2) ** 2 * top * 0.16;
      ctx.fillStyle = [mid, near][row % 2];
      ctx.beginPath();
      for (let i = 0; i <= 24; i++)
        ctx.lineTo((i / 24) * W, bend((i / 24) * W));
      ctx.lineTo(W, top);
      ctx.lineTo(0, top);
      ctx.fill();
      const step = g * (2.6 + row * 0.5);
      for (let x = roll() * step; x < W; x += step) {
        if (roll() < 0.16) continue;
        ctx.fillStyle = ['#e87878', '#f0d070', '#78b0e8', '#e8e8f4', '#a888d0'][
          Math.floor(roll() * 5)
        ];
        ctx.globalAlpha = 0.4 + row * 0.07;
        oval(x, bend(x) + g, step * 0.3, step * 0.34);
      }
      ctx.globalAlpha = 1;
    }
    for (const x of [0.1, 0.36, 0.64, 0.9]) {
      const y = top * (Math.abs(x - 0.5) > 0.3 ? 0.1 : 0.2);
      ctx.fillStyle = '#c8e0ff20';
      shape([x * W, y], [(x * 0.4 + 0.5) * W, H], [(x * 0.4 + 0.1) * W, H]);
      glow(x * W, y, W * 0.09, '#f0f8ffd0');
      ctx.fillStyle = '#ffffff';
      for (const i of [-1, 0, 1]) oval(x * W + i * g * 5, y, g * 2, g * 2);
    }
    // the boards around the pitch
    ctx.fillStyle = down(top - g * 9, top, '#e8f0fc', '#90a8d0');
    ctx.fillRect(0, top - g * 9, W, g * 9);
    ctx.fillStyle = '#d04050';
    for (let x = 0; x < W; x += g * 52)
      ctx.fillRect(x, top - g * 7, g * 26, g * 4);
  } else {
    hills(11, top, top * (rough === 1 ? 0.62 : 0.46), rough ?? 0.1, far);
    if (biome === 'volcano') {
      const [x, y] = [W * 0.3, top * 0.22];
      glow(x, y, W * 0.2, '#ffb050d0');
      ctx.fillStyle = mid;
      shape(
        [x - W * 0.3, top],
        [x - W * 0.045, y],
        [x + W * 0.045, y],
        [x + W * 0.34, top]
      );
      ctx.fillStyle = down(y, top, '#ffe880', '#f06030', '#a83028');
      shape(
        [x - W * 0.045, y],
        [x + W * 0.045, y],
        [x + W * 0.05, top * 0.52],
        [x + W * 0.03, top * 0.44],
        [x + W * 0.012, top * 0.8],
        [x - W * 0.01, top * 0.5],
        [x - W * 0.05, top * 0.62]
      );
    }
    if (biome === 'snow') {
      // the light falls on one side of every peak
      hills(23, top, top * 0.5, 0.8, mid, '#ffffffd0');
    } else if (biome === 'canyon') {
      for (const [x, y, wide] of [
        [0.1, 0.3, 0.15],
        [0.36, 0.55, 0.1],
        [0.76, 0.36, 0.17],
        [0.97, 0.52, 0.1],
      ]) {
        const side = wide * 0.12;
        const at = (a: number, b: number): [number, number] => [a * W, b * top];
        ctx.fillStyle = mid;
        shape(
          at(x - wide, 1),
          at(x - wide + side * 0.8, y + 0.09),
          at(x - wide * 0.7, y + 0.05),
          at(x - wide * 0.62, y),
          at(x + wide * 0.3, y),
          at(x + wide * 0.38, y + 0.04),
          at(x + wide - side * 1.4, y + 0.05),
          at(x + wide - side, y + 0.12),
          at(x + wide, 1)
        );
        // the layers of rock, and the side away from the sun
        ctx.fillStyle = '#f8dca840';
        for (let line = y + 0.14; line < 1; line += 0.16)
          ctx.fillRect(
            (x - wide + side) * W,
            line * top,
            (wide - side) * 2 * W,
            top * 0.05
          );
        ctx.fillStyle = '#70382c48';
        shape(
          at(x + wide * 0.38, y + 0.04),
          at(x + wide - side * 1.4, y + 0.05),
          at(x + wide - side, y + 0.12),
          at(x + wide, 1),
          at(x + wide * 0.2, 1)
        );
      }
    } else if (biome !== 'volcano' && biome !== 'shore') {
      hills(23, top, top * 0.34, rough ?? 0.1, mid);
    }
    if (biome === 'shore') {
      // the sea, as far as the sand
      const sand = top + (H - top) * 0.2;
      const sea = top - (H - top) * 0.06;
      ctx.fillStyle = down(sea, sand, '#2c78c0', '#58c0d8', '#a0e8e0');
      ctx.fillRect(0, sea, W, sand - sea + 1);
      ctx.fillStyle = '#ffffffb0';
      for (let i = 0; i < 46; i++) {
        const deep = roll();
        const wide = g * (3 + deep * 12);
        ctx.fillRect(
          roll() * W,
          sea + g + deep * (sand - sea - g * 3),
          wide,
          g * (0.6 + deep * 0.6)
        );
      }
    } else if (biome === 'cave') {
      hills(41, top, top * 0.3, 1, near);
      // rock hanging from above, and crystals giving the light
      for (let i = 0; i < 18; i++) {
        const x = ((i + roll()) / 18) * W;
        const wide = between(0.02, 0.045) * W;
        ctx.fillStyle = i % 2 ? near : '#141428';
        shape([x - wide, 0], [x + wide, 0], [x, between(0.18, 0.62) * top]);
      }
      for (const [x, size] of [
        [0.08, 1],
        [0.43, 0.6],
        [0.94, 0.9],
      ]) {
        glow(x * W, top, W * 0.1 * size, '#78d8f890');
        for (const lean of [-0.5, 0.05, 0.6]) {
          const tall = W * 0.07 * size * (1.1 - Math.abs(lean) * 0.6);
          const foot = x * W + lean * W * 0.03 * size;
          const tip = foot + lean * tall * 0.5;
          ctx.fillStyle = '#58b0e0';
          shape(
            [foot - tall * 0.15, top],
            [tip, top - tall],
            [foot + tall * 0.15, top]
          );
          ctx.fillStyle = '#c8f4ff';
          shape([foot - tall * 0.15, top], [tip, top - tall], [foot, top]);
        }
      }
    } else {
      // a wood at the edge of the field, thicker towards the sides
      const many = biome === 'forest' ? 46 : biome === 'canyon' ? 0 : 30;
      for (let i = 0; i < many; i++) {
        const x = (i + roll()) / many;
        const side = Math.abs(x - 0.5) * 2;
        const tall =
          top *
          (biome === 'forest' ? 0.3 : 0.12) *
          (0.6 + side * 1.1) *
          between(0.75, 1.2);
        const colour = i % 3 ? near : mid;
        if (biome === 'volcano') {
          ctx.fillStyle = colour;
          shape(
            [x * W - tall, top],
            [x * W - tall * 0.2, top - tall],
            [x * W + tall * 0.5, top - tall * 0.5],
            [x * W + tall, top]
          );
        } else if (biome === 'snow' || (biome === 'forest' && i % 2)) {
          pine(x * W, top + g * 2, tall * 1.3, colour);
          if (biome === 'snow') {
            ctx.fillStyle = '#ffffffc0';
            shape(
              [x * W, top + g * 2 - tall * 1.3],
              [x * W + tall * 0.12, top - tall * 0.95],
              [x * W - tall * 0.16, top - tall * 0.9]
            );
          }
        } else {
          tree(x * W, top + g * 2, tall * 1.15, colour);
        }
      }
    }
  }

  // the ground, and its lighter and darker strips, wider the nearer they are
  const start = biome === 'shore' ? top + (H - top) * 0.2 : top;
  ctx.fillStyle = down(start, H, ...palette.ground);
  if (biome === 'shore') {
    const line = ridge(7, 49, 0);
    const edge = (lift: number) =>
      shape(
        ...line.map((h, i): [number, number] => [
          (i / 48) * W,
          start - h * g * 7 - lift,
        ]),
        [W, H],
        [0, H]
      );
    const sand = ctx.fillStyle;
    ctx.fillStyle = '#f8ffff';
    edge(g * 2.5);
    ctx.fillStyle = sand;
    edge(0);
  } else {
    ctx.fillRect(0, start, W, H - start);
  }
  for (let i = 0; i < 9; i += 2) {
    const y = (n: number) => start + (H - start) * (n / 9) ** 1.7;
    ctx.fillStyle = `${palette.tuft[0]}30`;
    ctx.fillRect(0, y(i + 1), W, y(i + 2) - y(i + 1));
  }
  if (biome === 'arena') {
    ctx.strokeStyle = '#ffffffb0';
    ctx.lineWidth = g * 2;
    ctx.beginPath();
    ctx.ellipse(
      W / 2,
      start + (H - start) * 0.42,
      W * 0.3,
      (H - start) * 0.28,
      0,
      0,
      TAU
    );
    ctx.moveTo(0, start + (H - start) * 0.42);
    ctx.lineTo(W, start + (H - start) * 0.42);
    ctx.stroke();
  }

  // what grows or lies about, from the back to the front
  const bits = Array.from({ length: biome === 'arena' ? 40 : 120 }, () => ({
    x: roll() * W,
    deep: roll(),
    kind: roll(),
  })).sort((a, b) => a.deep - b.deep);
  for (const { x, deep, kind } of bits) {
    const y = start + g * 3 + deep ** 1.4 * (H - start);
    const size = g * (1.4 + deep * 4);
    const [light, dark] = palette.tuft;
    if (['meadow', 'forest', 'arena'].includes(biome)) {
      ctx.fillStyle = kind < 0.5 ? dark : light;
      for (const lean of [-0.8, 0, 0.8])
        shape(
          [x + (lean - 0.35) * size, y],
          [x + lean * size * 1.5, y - size * (1.7 - Math.abs(lean) * 0.5)],
          [x + (lean + 0.35) * size, y]
        );
      if (biome !== 'arena' && kind > 0.86) {
        ctx.fillStyle =
          biome === 'meadow'
            ? ['#ffffff', '#f8e060', '#f0a0c0'][Math.floor(kind * 100) % 3]
            : '#e06048';
        oval(x, y - size * 1.7, size * 0.55, size * 0.5);
      }
    } else if (kind < 0.55) {
      // a stone with its shadow, or a drift where there is snow
      ctx.fillStyle = `${dark}90`;
      oval(x + size * 0.3, y + size * 0.15, size * 1.3, size * 0.45);
      ctx.fillStyle = light;
      oval(x, y - size * 0.1, size, size * 0.55);
    } else {
      ctx.fillStyle = `${dark}58`;
      oval(x, y, size * 3, size * 0.3);
    }
  }
  if (biome === 'volcano') {
    for (let i = 0; i < 34; i++) {
      const size = g * between(0.6, 1.5);
      ctx.fillStyle = i % 2 ? '#ffc060' : '#ff7840';
      oval(roll() * W, roll() * H * 0.8, size, size);
    }
  }
  if (biome === 'snow') {
    ctx.fillStyle = '#ffffffe0';
    for (let i = 0; i < 60; i++) {
      const size = g * between(0.5, 1.6);
      oval(roll() * W, roll() * H, size, size);
    }
  }

  // what the two stand on
  for (const { x, y, r } of stands) {
    const [cx, cy, rx] = [x * W, y * H, r * W];
    const ry = rx * 0.24;
    const [light, dark] = palette.stand;
    ctx.fillStyle = '#00000030';
    oval(cx, cy + ry * 0.24, rx * 1.05, ry * 1.06);
    ctx.fillStyle = dark;
    oval(cx, cy + ry * 0.12, rx, ry);
    const fill = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    fill.addColorStop(0, light);
    fill.addColorStop(1, palette.ground[0]);
    ctx.fillStyle = fill;
    oval(cx, cy, rx * 0.97, ry * 0.94);
    ctx.fillStyle = `${dark}40`;
    oval(cx, cy + ry * 0.05, rx * 0.56, ry * 0.5);
    if (biome === 'meadow' || biome === 'forest') {
      // grass all round the edge, over what is behind it
      for (let i = 0; i < 44; i++) {
        const turn = (i / 44) * TAU;
        const [bx, by] = [
          cx + Math.cos(turn) * rx * 0.97,
          cy + Math.sin(turn) * ry * 0.94,
        ];
        const size = g * (2 + Math.sin(turn));
        ctx.fillStyle = i % 2 ? light : dark;
        shape(
          [bx - size * 0.6, by + size * 0.4],
          [bx + (roll() - 0.5) * size, by - size * 1.5],
          [bx + size * 0.6, by + size * 0.4]
        );
      }
    }
  }
}

// which of two neighbouring shades a pixel takes, in a pattern of four by four
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Brings a picture down to the few shades a handheld had, dithered. */
export function pixelate(
  { data, width }: Pick<ImageData, 'data' | 'width'>,
  shades: number
) {
  const step = 255 / (shades - 1);
  for (let i = 0; i < data.length; i += 4) {
    const at = i / 4;
    const lift =
      (BAYER[(Math.floor(at / width) % 4) * 4 + ((at % width) % 4)] + 0.5) / 16;
    for (let c = i; c < i + 3; c++)
      data[c] = Math.round(Math.floor(data[c] / step + lift) * step);
  }
}
