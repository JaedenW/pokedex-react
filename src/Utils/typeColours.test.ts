import { describe, expect, it } from 'vitest';
import { contrastRatio, typeColours, typeTextColour } from './typeColours';

describe('type badge text', () => {
  it('meets WCAG AA contrast on every type colour', () => {
    for (const [type, colour] of Object.entries(typeColours)) {
      expect(
        contrastRatio(colour, typeTextColour(type)),
        type
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps white text on dark types', () => {
    expect(typeTextColour('dragon')).toBe('#ffffff');
    expect(typeTextColour('electric')).not.toBe('#ffffff');
  });
});
