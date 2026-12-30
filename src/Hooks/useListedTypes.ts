import React from 'react';
import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { apiQuery } from '../api/pokeapi';
import { memberTypesInGeneration, typesInGeneration } from '../Utils/teamPlan';
import { TYPES } from '../Utils/typeChart';
import { indexTypes } from '../Utils/typeIndex';
import type { Pokemon, Type } from '../types/pokeapi';

// all of them, or a Pokémon could be shown with one of its two types
const combineTypes = (results: UseQueryResult<Type>[]) => {
  const types = results.flatMap((result) => result.data ?? []);
  return types.length === TYPES.length ? indexTypes(types) : undefined;
};
const combinePokemon = (results: UseQueryResult<Pokemon>[]) =>
  new Map(results.flatMap(({ data }) => (data ? [[data.id, data]] : [])));

/**
 * The types of listed Pokémon in a generation, without holding up the list:
 * undefined until known. The types' own lists have them for every Pokémon, so
 * only one whose type didn't exist yet is looked up by itself.
 */
export function useListedTypes(ids: number[], generation: number | null) {
  const index = useQueries({
    queries: TYPES.map((type) => apiQuery<Type>(`type/${type}`)),
    combine: combineTypes,
  });
  const existing: readonly string[] = generation
    ? typesInGeneration(generation)
    : TYPES;
  const changed = ids.filter((id) =>
    index?.get(id)?.some((type) => !existing.includes(type))
  );
  const past = useQueries({
    queries: changed.map((id) => apiQuery<Pokemon>(`pokemon/${id}`)),
    combine: combinePokemon,
  });

  return React.useCallback(
    (id: number) => {
      const types = index?.get(id);
      if (!generation || !types) return types;
      const known: readonly string[] = typesInGeneration(generation);
      if (types.every((type) => known.includes(type))) return types;
      const pokemon = past.get(id);
      return pokemon && memberTypesInGeneration(pokemon, generation);
    },
    [index, past, generation]
  );
}
