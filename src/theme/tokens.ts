import { inkOn, mix, readable } from './colour';

/**
 * The colours every look has to supply. Components only ever use these, as
 * Tailwind colours such as `bg-surface` and `text-muted`, so a look that fills
 * them in styles the whole site.
 */
export interface Tokens {
  /** Behind the page: seen round a game's screen */
  backdrop: string;
  /** What headings and lists sit on */
  page: string;
  /** Cards, rows and fields */
  surface: string;
  /** Wells and quiet fills */
  sunken: string;
  ink: string;
  muted: string;
  line: string;
  /** Outlines of windows and controls */
  frame: string;
  link: string;
  /** The main button and panel headings */
  strong: string;
  'on-strong': string;
  /** What is selected or lit */
  accent: string;
  'on-accent': string;
  /** The accent as text */
  'accent-text': string;
  bar: string;
  'on-bar': string;
  danger: string;
  'on-danger': string;
  good: string;
}

export interface Seeds {
  backdrop: string;
  page: string;
  surface: string;
  ink: string;
  bar: string;
  strong: string;
  accent: string;
  sunken?: string;
  line?: string;
  frame?: string;
  link?: string;
  muted?: string;
}

/** Fills in the whole set from a few colours, keeping all text readable. */
export function buildTokens(seeds: Seeds): Tokens {
  const { backdrop, page, surface, ink, bar, strong, accent } = seeds;
  const sunken = seeds.sunken ?? mix(page, ink, 0.07);
  const grounds = [page, surface, sunken];
  return {
    backdrop,
    page,
    surface,
    sunken,
    ink: readable(ink, grounds, 7),
    muted: readable(seeds.muted ?? mix(ink, surface, 0.35), grounds),
    line: seeds.line ?? mix(surface, ink, 0.2),
    frame: seeds.frame ?? mix(ink, strong, 0.35),
    link: readable(seeds.link ?? strong, grounds),
    strong,
    'on-strong': inkOn(strong),
    accent,
    'on-accent': inkOn(accent),
    'accent-text': readable(accent, grounds),
    bar,
    'on-bar': inkOn(bar),
    danger: readable('#d3302f', grounds),
    'on-danger': inkOn(readable('#d3302f', grounds)),
    good: readable('#1f8a4c', grounds),
  };
}
