import { describe, expect, it } from 'vitest';
import { TRAIL, trailOf, withTrail } from './trail';

describe('the trail', () => {
  it('puts the page being left behind the one being opened', () => {
    expect(withTrail('/move/earthquake', '/pokemon/garchomp')).toBe(
      '/move/earthquake?from=%2Fpokemon%2Fgarchomp'
    );
  });

  it('carries the earlier pages along, oldest first', () => {
    const second = withTrail(
      '/move/earthquake',
      '/pokemon/garchomp?from=%2Fdex'
    );
    expect(trailOf(second.split('?')[1])).toEqual([
      '/dex',
      '/pokemon/garchomp',
    ]);
  });

  it('keeps filters of the page left, and of the page opened', () => {
    const to = withTrail('/dex?kind=moves', '/dex?type=ice');
    expect(to).toContain('kind=moves');
    expect(trailOf(to.split('?')[1])).toEqual(['/dex?type=ice']);
  });

  it('goes back to a page already on it rather than round in circles', () => {
    const at = withTrail('/move/surf', '/pokemon/milotic?from=%2Fdex');
    expect(withTrail('/pokemon/milotic', at)).toBe(
      '/pokemon/milotic?from=%2Fdex'
    );
  });

  it('forgets the oldest once it is long', () => {
    let at = '/a0';
    for (let i = 1; i < 9; i++) at = withTrail(`/a${i}`, at);
    expect(trailOf(at.split('?')[1])).toHaveLength(TRAIL);
    expect(trailOf(at.split('?')[1]).at(-1)).toBe('/a7');
  });

  it('ignores addresses that lead off the site', () => {
    expect(
      trailOf('from=https%3A%2F%2Fx.test&from=%2F%2Fx.test&from=%2Fdex')
    ).toEqual(['/dex']);
  });
});
