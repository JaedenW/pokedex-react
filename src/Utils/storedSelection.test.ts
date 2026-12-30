import { describe, expect, it } from 'vitest';
import { readSelection } from './storedSelection';

const emerald = { game: 'emerald' };
const crystal = { game: 'crystal' };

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

  it('reads what was stored when a Pokédex went with it', () => {
    expect(readSelection('{"game":"emerald","dex":"hoenn"}')).toEqual(emerald);
  });

  it('starts with all games', () => {
    expect(readSelection(null, null)).toEqual({ game: null });
    expect(readSelection('7')).toEqual({ game: null });
  });
});
