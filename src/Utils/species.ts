import type { PokemonSpecies } from '../types/pokeapi';

export function getDefaultVariety(species: PokemonSpecies) {
  return (
    species.varieties.find((variety) => variety.is_default) ??
    species.varieties[0]
  );
}

/** Whether the species comes from eggs: Legendaries and the like don't. */
export const hatches = (species: PokemonSpecies) =>
  species.is_baby ||
  !species.egg_groups.some((group) => group.name === 'no-eggs');
