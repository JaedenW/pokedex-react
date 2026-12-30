import { describe, expect, it } from 'vitest';
import { VERSION_GROUP_LABELS } from '../Utils/text';
import { contrastRatio } from '../Utils/typeColours';
import { typeColours } from '../Utils/typeColours';
import { deepen, readable } from './colour';
import { fontsHref } from './fonts';
import { DEFAULT_DESIGN, GAME_DESIGNS, designName } from './games';
import { ACCENTS, modernTokens, type Accent } from './modern';
import { readPreferences } from './preferences';
import type { Tokens } from './tokens';

/** Every pairing of text and background the components use. */
const PAIRS: [keyof Tokens, keyof Tokens][] = [
  ...(
    ['ink', 'muted', 'link', 'accent-text', 'danger', 'good'] as const
  ).flatMap((text) =>
    (['page', 'surface', 'sunken'] as const).map(
      (ground): [keyof Tokens, keyof Tokens] => [text, ground]
    )
  ),
  ['on-strong', 'strong'],
  ['on-accent', 'accent'],
  ['on-bar', 'bar'],
  ['on-danger', 'danger'],
];

const unreadable = (tokens: Tokens) =>
  PAIRS.filter(
    ([text, ground]) => contrastRatio(tokens[text], tokens[ground]) < 4.5
  ).map((pair) => pair.join(' on '));

describe('game designs', () => {
  it('has one for every game in the API, and no strays', () => {
    expect(Object.keys(GAME_DESIGNS).sort()).toEqual(
      Object.keys(VERSION_GROUP_LABELS).sort()
    );
  });

  it('gives no two games the same colours', () => {
    const palettes = Object.values(GAME_DESIGNS).map((d) =>
      JSON.stringify(d.tokens)
    );
    expect(new Set(palettes).size).toBe(palettes.length);
  });

  it.each(Object.keys(GAME_DESIGNS))('%s is readable', (game) => {
    expect(unreadable(GAME_DESIGNS[game].tokens)).toEqual([]);
  });

  it('covers no game, and games added to the API later', () => {
    expect(designName(null)).toBe(DEFAULT_DESIGN);
    expect(GAME_DESIGNS[designName('some-future-game')]).toBeDefined();
    expect(GAME_DESIGNS[designName('constructor')]).toBeDefined();
  });
});

describe('modern themes', () => {
  const themes = (Object.keys(ACCENTS) as Accent[]).flatMap((accent) =>
    (['light', 'dark'] as const).map((shade) => [shade, accent] as const)
  );
  it.each(themes)('%s %s is readable', (shade, accent) => {
    expect(unreadable(modernTokens(shade, accent))).toEqual([]);
  });
});

describe('colour', () => {
  it('leaves a readable colour alone and shifts one that is not', () => {
    expect(readable('#111111', ['#ffffff'])).toBe('#111111');
    expect(
      contrastRatio(readable('#ffee00', ['#ffffff']), '#ffffff')
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('makes every type colour carry white text', () => {
    for (const colour of Object.values(typeColours)) {
      expect(contrastRatio(deepen(colour), '#ffffff')).toBeGreaterThan(4.5);
    }
  });
});

describe('fontsHref', () => {
  it('uses a game’s own fonts only in the game look', () => {
    expect(fontsHref('switch', 'legends-za')).toContain('Chakra+Petch');
    expect(fontsHref('modern', 'legends-za')).toContain('Geist');
  });
});

describe('readPreferences', () => {
  it('starts modern, following the system', () => {
    const fresh = { look: 'modern', mode: 'system', accent: 'ink' };
    expect(readPreferences(null)).toEqual(fresh);
    expect(readPreferences('not json')).toEqual(fresh);
    expect(
      readPreferences('{"look":"x","mode":1,"accent":"toString"}')
    ).toEqual(fresh);
  });

  it('keeps what was chosen', () => {
    const saved = { look: 'game', mode: 'dark', accent: 'fire' };
    expect(readPreferences(JSON.stringify(saved))).toEqual(saved);
  });
});
