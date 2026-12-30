import { contrastRatio } from '../Utils/typeColours';

const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `amount` (0 to 1) of `b` stirred into `a`; both are #rrggbb. */
export function mix(a: string, b: string, amount: number) {
  const [from, to] = [channels(a), channels(b)];
  return `#${from
    .map((c, i) =>
      Math.round(c + (to[i] - c) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

/** Whichever of two inks reads better on a colour. */
export const inkOn = (
  background: string,
  dark = '#14141c',
  light = '#ffffff'
) =>
  contrastRatio(background, light) >= contrastRatio(background, dark)
    ? light
    : dark;

/**
 * The closest shade of a colour that can be read as text on every one of the
 * backgrounds.
 */
export function readable(colour: string, backgrounds: string[], ratio = 4.5) {
  const worst = (c: string) =>
    Math.min(...backgrounds.map((b) => contrastRatio(c, b)));
  const target = worst('#000000') >= worst('#ffffff') ? '#000000' : '#ffffff';
  for (let amount = 0; amount < 1; amount += 0.04) {
    const shade = mix(colour, target, amount);
    if (worst(shade) >= ratio) return shade;
  }
  return target;
}

/** A shade of a colour dark enough to carry white text. */
export const deepen = (colour: string) => readable(colour, ['#ffffff'], 5.2);
