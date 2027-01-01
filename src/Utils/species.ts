import { idFromUrl } from '../api/pokeapi';
import type { PokemonSpecies } from '../types/pokeapi';

export function getDefaultVariety(species: PokemonSpecies) {
  return (
    species.varieties.find((variety) => variety.is_default) ??
    species.varieties[0]
  );
}

/** The variety with this id, or the default one. */
export const varietyOf = (species: PokemonSpecies, id: number) =>
  species.varieties.find((v) => idFromUrl(v.pokemon.url) === id) ??
  getDefaultVariety(species);

/** Whether the species comes from eggs: Legendaries and the like don't. */
export const hatches = (species: PokemonSpecies) =>
  species.is_baby ||
  !species.egg_groups.some((group) => group.name === 'no-eggs');
