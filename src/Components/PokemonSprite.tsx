import { officialArtworkUrl } from '../api/sprites';
import { listSprites } from '../theme/sprites';
import { useTheme } from '../theme/ThemeProvider';
import { cn } from '../Utils/cn';
import FallbackImage from './FallbackImage';

/** A small picture for lists, as the chosen game drew it in that look. */
export default function PokemonSprite({
  id,
  className,
}: {
  id: number;
  className?: string;
}) {
  const { design } = useTheme();
  return (
    <FallbackImage
      centred
      key={id}
      sources={[...listSprites(design, id), officialArtworkUrl(id)]}
      className={cn('sprite object-contain pixels', className)}
    />
  );
}
