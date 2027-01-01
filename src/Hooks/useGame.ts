import { useOptionalApi } from '../api/pokeapi';
import { baseGame, generationNumber } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import type { VersionGroup } from '../types/pokeapi';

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
