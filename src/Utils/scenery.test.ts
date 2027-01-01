import { describe, expect, it } from 'vitest';
import { biomeOf, pixelate, ridge } from './scenery';

describe('scenery', () => {
  it('puts a Pokémon where you would meet it', () => {
    expect(biomeOf('water')).toBe('shore');
    expect(biomeOf('rock')).toBe('canyon');
    expect(biomeOf('steel')).toBe('arena');
    expect(biomeOf('constructor-like')).toBe('arena');
  });

  it('draws the same ridge from the same seed, from 0 to 1', () => {
    const one = ridge(11, 97, 0.8);
    expect(ridge(11, 97, 0.8)).toEqual(one);
    expect(ridge(12, 97, 0.8)).not.toEqual(one);
    expect(Math.min(...one)).toBe(0);
    expect(Math.max(...one)).toBe(1);
  });

  it('leaves only the shades asked for, and black and white alone', () => {
    const data = Uint8ClampedArray.from({ length: 16 * 4 }, (_, i) => i * 4);
    data.set([0, 0, 0, 255, 255, 255, 255, 255]);
    pixelate({ data, width: 4 } as ImageData, 6);
    data.forEach((value, i) => i % 4 < 3 && expect(value % 51).toBe(0));
    expect([...data.slice(0, 8)]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
  });
});
