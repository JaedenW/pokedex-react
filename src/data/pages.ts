import { getDisplayName, versionGroupLabel } from '../Utils/text';
import type { GameIndex } from './decode';
import { KINDS } from './filters';

/** What each address is called and where it belongs. */

export type Section = 'journey' | 'dex' | 'team' | 'ask' | 'pocket';

const SECTIONS: Record<string, Section | null> = {
  '': 'journey',
  caught: 'journey',
  places: 'journey',
  location: 'journey',
  region: 'journey',
  team: 'team',
  battle: 'team',
  ask: 'ask',
  pocket: 'pocket',
  games: null,
  game: null,
  generation: null,
};

const read = (to: string) => {
  const [path, search] = to.split('?');
  const [head = '', ...rest] = path.split('/').slice(1);
  let last = rest.at(-1) ?? '';
  try {
    last = decodeURIComponent(last);
  } catch {
    // a stray % is part of the name
  }
  return { head, last, params: new URLSearchParams(search) };
};

export const sectionOf = (to: string) => {
  const { head } = read(to);
  return head in SECTIONS ? SECTIONS[head] : 'dex';
};

const PARENT: Record<string, string> = {
  pokemon: '/dex',
  move: '/dex?kind=moves',
  ability: '/dex?kind=abilities',
  item: '/dex?kind=items',
  berry: '/dex?kind=items',
  type: '/dex?kind=types',
  guide: '/dex?kind=more',
  location: '/places',
  region: '/places',
  places: '/',
  caught: '/',
  battle: '/team',
  game: '/games',
  generation: '/games',
};
/** The page above one that was opened from nowhere. */
export const parentOf = (to: string) => PARENT[read(to).head] ?? null;

const TITLES: Record<string, string> = {
  '': 'Journey',
  caught: 'Caught',
  places: 'Places',
  team: 'Team',
  ask: 'Ask',
  pocket: 'Pocket',
  games: 'Choose a game',
};

export function nameOf(
  to: string,
  game?: GameIndex
): { label: string; mon?: number } {
  const { head, last, params } = read(to);
  if (head === 'dex') {
    const kind = params.get('kind');
    if (!kind || kind === 'pokemon') return { label: 'Dex' };
    return { label: KINDS.find((k) => k.id === kind)?.label ?? 'More' };
  }
  if (head in TITLES) return { label: TITLES[head] };
  if (head === 'battle' && !last) return { label: 'Battle' };
  if (head === 'pokemon' || head === 'battle') {
    const mon = game?.monBySlug.get(last);
    const name = mon?.name ?? getDisplayName(last);
    return {
      label: head === 'battle' ? `Against ${name}` : name,
      ...(mon && { mon: mon.id }),
    };
  }
  if (head === 'game') return { label: versionGroupLabel(last) };
  const named =
    head === 'move'
      ? game?.moveBySlug.get(last)
      : head === 'location'
        ? game?.placeBySlug.get(last)
        : undefined;
  return { label: named?.name ?? getDisplayName(last || head) };
}
