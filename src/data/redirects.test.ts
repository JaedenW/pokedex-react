import { describe, expect, it } from 'vitest';
import { newAddress } from './redirects';

describe('addresses from before', () => {
  it.each([
    ['/moves', '/dex?kind=moves'],
    [
      '/moves?type=ice&class=special&sort=id',
      '/dex?kind=moves&type=ice&class=special',
    ],
    ['/moves?q=punch', '/dex?kind=moves&q=punch'],
    ['/machines?game=emerald', '/dex?kind=moves&by=tm'],
    ['/abilities', '/dex?kind=abilities'],
    ['/items?category=medicine', '/dex?kind=items&category=medicine'],
    ['/berries?flavour=dry', '/dex?kind=items&q=berry'],
    ['/types', '/dex?kind=types'],
    ['/', '/dex'],
    ['/caught?show=missing', '/dex'],
    ['/pocket?with=lucario,garchomp', '/compare?with=lucario,garchomp'],
    ['/places?q=route', '/dex?kind=places&q=route'],
    ['/regions', '/dex?kind=places'],
    ['/generations', '/games'],
    ['/guide', '/dex?kind=more'],
    ['/guide/nature', '/dex?kind=natures'],
    [
      '/dex/hoenn?types=dragon,flying&view=compact',
      '/dex/hoenn?type=dragon,flying',
    ],
  ])('%s', (from, to) => {
    expect(decodeURIComponent(newAddress(from) ?? '')).toBe(to);
  });

  it('leaves those still in use alone', () => {
    for (const to of [
      '/compare',
      '/dex/hoenn?type=ice',
      '/move/surf',
      '/guide/nature/bold',
      '/moves/x',
      '/nowhere',
    ]) {
      expect(newAddress(to)).toBeNull();
    }
  });
});
