/*
  The pages that led to this one, held in its address so that a refresh, a
  shared link and Back all bring them along. The newest page is the address
  itself; those before it are its `from` parameters, oldest first.
*/

export const TRAIL = 4;

const split = (to: string): [path: string, params: URLSearchParams] => {
  const [path, search = ''] = to.split('#')[0].split('?');
  return [path, new URLSearchParams(search)];
};
const join = (path: string, params: URLSearchParams) =>
  params.size ? `${path}?${params}` : path;

export const trailOf = (search: string | URLSearchParams) =>
  new URLSearchParams(search)
    .getAll('from')
    .filter((page) => /^\/(?![/\\])/.test(page))
    .slice(-TRAIL);

/** An address without the pages that led to it. */
export function withoutTrail(to: string) {
  const [path, params] = split(to);
  params.delete('from');
  return join(path, params);
}

function follow(to: string, trail: string[]) {
  const [path, params] = split(withoutTrail(to));
  for (const page of trail.slice(-TRAIL)) params.append('from', page);
  return join(path, params);
}

/** Where a link leads when it is followed from the page at `here`. */
export function withTrail(to: string, here: string) {
  const [path] = split(to);
  const pages = [...trailOf(split(here)[1]), withoutTrail(here)];
  const seen = pages.findIndex((page) =>
    path === '/dex' ? page === withoutTrail(to) : split(page)[0] === path
  );
  return follow(to, seen < 0 ? pages : pages.slice(0, seen));
}

/** The address of a page on the trail, with those before it. */
export const backTo = (trail: string[], index: number) =>
  follow(trail[index], trail.slice(0, index));

/** An address without the game it asks for, once another is chosen. */
export function withoutGame(to: string) {
  const [path, params] = split(to);
  params.delete('game');
  return join(path, params);
}

/** The address of a page that takes the place of the one at `here`. */
export const alongside = (to: string, here: string) =>
  follow(to, trailOf(split(here)[1]));
