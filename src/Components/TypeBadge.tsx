import type React from 'react';
import { Link } from 'react-router';
import {
  DEFAULT_TYPE_COLOUR,
  typeColours,
  typeTextColour,
} from '../Utils/typeColours';
import { getDisplayName } from '../Utils/text';
import { cn } from '../Utils/cn';
import { typeIconUrl } from '../api/sprites';

interface TypeBadgeProps {
  name: string;
  /** Renders a link to the type page; turn off inside another link. */
  linked?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: boolean;
  className?: string;
}

const SIZES = {
  sm: 'h-7 px-2.5 t-label',
  md: 'h-9 px-3 t-small',
  lg: 'h-11 px-5 t-body',
};

export default function TypeBadge({
  name,
  linked: wantsLink = true,
  size = 'md',
  icon = false,
  className,
}: TypeBadgeProps) {
  // the ??? type of Curse is only a placeholder, with nothing to show
  const linked = wantsLink && name !== 'unknown';
  const classes = cn(
    'type-badge inline-flex items-center gap-1.5 rounded-badge font-bold whitespace-nowrap',
    SIZES[size],
    linked &&
      // small badges keep their look but get a thumb-sized tap area
      'relative transition after:absolute after:inset-x-0 after:-inset-y-2 hover:brightness-110',
    linked &&
      size === 'sm' &&
      // for fingers they grow, so the areas of two rows don't run together
      'pointer-coarse:my-1 pointer-coarse:h-8 pointer-coarse:after:-inset-y-1.5',
    className
  );
  const style = {
    '--type': typeColours[name] ?? DEFAULT_TYPE_COLOUR,
    '--type-ink': typeTextColour(name),
  } as React.CSSProperties;
  const content = (
    <>
      {icon && typeIconUrl(name) && (
        <img
          src={typeIconUrl(name)}
          alt=""
          className={cn(
            'rounded-full bg-white/90',
            size === 'lg' ? 'size-7' : 'size-5'
          )}
          loading="lazy"
        />
      )}
      {name === 'unknown' ? '???' : getDisplayName(name)}
    </>
  );

  return linked ? (
    <Link to={`/type/${name}`} className={classes} style={style}>
      {content}
    </Link>
  ) : (
    <span className={classes} style={style}>
      {content}
    </span>
  );
}

/** The round type symbol on the type's colour. */
export function TypeIcon({
  name,
  className,
  decorative = false,
}: {
  name: string;
  className?: string;
  /** Silent for screen readers, when the type is named right beside it */
  decorative?: boolean;
}) {
  const label = decorative ? undefined : getDisplayName(name);
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full',
        className
      )}
      style={{ backgroundColor: typeColours[name] }}
    >
      <img
        src={typeIconUrl(name)}
        alt={label ?? ''}
        title={label}
        className="size-full"
        loading="lazy"
      />
    </span>
  );
}
