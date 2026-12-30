import { pokemonSpriteUrl, versionSpriteUrl } from '../api/sprites';
import type { Pokemon } from '../types/pokeapi';
import type { GameDesign } from './games';

interface Connection {
  saveData?: boolean;
  effectiveType?: string;
  /** Megabits a second */
  downlink?: number;
}

/** Whether to leave a moving picture out, to spare the reader or the wait. */
function wantsStill(extension: string) {
  const { connection = {} } = navigator as { connection?: Connection };
  // the Switch games' run to 4 MB, half a minute's wait on a slow connection
  const tooSlow =
    extension === 'webp' &&
    ((connection.effectiveType ?? '4g') !== '4g' ||
      (connection.downlink ?? 10) < 5);
  return (
    tooSlow ||
    connection.saveData === true ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Small pictures for lists: the game's own where they are light enough. */
export function listSprites(design: GameDesign | null, id: number) {
  const usual = pokemonSpriteUrl(id);
  return design && !design.sprites.heavy
    ? [versionSpriteUrl(design.sprites, id), usual]
    : [usual];
}

/** The game's own picture of a Pokémon, for the top of its page. */
export function gameSprite(
  design: GameDesign,
  pokemon: Pokemon,
  shiny: boolean
) {
  const { generation, game, transparent, extension } = design.sprites;
  if (extension !== 'png' && wantsStill(extension)) return undefined;
  const set = pokemon.sprites.versions?.[generation]?.[game] as
    Record<string, unknown> | undefined;
  const key = shiny ? 'front_shiny' : 'front_default';
  const clear = shiny ? 'front_shiny_transparent' : 'front_transparent';
  const url = (transparent && set?.[clear]) || set?.[key];
  return typeof url === 'string' ? url : undefined;
}
