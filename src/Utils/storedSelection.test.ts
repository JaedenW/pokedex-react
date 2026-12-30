import { describe, expect, it } from 'vitest';
import { DEFAULT_DEX } from './dex';
import { readSelection } from './storedSelection';

const emerald = { game: 'emerald', dex: 'hoenn' };
const crystal = { game: 'crystal', dex: 'original-johto' };

describe('readSelection', () => {
  it('keeps this tab’s game over the one last used elsewhere', () => {
    expect(
      readSelection(JSON.stringify(emerald), JSON.stringify(crystal))
    ).toEqual(emerald);
  });

  it('brings back the last game in a new tab', () => {
    expect(readSelection(null, JSON.stringify(crystal))).toEqual(crystal);
    expect(readSelection('junk{', JSON.stringify(crystal))).toEqual(crystal);
  });

  it('starts with all games', () => {
    expect(readSelection(null, null)).toEqual({ game: null, dex: DEFAULT_DEX });
  });
});
