/** Where pages that are now part of the Dex have gone, with their filters. */

const LISTS: Record<string, { to: string; keep: string[] }> = {
  '/moves': { to: '/dex?kind=moves', keep: ['q', 'type', 'class'] },
  '/machines': { to: '/dex?kind=moves&by=tm', keep: ['q', 'type'] },
  '/abilities': { to: '/dex?kind=abilities', keep: ['q'] },
  '/items': { to: '/dex?kind=items', keep: ['q', 'category'] },
  '/berries': { to: '/dex?kind=items&q=berry', keep: [] },
  '/types': { to: '/dex?kind=types', keep: [] },
  '/': { to: '/dex', keep: [] },
  '/caught': { to: '/dex', keep: [] },
  '/pocket': { to: '/compare', keep: ['with'] },
  '/places': { to: '/dex?kind=places', keep: ['q'] },
  '/regions': { to: '/dex?kind=places', keep: ['q'] },
  '/generations': { to: '/games', keep: [] },
  '/guide': { to: '/dex?kind=more', keep: [] },
  '/guide/nature': { to: '/dex?kind=natures', keep: ['q'] },
};

export const MOVED = Object.keys(LISTS);

/** The new address of an old one, or null when it hasn't moved. */
export function newAddress(address: string) {
  const [path, search = ''] = address.split('?');
  const old = new URLSearchParams(search);
  const list = LISTS[path.replace(/(.)\/$/, '$1')];
  if (list) {
    const [to, query = ''] = list.to.split('?');
    const params = new URLSearchParams(query);
    for (const key of list.keep) {
      const value = old.get(key);
      if (value) params.set(key, value);
    }
    for (const page of old.getAll('from')) params.append('from', page);
    return params.size ? `${to}?${params}` : to;
  }
  if (path.startsWith('/dex') && (old.has('types') || old.has('view'))) {
    const types = old.get('types');
    old.delete('types');
    old.delete('view');
    if (types) old.set('type', types);
    return old.size ? `${path}?${old}` : path;
  }
  return null;
}
