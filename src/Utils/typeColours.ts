export const typeColours: Record<string, string> = {
  normal: '#A8A77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  fighting: '#C22E28',
  poison: '#A33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  psychic: '#F95587',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  dragon: '#6F35FC',
  dark: '#705746',
  steel: '#B7B7CE',
  fairy: '#D685AD',
};

export const DEFAULT_TYPE_COLOUR = '#68A090';
const INK = '#1e2742'; // --color-pk-ink

// WCAG relative luminance of a #rrggbb colour
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** White or dark ink, whichever reads better on a colour. */
export function textOn(background: string) {
  return contrastRatio(background, '#ffffff') >= contrastRatio(background, INK)
    ? '#ffffff'
    : INK;
}

/** The text colour for a type's badge. */
export const typeTextColour = (type: string) =>
  textOn(
    Object.hasOwn(typeColours, type) ? typeColours[type] : DEFAULT_TYPE_COLOUR
  );
