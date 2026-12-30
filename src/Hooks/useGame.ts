import React from 'react';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, idFromUrl, useApi, useOptionalApi } from '../api/pokeapi';
import { baseGame, generationNumber } from '../Utils/games';
import { SPECIAL_TYPES, movesOfTypeIn } from '../Utils/history';
import { useSelection } from '../Utils/selection';
import { compareVersionGroups } from '../Utils/text';
import { TYPES } from '../Utils/typeChart';
import type {
  DamageClass,
  Generation,
  NamedAPIResourceList,
  Pokedex,
  Type,
  VersionGroup,
} from '../types/pokeapi';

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [generation, field, gameCube]
  );
}

/** What existed in the selected game; null with no game, or when `all` is set. */
export function useIntroducedByGame(
  field: 'moves' | 'abilities',
  all: boolean
) {
  const { game, generation } = useGame();
  return useIntroducedBy(
    generation && !all ? generation : 0,
    field,
    hasShadowMoves(game)
  );
}

/**
 * The names of the moves of a damage class; undefined when none is chosen.
 * Before generation 4 a move's type decided whether it was physical or special.
 */
export function useMovesOfClass(
  damageClass: string,
  generation: number | null
) {
  const byType =
    Boolean(damageClass) &&
    damageClass !== 'status' &&
    generation !== null &&
    generation < 4;
  const listed = useOptionalApi<DamageClass>(
    damageClass && `move-damage-class/${byType ? 'status' : damageClass}`
  );
  // Shadow moves have always had a class of their own
  const current = useOptionalApi<DamageClass>(
    byType && `move-damage-class/${damageClass}`
  );
  const shadow = useOptionalApi<Type>(byType && 'type/shadow');
  const typeNames = byType
    ? TYPES.filter(
        (type) => SPECIAL_TYPES.has(type) === (damageClass === 'special')
      )
    : [];
  const types = useSuspenseQueries({
    queries: typeNames.map((type) => apiQuery<Type>(`type/${type}`)),
  });
  return React.useMemo(() => {
    if (!listed) return undefined;
    const names = new Set(listed.moves.map((m) => m.name));
    if (!byType) return names;
    const shadowMoves = new Set(shadow?.moves.map((m) => m.name));
    return new Set([
      ...types
        .flatMap((t, index) =>
          movesOfTypeIn(
            typeNames[index],
            t.data.moves.map((m) => m.name),
            generation
          )
        )
        .filter((name) => !names.has(name)),
      ...(current?.moves.map((m) => m.name) ?? []).filter((name) =>
        shadowMoves.has(name)
      ),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [damageClass, byType, generation]);
}

/** The names of a type's moves in a generation; undefined with no type. */
export function useMovesOfType(type: string, generation: number | null) {
  const listed = useOptionalApi<Type>(type && `type/${type}`)?.moves;
  return React.useMemo(
    () =>
      listed &&
      new Set(
        movesOfTypeIn(
          type,
          listed.map((m) => m.name),
          generation
        )
      ),
    [listed, type, generation]
  );
}

/** Whether a game is one of the two with Shadow Pokémon. */
export const hasShadowMoves = (game: string | null) =>
  game === 'colosseum' || game === 'xd';

/** Every game, oldest first, grouped under its generation number. */
export function useGamesByGeneration() {
  const list = useApi<NamedAPIResourceList>('version-group?limit=50');
  const results = useSuspenseQueries({
    queries: list.results.map((g) =>
      apiQuery<VersionGroup>(`version-group/${g.name}`)
    ),
  });
  return React.useMemo(() => {
    const games = results
      .map((r) => r.data)
      .sort((a, b) => compareVersionGroups(a.name, b.name));
    const generations = new Map<number, VersionGroup[]>();
    for (const game of games) {
      const number = generationNumber(game.generation.name);
      generations.set(number, [...(generations.get(number) ?? []), game]);
    }
    return {
      games,
      generations: [...generations.entries()].sort(([a], [b]) => a - b),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
}
