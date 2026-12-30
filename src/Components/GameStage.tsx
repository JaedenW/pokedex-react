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
  alt = '',
  className,
}: {
  pokemon: Pokemon;
  speciesId: number;
  colour?: string;
  shiny?: boolean;
  alt?: string;
  className?: string;
}) {
  const { design } = useTheme();
  const own = design && gameSprite(design, pokemon, shiny);
  // a Pokémon the game never had still looks at home beside those it did
  const stillDrawn = design?.sprites.pixels
    ? [pokemonSpriteUrl(pokemon.id, shiny)]
    : [homeRenderUrl(pokemon.id, shiny)];

  return (
    <div
      className={cn('stage rounded-row', className)}
      style={{ '--stage': colour } as CSSProperties}
    >
      <div className="stand" />
      <FallbackImage
        key={`${pokemon.id}${shiny}${own}`}
        lazy={false}
        sources={[
          own,
          ...stillDrawn,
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
