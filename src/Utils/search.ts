const normalise = (text: string) =>
  text
    .normalize('NFD') // splits é into e and an accent, dropped below
    .toLowerCase()
    .replace(/[-_/\s]+/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/ +/g, ' ')
    .trim();

/** Lower is a better match; Infinity means the query doesn't match. */
export function rankMatch(query: string, name: string) {
  const q = normalise(query);
  const n = normalise(name);
  if (!q) return Infinity;
  if (n === q) return 0;
  if (n.startsWith(q)) return 1;
  if (n.split(' ').some((word) => word.startsWith(q))) return 2;
  if (n.includes(q)) return 3;
  // "tm 24" for TM24, "hooh" for Ho-Oh
  const joined = q.replaceAll(' ', '');
  if (joined.length > 2 && n.replaceAll(' ', '').includes(joined)) return 3;
  return Infinity;
}

/** Whether any of the names match; a blank query filters nothing out. */
export const matches = (query: string, ...names: string[]) =>
  !normalise(query) ||
  names.some((name) => rankMatch(query, name) !== Infinity);

/**
 * Whether a Pokédex number starts with what was typed, as "25", "025" or
 * "#025"; null when a name was typed instead.
 */
export function matchesNumber(query: string, number: number) {
  const digits = /^#?(\d+)$/.exec(query.trim())?.[1];
  if (!digits) return null;
  const printed = digits.startsWith('0')
    ? String(number).padStart(3, '0')
    : String(number);
  return printed.startsWith(digits);
}

const idOf = (entry: { url?: string }) =>
  entry.url ? Number(entry.url.split('/').filter(Boolean).at(-1)) : 0;

/** Matches the name PokeAPI uses or the label it is shown with. */
const rankEntry = (query: string, entry: { name: string; label?: string }) =>
  Math.min(
    rankMatch(query, entry.name),
    entry.label ? rankMatch(query, entry.label) : Infinity
  );

/**
 * Best matches first. Ties go to the lower id (so Charmander comes before
 * Charcadet), then to the shorter name.
 */
export function searchNames<
  T extends { name: string; url?: string; label?: string },
>(query: string, entries: T[], limit: number) {
  return entries
    .map((entry) => ({ entry, rank: rankEntry(query, entry) }))
    .filter(({ rank }) => rank !== Infinity)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        idOf(a.entry) - idOf(b.entry) ||
        a.entry.name.length - b.entry.name.length ||
        a.entry.name.localeCompare(b.entry.name)
    )
    .slice(0, limit)
    .map(({ entry }) => entry);
}
