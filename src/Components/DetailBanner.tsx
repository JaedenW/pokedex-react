import type { CSSProperties, ReactNode } from 'react';
import { BackButton, EYEBROW_LINKS } from './PageHeader';
import { useTheme } from '../theme/ThemeProvider';
import { deepen } from '../theme/colour';
import { cn } from '../Utils/cn';

/**
 * The header of a detail page: the title, badges and an optional picture on
 * one colour, such as a type's. In a game's look it is the top screen instead,
 * with the title in its strip.
 */
export default function DetailBanner({
  back,
  eyebrow,
  title,
  subtitle,
  badges,
  media,
  colour,
}: {
  back: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  badges?: ReactNode;
  media?: ReactNode;
  colour?: string;
}) {
  const { look } = useTheme();
  const small = eyebrow && (
    <p className={cn('mb-1.5 t-label', EYEBROW_LINKS)}>{eyebrow}</p>
  );

  if (look === 'game') {
    return (
      <section
        className="mb-6 overflow-hidden frame p-2 sm:p-3"
        style={{ '--stage': colour } as CSSProperties}
      >
        <div className="on-bar title-strip flex items-center gap-4 px-4 py-3 sm:px-5">
          <BackButton fallback={back} />
          <div className="min-w-0 flex-1">
            {small}
            <h1 className="t-h1 break-words">{title}</h1>
          </div>
        </div>
        {(media || subtitle || badges) && (
          <div className="stage mt-2 flex flex-wrap items-center gap-4 rounded-row p-4 sm:mt-3 sm:gap-6 sm:p-6">
            {media && <div className="shrink-0">{media}</div>}
            <div className="min-w-0 flex-[1_1_14rem] space-y-3">
              {subtitle && (
                <p className="w-fit max-w-full frame px-4 py-2.5 t-body">
                  {subtitle}
                </p>
              )}
              {badges && (
                <div className="flex flex-wrap items-center gap-2">
                  {badges}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      className={cn(
        'mb-6 rounded-frame p-5 sm:p-8',
        colour
          ? 'on-colour text-white'
          : 'bg-sunken [--key-plain:var(--surface)]'
      )}
      style={colour ? { backgroundColor: deepen(colour) } : undefined}
    >
      <div className="mb-6 sm:mb-10">
        <BackButton fallback={back} />
      </div>
      <div className="flex flex-wrap items-end gap-5">
        <div className="min-w-0 flex-[1_1_12rem]">
          {small}
          <h1 className="t-h1 break-words">{title}</h1>
          {subtitle && <p className="mt-2 t-body">{subtitle}</p>}
          {badges && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {badges}
            </div>
          )}
        </div>
        {media && <div className="shrink-0">{media}</div>}
      </div>
    </section>
  );
}
