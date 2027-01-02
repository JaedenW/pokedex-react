/*
  Which form comes of which. On its own, without imports, so that
  scripts/build-index.mjs can use it too.
*/
const REGION = /-(alola|galar|hisui|paldea)(-|$)/;

/** The region a regional form is from, e.g. "alola". */
export const formRegion = (name: string) => REGION.exec(name)?.[1];

// species that only ever evolve from a particular form
const EVOLVES_FROM_FORM: Record<string, string> = {
  obstagoon: 'galar',
  perrserker: 'galar',
  sirfetchd: 'galar',
  'mr-rime': 'galar',
  cursola: 'galar',
  runerigus: 'galar',
  overqwil: 'hisui',
  sneasler: 'hisui',
  clodsire: 'paldea',
  basculegion: 'white-striped',
};

/** Which of an earlier stage's varieties, default first, a Pokémon came from. */
export function preEvolutionForm(name: string, varieties: string[]) {
  const form =
    formRegion(name) ??
    Object.entries(EVOLVES_FROM_FORM).find(
      ([species]) => name === species || name.startsWith(`${species}-`)
    )?.[1];
  return (
    varieties.find((variety) => form && variety.endsWith(`-${form}`)) ??
    varieties[0]
  );
}
