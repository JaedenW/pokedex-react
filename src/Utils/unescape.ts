/** Part of an address as text; a stray % is part of it. */
export function unescapePart(part: string) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
