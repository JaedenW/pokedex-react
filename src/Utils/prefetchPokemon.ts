import { unescapePart } from './unescape';
import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { apiQuery, apiUrl, segment } from '../api/pokeapi';
import type { Pokemon, PokemonSpecies } from '../types/pokeapi';
import { fetchJson, HttpError } from './fetchJson';
import { getDefaultVariety } from './species';

type Resolved =
  { species: PokemonSpecies } | { redirect: string; form: string | null };

// Links may name a species ("charizard"), a form ("charizard-mega-x") or an id
async function resolveSpecies(name: string): Promise<Resolved> {
  try {
    return {
      species: await fetchJson<PokemonSpecies>(
        apiUrl(`pokemon-species/${segment(name)}`)
      ),
    };
  } catch (error) {
    if (!(error instanceof HttpError && error.status === 404)) throw error;
    const pokemon = await fetchJson<Pokemon>(
      apiUrl(`pokemon/${segment(name)}`)
    );
    // the default form ("deoxys-normal") is the species page as it is
    return {
      redirect: pokemon.species.name,
      form: pokemon.is_default ? null : pokemon.name,
    };
  }
}

export const resolveQuery = (name: string) =>
  queryOptions({
    queryKey: ['resolve-species', name],
    queryFn: () => resolveSpecies(name),
  });

/** Loads what the top of a Pokémon's page needs, given a link to it. */
export async function prefetchPokemon(queryClient: QueryClient, href: string) {
  const name = unescapePart(href.split(/[/?#]/)[2] ?? '');
  try {
    const found = await queryClient.ensureQueryData(resolveQuery(name));
    if ('redirect' in found) return;
    const { pokemon } = getDefaultVariety(found.species);
    await queryClient.prefetchQuery(
      apiQuery<Pokemon>(`pokemon/${segment(pokemon.name)}`)
    );
  } catch {
    // best effort: the page fetches for itself if this fails
  }
}
