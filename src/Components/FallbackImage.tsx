import React from 'react';
import { cn } from '../Utils/cn';
import { PokeballOutline } from './Icons';

/** Tries each picture in turn; not every form has every kind of artwork. */
export default function FallbackImage({
  sources,
  alt = '',
  className,
  lazy = true,
}: {
  sources: (string | null | undefined)[];
  alt?: string;
  className?: string;
  lazy?: boolean;
}) {
  const [failed, setFailed] = React.useState<string[]>([]);
  const src = sources.find((source) => source && !failed.includes(source));

  if (!src) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn(
          'inline-flex items-center justify-center text-pk-line',
          className
        )}
      >
        <PokeballOutline aria-hidden="true" className="size-1/2" />
      </span>
    );
  }
  return (
    <img
      key={src}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      onError={() => setFailed((list) => [...list, src])}
      className={className}
    />
  );
}
