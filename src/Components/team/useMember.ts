import {
  queryOptions,
  useSuspenseQuery,
  type QueryClient,
} from '@tanstack/react-query';
import { apiQuery, segment, speciesIndexPath } from '../../api/pokeapi';
import { isTeamForm, preEvolutionForm } from '../../Utils/forms';
import { learnsMovesIn, learnsetIn } from '../../Utils/history';
import { getDefaultVariety } from '../../Utils/species';
import type {
  NamedAPIResourceList,
  Pokemon,
  PokemonSpecies,
} from '../../types/pokeapi';

async function loadMember(client: QueryClient, name: string, game: string) {
  const load = <T>(path: string) => client.fetchQuery(apiQuery<T>(path));
  const loadPokemon = (form: string) =>
    load<Pokemon>(`pokemon/${segment(form)}`);
  const loadSpecies = (of: string) =>
    load<PokemonSpecies>(`pokemon-species/${segment(of)}`);

  const index = await load<NamedAPIResourceList>(speciesIndexPath);
  let species: PokemonSpecies;
  let pokemon: Pokemon;
  if (index.results.some((s) => s.name === name)) {
    species = await loadSpecies(name);
    pokemon = await loadPokemon(getDefaultVariety(species).pokemon.name);
    // some games only have another form, as Legends Arceus has Hisui's
    if (!learnsMovesIn(pokemon, game)) {
      const others = await Promise.all(
        species.varieties
          .filter((v) => !v.is_default && isTeamForm(v.pokemon.name))
          .map((v) => loadPokemon(v.pokemon.name))
      );
      pokemon = others.find((p) => learnsMovesIn(p, game)) ?? pokemon;
    }
  } else {
    pokemon = await loadPokemon(name);
    species = await loadSpecies(pokemon.species.name);
  }

  // a Mega or Gigantamax form knows what the Pokémon itself does
  let stage = pokemon.moves.length
    ? pokemon
    : await loadPokemon(getDefaultVariety(species).pokemon.name);
  const line = [stage];
  let from = species.evolves_from_species;
  while (from) {
    const earlier = await loadSpecies(from.name);
    const varieties = [
      getDefaultVariety(earlier),
      ...earlier.varieties.filter((v) => !v.is_default),
    ].map((v) => v.pokemon.name);
    stage = await loadPokemon(preEvolutionForm(stage.name, varieties));
    line.push(stage);
    from = earlier.evolves_from_species;
  }

  return { species, pokemon, learnable: learnsetIn(line, game) };
}

/** A team member as it is in a game, with every move it can know there. */
export const memberQuery = (name: string, game: string) =>
  queryOptions({
    queryKey: ['member', name, game],
    queryFn: ({ client }) => loadMember(client, name, game),
    // a Set doesn't survive being compared and merged as plain data
    structuralSharing: false,
  });

export const useMember = (name: string, game: string) =>
  useSuspenseQuery(memberQuery(name, game)).data;
