import { describe, expect, it } from 'vitest';
import {
  cleanEffectText,
  cleanFlavorText,
  compareVersionGroups,
  areaLabel,
  compareVersions,
  entryTitle,
  englishEffect,
  englishFlavorText,
  formLabel,
  formatDexNumber,
  formatGeneration,
  getDisplayName,
  getPokedexLabel,
  itemName,
  plural,
  versionGroupLabel,
  versionLabel,
} from './text';

const lang = (name: string) => ({ name, url: '' });

describe('getDisplayName', () => {
  it('capitalises each word', () => {
    expect(getDisplayName('thunder-wave')).toBe('Thunder Wave');
    expect(getDisplayName('double_damage_to', '_')).toBe('Double Damage To');
  });

  it('spells Pokémon with its accent', () => {
    expect(getDisplayName('all-other-pokemon')).toBe('All Other Pokémon');
  });

  it('labels the held and bag versions of Z-Crystals', () => {
    expect(getDisplayName('pikanium-z--held')).toBe('Pikanium Z (held)');
    expect(getDisplayName('pikanium-z--bag')).toBe('Pikanium Z (bag)');
  });
});

describe('cleanEffectText', () => {
  it('drops stray spaces before punctuation', () => {
    expect(cleanEffectText('Used in battle\n:  Catches a wild Pokémon.')).toBe(
      'Used in battle: Catches a wild Pokémon.'
    );
  });
});

describe('getPokedexLabel', () => {
  it('drops the region name from a regional Pokédex', () => {
    expect(getPokedexLabel('updated-johto', 'johto')).toBe('UPDATED');
    expect(getPokedexLabel('letsgo-kanto', 'kanto')).toBe('LETSGO');
  });

  it('labels the first Pokédex of a region as original', () => {
    expect(getPokedexLabel('kanto', 'kanto')).toBe('ORIGINAL');
  });
});

describe('formatDexNumber', () => {
  it('pads to three digits but never truncates', () => {
    expect(formatDexNumber(7)).toBe('#007');
    expect(formatDexNumber(1025)).toBe('#1025');
  });
});

describe('cleanFlavorText', () => {
  it('replaces the hard line and page breaks', () => {
    expect(cleanFlavorText('Spits fire that\nis hot enough\fto melt.')).toBe(
      'Spits fire that is hot enough to melt.'
    );
  });
});

describe('englishFlavorText', () => {
  it('keeps English entries and reads item text too', () => {
    const entries = englishFlavorText([
      { flavor_text: 'Bonjour', language: lang('fr') },
      { flavor_text: 'Hello\nthere', language: lang('en') },
      { text: 'A potion.', language: lang('en') },
    ]);
    expect(entries.map((e) => e.flavor_text)).toEqual([
      'Hello there',
      'A potion.',
    ]);
  });
});

describe('formLabel', () => {
  it('names forms without repeating the species', () => {
    expect(formLabel('charizard-mega-x', 'charizard')).toBe('Mega X');
    expect(formLabel('charizard', 'charizard')).toBe('Default');
    expect(formLabel('deoxys-attack', 'deoxys')).toBe('Attack');
  });
});

describe('formatGeneration', () => {
  it('uses roman numerals', () => {
    expect(formatGeneration('generation-viii')).toBe('Generation VIII');
  });
});

describe('game names', () => {
  it('has readable names for games', () => {
    expect(versionGroupLabel('sword-shield')).toBe('Sword / Shield');
    expect(versionLabel('firered')).toBe('FireRed');
    expect(versionGroupLabel('some-new-game')).toBe('Some New Game');
  });

  it('orders games by release, not by PokeAPI id', () => {
    const ordered = [
      'legends-za',
      'red-blue',
      'blue-japan',
      'scarlet-violet',
    ].sort(compareVersionGroups);
    expect(ordered).toEqual([
      'blue-japan',
      'red-blue',
      'scarlet-violet',
      'legends-za',
    ]);
  });
});

describe('soft hyphens and version names', () => {
  it('rejoins words split by a soft hyphen', () => {
    expect(cleanFlavorText('superb ac\u00ad\ncuracy. The water\nit')).toBe(
      'superb accuracy. The water it'
    );
  });

  it('names Japanese and DLC versions', () => {
    expect(versionLabel('red-japan')).toBe('Red (JP)');
    expect(versionLabel('the-teal-mask-violet')).toBe('The Teal Mask (Violet)');
    expect(versionLabel('the-isle-of-armor-sword')).toBe(
      'Isle of Armor (Sword)'
    );
  });
});

describe('names a slug cannot spell', () => {
  it('uses the real spelling of a species and its forms', () => {
    expect(getDisplayName('ho-oh')).toBe('Ho-Oh');
    expect(getDisplayName('mr-mime')).toBe('Mr. Mime');
    expect(getDisplayName('mr-mime-galar')).toBe('Mr. Mime Galar');
    expect(getDisplayName('farfetchd')).toBe('Farfetch’d');
    expect(getDisplayName('nidoran-f')).toBe('Nidoran♀');
    expect(getDisplayName('nidoran-m')).toBe('Nidoran♂');
  });

  it('keeps which copy of a Z-Crystal an item is', () => {
    const names = [{ name: 'Pikanium Z', language: { name: 'en' } }];
    expect(itemName({ name: 'pikanium-z--held', names })).toBe(
      'Pikanium Z (held)'
    );
    expect(itemName({ name: 'pikanium-z', names })).toBe('Pikanium Z');
  });
});

describe('text PokeAPI breaks', () => {
  const entry = (effect: string) => [
    { effect, short_effect: effect, language: { name: 'en', url: '' } },
  ];

  it('joins words broken at a hyphen, but not lists', () => {
    expect(cleanFlavorText('a life-\nform')).toBe('a life-form');
    expect(cleanFlavorText('Normal-\nand Fighting-type')).toBe(
      'Normal- and Fighting-type'
    );
  });

  it('drops placeholder effects', () => {
    expect(englishEffect(entry('XXX new effect for thing'))).toBeUndefined();
    expect(englishEffect(entry('Heals.'))?.effect).toBe('Heals.');
  });
});

describe('sortedVersions', () => {
  it('puts versions in release order', () => {
    expect(
      ['red-japan', 'scarlet', 'black', 'red', 'the-teal-mask-scarlet'].sort(
        compareVersions
      )
    ).toEqual([
      'red-japan',
      'red',
      'black',
      'scarlet',
      'the-teal-mask-scarlet',
    ]);
    expect(['black', 'xd', 'diamond'].sort(compareVersions)).toEqual([
      'xd',
      'diamond',
      'black',
    ]);
  });
});

describe('plural', () => {
  it('counts', () => {
    expect(plural(1, 'move')).toBe('1 move');
    expect(plural(0, 'move')).toBe('0 moves');
    expect(plural(1, 'berry', 'berries')).toBe('1 berry');
    expect(plural(2, 'berry', 'berries')).toBe('2 berries');
  });
});

describe('areaLabel', () => {
  it('names an area within its location', () => {
    expect(areaLabel('mt-coronet-1f-route-207', 'mt-coronet')).toBe(
      '1F Route 207'
    );
    expect(areaLabel('oreburgh-gate-b1f', 'oreburgh-gate')).toBe('B1F');
    expect(areaLabel('eterna-forest-area', 'eterna-forest')).toBe('Main area');
  });
});

describe('entryTitle', () => {
  const en = (name: string) => [{ name, language: { name: 'en' } }];
  it('tidies names PokeAPI left raw', () => {
    expect(entryTitle(en('Usual'), 'usual')).toBe('Usual');
    expect(entryTitle(en('damage_heal'), 'damage-heal')).toBe('Damage heal');
    expect(entryTitle(en('????'), 'no-eggs')).toBe('No Eggs');
    expect(entryTitle([], 'very-soft')).toBe('Very Soft');
  });
});
