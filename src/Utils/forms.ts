import { baseGame } from './games';

/*
  Alternate forms have ids past the species range. Those that differ in stats,
  types or moves can be put in a team; the rest are costumes, colours, or only
  appear in the middle of a battle.
*/
export { FIRST_FORM_ID } from './games';

const BATTLE_ONLY =
  /-(mega|gmax|primal|eternamax|totem|busted|zen|ultra|ash|school|noice|hangry|gulping|gorging|hero|pirouette|blade|complete|stellar|terastal|sunny|rainy|snowy)(-|$)/;
const COSTUMES =
  /^(pikachu|eevee|minior|koraidon|miraidon|squawkabilly|tatsugiri|maushold|dudunsparce|magearna|zarude|cramorant)-/;

/** Whether a form is one a team can hold. */
export const isTeamForm = (name: string) =>
  !BATTLE_ONLY.test(name) && !COSTUMES.test(name);

// the last form id of each stretch, and the generation those arrived in
const FORM_GENERATIONS = [
  [10003, 3],
  [10012, 4],
  [10015, 3],
  [10024, 5],
  [10090, 6],
  [10160, 7],
  [10249, 8],
] as const;

/** The generation a form with this id arrived in. */
export const formGeneration = (id: number) =>
  FORM_GENERATIONS.find(([last]) => id <= last)?.[1] ?? 9;

const REGION = /-(alola|galar|hisui|paldea)(-|$)/;

/** The region a regional form is from, e.g. "alola". */
export const formRegion = (name: string) => REGION.exec(name)?.[1];

/** Whether to offer a form for a team in a game. */
export function isFormOffered(
  name: string,
  id: number,
  game: string,
  generation: number
) {
  if (!isTeamForm(name) || formGeneration(id) > generation) return false;
  const region = formRegion(name);
  const base = baseGame(game);
  if (region && base === 'brilliant-diamond-shining-pearl') return false;
  if (region === 'hisui' && base === 'sword-shield') return false;
  if (region === 'galar' && base === 'legends-arceus') return false;
  return true;
}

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
