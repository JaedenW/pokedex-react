import type { CSSProperties } from 'react';
import {
  homeRenderUrl,
  officialArtworkUrl,
  pokemonSpriteUrl,
} from '../api/sprites';
import { gameSprite } from '../theme/sprites';
import { useTheme } from '../theme/ThemeProvider';
import { cn } from '../Utils/cn';
import type { Pokemon } from '../types/pokeapi';
import FallbackImage from './FallbackImage';

/** A Pokémon on its stand, in the chosen game's own art where there is any. */
export default function GameStage({
  pokemon,
  speciesId,
  colour,
  shiny = false,
  still = false,
  alt = '',
  className,
}: {
  pokemon: Pokemon;
  speciesId: number;
  colour?: string;
  shiny?: boolean;
  /** Leave out moving pictures, which run to megabytes */
  still?: boolean;
  alt?: string;
  className?: string;
}) {
  const { design } = useTheme();
  const own =
    design && !(still && design.sprites.heavy)
      ? gameSprite(design, pokemon, shiny)
      : undefined;
  // a Pokémon the game never had still looks at home beside those it did
  const sprite = pokemonSpriteUrl(pokemon.id, shiny);
  const render = homeRenderUrl(pokemon.id, shiny);

  return (
    <div
      className={cn('stage rounded-row', className)}
      style={{ '--stage': colour } as CSSProperties}
    >
      <div className="stand" />
      <FallbackImage
        key={design?.sprites.pixels ? 'dots' : 'model'}
        previews={design?.sprites.pixels ? undefined : [sprite, render]}
        lazy={false}
        sources={[
          own,
          design?.sprites.pixels ? sprite : render,
          officialArtworkUrl(pokemon.id, shiny),
          officialArtworkUrl(speciesId, shiny),
        ]}
        alt={alt}
        className={cn(
          'sprite bob absolute inset-x-0 bottom-[7%] mx-auto flex h-[84%] w-auto max-w-full object-contain object-bottom',
          design?.sprites.pixels && 'pixels'
        )}
      />
    </div>
  );
}
