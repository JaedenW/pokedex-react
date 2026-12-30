import React from 'react';
import { defaultVersion } from '../Utils/games';
import {
  compareVersions,
  versionGroupLabel,
  versionLabel,
} from '../Utils/text';
import { useGame } from './useGame';

/**
 * Which version, such as Diamond or Pearl, to show something for: the selected
 * game's, or the latest there is. A pick lasts until the selected game changes.
 */
export function useVersionChoice(available: string[]) {
  const { game, wantedVersions } = useGame();
  const [picked, setPicked] = React.useState<{
    game: string | null;
    version: string;
  }>();

  const versions = [...new Set(available)].sort(compareVersions);
  const usual = defaultVersion(versions, wantedVersions);
  const own =
    picked?.game === game && versions.includes(picked.version)
      ? picked.version
      : undefined;
  const version = own ?? usual.version;

  return {
    versions,
    version,
    setVersion: (next: string) => setPicked({ game, version: next }),
    /** Said when the selected game has nothing, so another is shown */
    note:
      game && version && !own && !usual.matches
        ? `Nothing is recorded for ${versionGroupLabel(game)}, so this is ${versionLabel(version)}.`
        : null,
  };
}
