/*
  Alternate forms have ids past the species range. Those that differ in stats,
  types or moves can be put in a team; the rest are costumes, colours, or only
  appear in the middle of a battle.
*/
export { FIRST_FORM_ID } from './games';
export { formRegion, preEvolutionForm } from './formFamily';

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
  // Zygarde's 10% form was given a new id later on
  id === 10181 ? 7 : (FORM_GENERATIONS.find(([last]) => id <= last)?.[1] ?? 9);

/** Whether to offer a form for a team, in a game that has these forms. */
export const isFormOffered = (name: string, id: number, forms: Set<number>) =>
  isTeamForm(name) && forms.has(id);
