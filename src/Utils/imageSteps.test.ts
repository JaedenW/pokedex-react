import { describe, expect, it } from 'vitest';
import { imagePlan } from './imageSteps';

const previews = ['sprite', 'still'];
const plan = (shown?: string, failed: string[] = [], sources = ['film']) =>
  imagePlan({ sources, previews, shown, failed });

describe('imagePlan', () => {
  it('starts with the lightest picture and works up', () => {
    expect(plan()).toMatchObject({ src: 'sprite', next: undefined });
    expect(plan('sprite')).toMatchObject({ src: 'sprite', next: 'still' });
    expect(plan('still')).toMatchObject({ src: 'still', next: 'film' });
    expect(plan('film')).toMatchObject({ src: 'film', next: undefined });
  });

  it('keeps the old picture until a new one is ready, skipping the smallest', () => {
    expect(plan('old film')).toMatchObject({
      src: 'old film',
      next: 'still',
      waiting: true,
    });
  });

  it('steps past pictures that do not exist', () => {
    expect(plan(undefined, ['sprite'])).toMatchObject({ src: 'still' });
    expect(plan('still', ['film'], ['film', 'art'])).toMatchObject({
      next: 'art',
    });
    expect(plan(undefined, ['sprite', 'still', 'film']).src).toBeUndefined();
  });

  it('does not load a picture twice when it is both preview and final', () => {
    expect(plan('still', [], ['still']).next).toBeUndefined();
  });

  it('goes straight to the picture when there is nothing lighter', () => {
    const only = { sources: [null, 'art'], previews: [], failed: [] };
    expect(imagePlan(only).src).toBe('art');
    expect(imagePlan({ ...only, shown: 'other' }).next).toBe('art');
  });
});
