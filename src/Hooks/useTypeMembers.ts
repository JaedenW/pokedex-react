import React from 'react';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, idFromUrl } from '../api/pokeapi';
import { typeMembersIn, typesInGeneration } from '../Utils/teamPlan';
import { TYPES } from '../Utils/typeChart';
import type { Pokemon, Type } from '../types/pokeapi';

// the last Pokémon of each generation; later ones never had other types
const LAST_SPECIES = [151, 251, 386, 493, 649, 721, 809, 905, 1025];

/**
 * The ids of each type's Pokémon, as of a generation. Among the Pokémon in
 * `ids`, only those of a type added later (Fairy, Dark, Steel) can have had
 * other types before, so just those are looked up.
 */
export function useTypeMembers(
  types: string[],
  generation: number | null,
  ids: Set<number>
): Set<number>[] {
  const existing: readonly string[] =
    generation && types.length ? typesInGeneration(generation) : TYPES;
  const later = TYPES.filter((type) => !existing.includes(type));
  const names = [...types, ...later];
  const results = useSuspenseQueries({
    queries: names.map((type) => apiQuery<Type>(`type/${type}`)),
  });
  const laterIds = [
    ...new Set(
      results
        .slice(types.length)
        .flatMap((r) => r.data.pokemon.map((p) => idFromUrl(p.pokemon.url)))
    ),
  ].filter(
    (id) => ids.has(id) && id <= (LAST_SPECIES[(generation ?? 0) - 1] ?? 0)
  );
  const changed = useSuspenseQueries({
    queries: laterIds.map((id) => apiQuery<Pokemon>(`pokemon/${id}`)),
  });

  const key = `${types}|${generation}|${laterIds}`;
  return React.useMemo(
    () =>
      types.map((_, index) =>
        typeMembersIn(
          results[index].data,
          changed.map((r) => r.data),
          generation ?? Infinity
        )
      ),
    // API data never changes, so the names identify it
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );
}
