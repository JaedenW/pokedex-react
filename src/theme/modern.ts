import { inkOn } from './colour';
import { buildTokens, type Tokens } from './tokens';

export const MODES = ['system', 'light', 'dark'] as const;
export type Mode = (typeof MODES)[number];
export type Shade = 'light' | 'dark';

/** The accent colours on offer: one shade for light pages, one for dark. */
export const ACCENTS = {
  ink: { label: 'Ink', light: '#16161d', dark: '#f1f1f6' },
  dragon: { label: 'Dragon', light: '#4d47bd', dark: '#a9a5ff' },
  water: { label: 'Water', light: '#1f62bd', dark: '#7fb4ff' },
  ice: { label: 'Ice', light: '#0f7482', dark: '#6fd6e2' },
  grass: { label: 'Grass', light: '#2a7a43', dark: '#7dd694' },
  electric: { label: 'Electric', light: '#8a6500', dark: '#f5cf4a' },
  fire: { label: 'Fire', light: '#bf3f14', dark: '#ff9a6e' },
  fairy: { label: 'Fairy', light: '#ad3b7c', dark: '#ff9fd0' },
} as const;
export type Accent = keyof typeof ACCENTS;

const NEUTRALS = {
  light: {
    page: '#ffffff',
    surface: '#ffffff',
    sunken: '#f3f3f7',
    ink: '#16161d',
    muted: '#5c5c69',
    line: '#e3e3ea',
  },
  dark: {
    page: '#101014',
    surface: '#19191f',
    sunken: '#24242c',
    ink: '#f1f1f6',
    muted: '#a5a5b4',
    line: '#33333e',
  },
};

export function modernTokens(shade: Shade, accent: Accent): Tokens {
  const neutrals = NEUTRALS[shade];
  const colour = ACCENTS[accent][shade];
  return {
    ...buildTokens({
      ...neutrals,
      backdrop: neutrals.page,
      bar: neutrals.page,
      strong: colour,
      accent: colour,
      frame: neutrals.line,
    }),
    'on-bar': neutrals.ink,
    'on-strong': inkOn(colour),
  };
}
