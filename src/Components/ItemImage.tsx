import React from 'react';
import { itemSpriteUrl } from '../api/sprites';
import { BagIcon } from './Icons';
import { centre } from '../Utils/centre';
import { cn } from '../Utils/cn';

// Some items have no artwork in the sprites repository
export default function ItemImage({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState<string>();

  // it may be there once the connection is back
  React.useEffect(() => {
    if (!failed) return;
    const again = () => setFailed(undefined);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [failed]);

  if (failed === name) {
    return (
      <span
        className={cn('flex items-center justify-center text-line', className)}
      >
        <BagIcon className="size-1/2" />
      </span>
    );
  }

  return (
    <img
      crossOrigin="anonymous"
      src={itemSpriteUrl(name)}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={(event) => centre(event.currentTarget)}
      onError={() => setFailed(name)}
      className={cn('object-contain pixels', className)}
    />
  );
}
