import { pathFromUrl, useApi } from '../api/pokeapi';
import { getDefaultVariety } from '../Utils/species';
import { memberTypesInGeneration } from '../Utils/teamPlan';
import type { Pokemon, PokemonSpecies } from '../types/pokeapi';
import { useGame } from './useGame';

/** A species, its usual form, and the types that has in the selected game. */
export function usePokemonOf(speciesUrl: string) {
  const species = useApi<PokemonSpecies>(pathFromUrl(speciesUrl));
  const pokemon = useApi<Pokemon>(
    pathFromUrl(getDefaultVariety(species).pokemon.url)
  );
  const { generation } = useGame();
  const types = generation
    ? memberTypesInGeneration(pokemon, generation)
    : pokemon.types.map((t) => t.type.name);
  return { species, pokemon, types };
}
