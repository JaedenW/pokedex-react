import { unescapePart } from '../Utils/unescape';
import { GUIDE_GROUPS } from '../Utils/guide';
import {
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { GameIndex } from './decode';
import { DEX_PARTS } from './filters';

/** What each address is called and where it belongs. */

export type Section = 'dex' | 'team' | 'ask';

const SECTIONS: Record<string, Section | null> = {
  team: 'team',
  battle: 'team',
  ask: 'ask',
  games: null,
  game: null,
  generation: null,
};

const read = (to: string) => {
  const [path, search] = to.split('?');
  const [head = '', ...rest] = path.split('/').filter(Boolean);
  const last = unescapePart(rest.at(-1) ?? '');
  return { head, last, params: new URLSearchParams(search) };
};

export const sectionOf = (to: string) => {
  const { head } = read(to);
  return Object.hasOwn(SECTIONS, head) ? SECTIONS[head] : 'dex';
};

const PARENT: Record<string, string> = {
  pokemon: '/dex',
  move: '/dex?kind=moves',
  ability: '/dex?kind=abilities',
  item: '/dex?kind=items',
  berry: '/dex?kind=items',
  type: '/dex?kind=types',
  guide: '/dex?kind=more',
  location: '/dex?kind=places',
  region: '/dex?kind=places',
  compare: '/dex',
  battle: '/team',
  game: '/games',
  generation: '/games',
};
/** The page above one that was opened from nowhere. */
export const parentOf = (to: string) => {
  const { head } = read(to);
  return Object.hasOwn(PARENT, head) ? PARENT[head] : null;
};

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const TITLES: Record<string, string> = {
  team: 'Team',
  ask: 'Ask',
  compare: 'Compare',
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
    return { label: DEX_PARTS.find((k) => k.id === kind)?.label ?? 'Dex' };
  }
  if (Object.hasOwn(TITLES, head)) return { label: TITLES[head] };
  if (head === 'battle' && !last) return { label: 'Battle' };
  if (head === 'pokemon' || head === 'battle') {
    const mon = game?.monBySlug.get(last) ?? game?.mon.get(Number(last));
    const name = mon?.name ?? getDisplayName(last);
    return {
      label: head === 'battle' ? `Against ${name}` : name,
      ...(mon && { mon: mon.id }),
    };
  }
  if (head === 'game') return { label: versionGroupLabel(last) };
  if (head === 'generation')
    return {
      label: /^\d+$/.test(last)
        ? `Generation ${ROMAN[Number(last)] ?? last}`
        : formatGeneration(last),
    };
  // a list of the reference, by the name its page has
  if (/^\/guide\/[^/?]+\/?(\?|$)/.test(to)) {
    const list = GUIDE_GROUPS.flatMap((g) => g.resources).find(
      (r) => r.id === last
    );
    if (list) return { label: list.title };
  }
  const named =
    head === 'move'
      ? (game?.moveBySlug.get(last) ?? game?.move.get(Number(last)))
      : head === 'location'
        ? game?.placeBySlug.get(last)
        : undefined;
  return { label: named?.name ?? getDisplayName(last || head) };
}
