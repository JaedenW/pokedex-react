import React from 'react';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, idFromUrl, useOptionalApi } from '../api/pokeapi';
import { baseGame, generationNumber } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import type { Generation, Pokedex, VersionGroup } from '../types/pokeapi';

/*
  API data never changes once loaded, so the memos below depend on what was
  asked for rather than on the query results.
*/

/** The selected game's details; empty while no game is selected. */
export function useGame() {
  const { game } = useSelection();
  const group = useOptionalApi<VersionGroup>(
    game ? `version-group/${game}` : null
  );
  const base = game && baseGame(game);
  const baseGroup = useOptionalApi<VersionGroup>(
    base && base !== game ? `version-group/${base}` : null
  );
  const names = (of?: VersionGroup) => of?.versions.map((v) => v.name) ?? [];
  return {
    game,
    group,
    generation: group ? generationNumber(group.generation.name) : null,
    /** The game's individual versions, e.g. Diamond and Pearl */
    versions: names(group),
    /** Those, then its base game's when it is DLC */
    wantedVersions: group ? [names(group), names(baseGroup)] : [],
    regions: group?.regions.map((r) => r.name) ?? [],
  };
}

/** The Pokémon a game offers, from its Pokédexes; null when it has none. */
export function useGameRoster(pokedexNames: string[]) {
  const dexes = useSuspenseQueries({
    queries: pokedexNames.map((name) => apiQuery<Pokedex>(`pokedex/${name}`)),
  });
  const key = pokedexNames.join(',');
  return React.useMemo(() => {
    if (!dexes.length) return null;
    return new Set(
      dexes.flatMap((d) =>
        d.data.pokemon_entries.map((e) => e.pokemon_species.name)
      )
    );
  }, [key]);
}

// Shadow moves are generation 3 data, but only exist in Colosseum and XD
const GAMECUBE_ONLY_ID = 10000;

/**
 * Everything of a kind introduced up to a generation, so long lists can hide
 * later additions; null when `generation` is 0.
 */
export function useIntroducedBy(
  generation: number,
  field: 'moves' | 'abilities' | 'pokemon_species',
  gameCube = false
) {
  const results = useSuspenseQueries({
    queries: Array.from({ length: generation }, (_, index) =>
      apiQuery<Generation>(`generation/${index + 1}`)
    ),
  });
  return React.useMemo(
    () =>
      generation
        ? new Set(
            results.flatMap((r) =>
              r.data[field]
                .filter((x) => gameCube || idFromUrl(x.url) < GAMECUBE_ONLY_ID)
                .map((x) => x.name)
            )
          )
        : null,
    [generation, field, gameCube]
  );
}
