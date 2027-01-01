import React from 'react';
import { loadImage } from '../Utils/imageLoads';
import { imagePlan } from '../Utils/imageSteps';
import { centre } from '../Utils/centre';
import { cn } from '../Utils/cn';
import { PokeballOutline } from './Icons';

const NONE: string[] = [];

/**
 * Tries each picture in turn; not every form has every kind of artwork. When
 * the picture changes, the old one stays until the new one has loaded, so give
 * it a `key` if it can come to be of something else.
 */
export default function FallbackImage({
  sources,
  previews = NONE,
  alt = '',
  className,
  style,
  lazy = true,
  centred = false,
}: {
  sources: (string | null | undefined)[];
  /** Lighter pictures to show while the real one loads, lightest first */
  previews?: string[];
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  lazy?: boolean;
  /** Puts the drawing, not its frame, in the middle of a square box */
  centred?: boolean;
}) {
  const [failed, setFailed] = React.useState(NONE);
  const [shown, setShown] = React.useState<string>();
  const { src, next, waiting } = imagePlan({
    sources,
    previews,
    shown,
    failed,
  });
  const fail = (url: string) => setFailed((list) => [...list, url]);

  // what couldn't be fetched may be there once the connection is back
  const missed = failed.length > 0;
  React.useEffect(() => {
    if (!missed) return;
    const again = () => setFailed(NONE);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [missed]);

  React.useEffect(() => {
    if (!next) return;
    return loadImage(
      next,
      () => setShown(next),
      () => fail(next)
    );
  }, [next]);

  if (!src) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        style={style}
        className={cn(
          'inline-flex items-center justify-center text-line',
          className
        )}
      >
        <PokeballOutline aria-hidden="true" className="size-1/2" />
      </span>
    );
  }
  return (
    <img
      // only a picture asked for this way may be measured
      crossOrigin={centred ? 'anonymous' : undefined}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      data-stand-in={
        (previews.includes(src) && src === previews[0]) || undefined
      }
      data-waiting={waiting || undefined}
      onLoad={(event) => {
        if (centred) centre(event.currentTarget);
        setShown(src);
      }}
      onError={() => fail(src)}
      className={className}
      style={style}
    />
  );
}
