import { pokemonSpriteUrl, versionSpriteUrl } from '../api/sprites';
import type { GameDesign } from './games';

/** Small pictures for lists: the game's own where they are light enough. */
export function listSprites(design: GameDesign | null, id: number) {
  const usual = pokemonSpriteUrl(id);
  return design && !design.sprites.heavy
    ? [versionSpriteUrl(design.sprites, id), usual]
    : [usual];
}
