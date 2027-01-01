import { describe, expect, it } from 'vitest';
import { drift } from './centre';

/** A picture from rows of characters; a dot is empty. */
const picture = (rows: string[], empty = [0, 0, 0, 0]) => {
  const ink = [200, 30, 30, 255];
  return [
    rows.flatMap((row) => [...row].flatMap((c) => (c === '.' ? empty : ink))),
    rows[0].length,
    rows.length,
  ] as const;
};

describe('drift', () => {
  it('finds a drawing in the middle', () => {
    expect(drift(...picture(['....', '.##.', '.##.', '....']))).toEqual([0, 0]);
  });
  it('measures how far off the middle a drawing is', () => {
    expect(drift(...picture(['....', '....', '##..', '##..']))).toEqual([
      -1, 1,
    ]);
    expect(drift(...picture(['...#', '....', '....', '....']))).toEqual([
      1.5, -1.5,
    ]);
  });
  it('ignores the paper the oldest pictures are on', () => {
    const paper = [255, 255, 255, 255];
    expect(drift(...picture(['....', '....', '.##.', '.##.'], paper))).toEqual([
      0, 1,
    ]);
  });
  it('leaves an empty picture alone', () => {
    expect(drift(...picture(['..', '..']))).toEqual([0, 0]);
  });
});
