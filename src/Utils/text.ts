import type { FlavorTextEntry, NamedAPIResource } from '../types/pokeapi';

// species whose spelling a slug can't carry
const SPELLINGS: Record<string, string> = {
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  farfetchd: 'Farfetch’d',
  sirfetchd: 'Sirfetch’d',
  'mr-mime': 'Mr. Mime',
  'mr-rime': 'Mr. Rime',
  'mime-jr': 'Mime Jr.',
  'ho-oh': 'Ho-Oh',
  'porygon-z': 'Porygon-Z',
  flabebe: 'Flabébé',
  'type-null': 'Type: Null',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
  'wo-chien': 'Wo-Chien',
  'chien-pao': 'Chien-Pao',
  'ting-lu': 'Ting-Lu',
  'chi-yu': 'Chi-Yu',
};
const SPELLED = new RegExp(`^(${Object.keys(SPELLINGS).join('|')})(?:-(.+))?$`);

export function getDisplayName(name: string, delim = '-'): string {
  const [, species, form] = SPELLED.exec(name) ?? [];
  if (species) {
    const spelled = SPELLINGS[species];
    return form ? `${spelled} ${getDisplayName(form)}` : spelled;
  }
  return (
    name
      // Z-Crystals come twice: "pikanium-z--held" and "pikanium-z--bag"
      .replace(/--(held|bag)$/, ' ($1)')
      .split(delim)
      .map((word) =>
        word === 'pokemon'
          ? 'Pokémon'
          : word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(' ')
  );
}

/** The English name of a resource, falling back to its slug. */
export const englishName = (
  names: { name: string; language: { name: string } }[] | undefined,
  slug: string
) =>
  names?.find((entry) => entry.language.name === 'en')?.name ??
  getDisplayName(slug);

/** An item's name, which for Z-Crystals leaves out which copy it is. */
export function itemName(item: {
  name: string;
  names: { name: string; language: { name: string } }[];
}) {
  const [, copy] = /--(held|bag)$/.exec(item.name) ?? [];
  return englishName(item.names, item.name) + (copy ? ` (${copy})` : '');
}

/** "1 move", "2 moves" */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** "sinnoh-route-201" -> "Route 201" when listing the Sinnoh region. */
export const locationLabel = (name: string, region?: string | null) =>
  getDisplayName(
    region && name.startsWith(`${region}-`)
      ? name.slice(region.length + 1)
      : name
  );

/** An area's own part of its name: "oreburgh-gate-b1f" -> "B1F". */
export function areaLabel(area: string, location: string) {
  const rest = area.startsWith(`${location}-`)
    ? area.slice(location.length + 1)
    : area;
  if (rest === 'area' || rest === location) return 'Main area';
  return getDisplayName(rest.replace(/-area$/, '')).replace(
    /\bB?\d+f\b/gi,
    (floor) => floor.toUpperCase()
  );
}

/** A Guide entry's name, some of which PokeAPI leaves raw or unknown. */
export function entryTitle(
  names: Parameters<typeof englishName>[0],
  slug: string
) {
  const name = englishName(names, slug).replaceAll('_', ' ').trim();
  if (!name || /^\?+$/.test(name)) return getDisplayName(slug);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** "generation-viii" -> "Generation VIII". */
export function formatGeneration(name: string) {
  const [, numeral = ''] = name.split('-');
  return `Generation ${numeral.toUpperCase()}`;
}

/** Zero-pads a Pokédex number: 7 -> "007", 1025 -> "1025". */
export const formatDexNumber = (value: number) =>
  `#${String(value).padStart(3, '0')}`;

/** PokeAPI flavour text contains hard line and page breaks. */
export const cleanFlavorText = (text: string) =>
  text
    .replace(/\u00ad\s*/g, '') // a word split over two lines
    // "life-\nform", but not "Normal-\nand Fighting-type"
    .replace(/(\w-)[\n\f](?!(?:and|or)\b)(?=\w)/g, '$1')
    .replace(/[\n\f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Effect text, with PokeAPI's stray spaces before punctuation removed. */
export const cleanEffectText = (text: string) =>
  cleanFlavorText(text).replace(/\s+([:;,!?])/g, '$1');

/** The English effect entry, its text tidied. */
export function englishEffect<
  T extends {
    effect: string;
    short_effect?: string;
    language: NamedAPIResource;
  },
>(entries: T[] = []): T | undefined {
  const entry = entries.find((e) => e.language.name === 'en');
  // PokeAPI's own placeholder for text nobody has written yet
  if (!entry || /^XXX new effect/i.test(entry.effect)) return undefined;
  return {
    ...entry,
    // long ones come in paragraphs
    effect: entry.effect
      .split(/\n\s*\n/)
      .map(cleanEffectText)
      .join('\n\n'),
    ...(entry.short_effect !== undefined && {
      short_effect: cleanEffectText(entry.short_effect),
    }),
  };
}

type WithLanguage = { language: NamedAPIResource };

export const english = <T extends WithLanguage>(entries: T[] = []) =>
  entries.filter((entry) => entry.language.name === 'en');

export const firstEnglish = <T extends WithLanguage>(entries: T[] = []) =>
  english(entries)[0];

export const englishFlavorText = (entries: FlavorTextEntry[] = []) =>
  english(entries).map((entry) => ({
    ...entry,
    flavor_text: cleanFlavorText(entry.flavor_text ?? entry.text ?? ''),
  }));

/** Species name from a PokeAPI form name: "charizard-mega-x" -> "Mega X". */
export function formLabel(formName: string, speciesName: string) {
  if (formName === speciesName) return 'Default';
  const rest = formName.startsWith(`${speciesName}-`)
    ? formName.slice(speciesName.length + 1)
    : formName;
  return getDisplayName(rest);
}

/** "kanto-route-2-south-towns-area" -> "Kanto Route 2 South Towns Area". */
export const formatLocationName = (name: string) => getDisplayName(name);

export const VERSION_GROUP_LABELS: Record<string, string> = {
  'red-green-japan': 'Red / Green (JP)',
  'blue-japan': 'Blue (JP)',
  'red-blue': 'Red / Blue',
  yellow: 'Yellow',
  'gold-silver': 'Gold / Silver',
  crystal: 'Crystal',
  'ruby-sapphire': 'Ruby / Sapphire',
  emerald: 'Emerald',
  'firered-leafgreen': 'FireRed / LeafGreen',
  colosseum: 'Colosseum',
  xd: 'XD',
  'diamond-pearl': 'Diamond / Pearl',
  platinum: 'Platinum',
  'heartgold-soulsilver': 'HeartGold / SoulSilver',
  'black-white': 'Black / White',
  'black-2-white-2': 'Black 2 / White 2',
  'x-y': 'X / Y',
  'omega-ruby-alpha-sapphire': 'Omega Ruby / Alpha Sapphire',
  'sun-moon': 'Sun / Moon',
  'ultra-sun-ultra-moon': 'Ultra Sun / Ultra Moon',
  'lets-go-pikachu-lets-go-eevee': "Let's Go Pikachu / Eevee",
  'sword-shield': 'Sword / Shield',
  'the-isle-of-armor': 'Isle of Armor',
  'the-crown-tundra': 'Crown Tundra',
  'brilliant-diamond-shining-pearl': 'Brilliant Diamond / Shining Pearl',
  'legends-arceus': 'Legends: Arceus',
  'scarlet-violet': 'Scarlet / Violet',
  'the-teal-mask': 'The Teal Mask',
  'the-indigo-disk': 'The Indigo Disk',
  'legends-za': 'Legends: Z-A',
  'mega-dimension': 'Mega Dimension',
  champions: 'Champions',
};

// Oldest first, each third version next to its pair; PokeAPI lists them by id,
// which isn't chronological
const VERSION_GROUP_ORDER = Object.keys(VERSION_GROUP_LABELS);

export const compareVersionGroups = (a: string, b: string) =>
  (VERSION_GROUP_ORDER.indexOf(a) + 1 || 999) -
  (VERSION_GROUP_ORDER.indexOf(b) + 1 || 999);

export const versionGroupLabel = (name: string) =>
  Object.hasOwn(VERSION_GROUP_LABELS, name)
    ? VERSION_GROUP_LABELS[name]
    : getDisplayName(name);

/** Every Pokémon from every game, for when no one game is chosen. */
export const NATIONAL_DEX = 'National Dex';

/** What is being read, by name: a game, or all of them. */
export const gameLabel = (game: string | null) =>
  game ? versionGroupLabel(game) : NATIONAL_DEX;
/** The same inside a sentence: "in Platinum", "in the National Dex" */
export const gameInWords = (game: string | null) =>
  game ? versionGroupLabel(game) : `the ${NATIONAL_DEX}`;

const VERSION_LABELS: Record<string, string> = {
  firered: 'FireRed',
  leafgreen: 'LeafGreen',
  heartgold: 'HeartGold',
  soulsilver: 'SoulSilver',
  'omega-ruby': 'Omega Ruby',
  'alpha-sapphire': 'Alpha Sapphire',
  'lets-go-pikachu': "Let's Go Pikachu",
  'lets-go-eevee': "Let's Go Eevee",
  'black-2': 'Black 2',
  'white-2': 'White 2',
  'legends-arceus': 'Legends: Arceus',
  'legends-za': 'Legends: Z-A',
  'red-japan': 'Red (JP)',
  'green-japan': 'Green (JP)',
  'blue-japan': 'Blue (JP)',
  xd: 'XD',
  x: 'X',
  y: 'Y',
};

// single versions in release order
export const VERSION_ORDER = [
  'red-japan',
  'green-japan',
  'blue-japan',
  'red',
  'blue',
  'yellow',
  'gold',
  'silver',
  'crystal',
  'ruby',
  'sapphire',
  'emerald',
  'firered',
  'leafgreen',
  'colosseum',
  'xd',
  'diamond',
  'pearl',
  'platinum',
  'heartgold',
  'soulsilver',
  'black',
  'white',
  'black-2',
  'white-2',
  'x',
  'y',
  'omega-ruby',
  'alpha-sapphire',
  'sun',
  'moon',
  'ultra-sun',
  'ultra-moon',
  'lets-go-pikachu',
  'lets-go-eevee',
  'sword',
  'shield',
  'the-isle-of-armor-sword',
  'the-isle-of-armor-shield',
  'the-crown-tundra-sword',
  'the-crown-tundra-shield',
  'brilliant-diamond',
  'shining-pearl',
  'legends-arceus',
  'scarlet',
  'violet',
  'the-teal-mask-scarlet',
  'the-teal-mask-violet',
  'the-indigo-disk-scarlet',
  'the-indigo-disk-violet',
  'legends-za',
  'mega-dimension',
  'champions',
];

/** Puts single versions, such as "red" and "blue", in release order. */
export const compareVersions = (a: string, b: string) =>
  (VERSION_ORDER.indexOf(a) + 1 || 999) - (VERSION_ORDER.indexOf(b) + 1 || 999);

export function versionLabel(name: string) {
  // DLC comes once per base version: "the-teal-mask-scarlet"
  const [, dlc, base] =
    /^(the-.+)-(sword|shield|scarlet|violet)$/.exec(name) ?? [];
  if (dlc) return `${versionGroupLabel(dlc)} (${getDisplayName(base)})`;
  return Object.hasOwn(VERSION_LABELS, name)
    ? VERSION_LABELS[name]
    : getDisplayName(name);
}

/** A type by name; what had none before generation 5 was written as ???. */
export const typeLabel = (type: string) =>
  type === 'unknown' ? '???' : getDisplayName(type);
