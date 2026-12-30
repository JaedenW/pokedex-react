import type { ReactNode } from 'react';
import { cn } from '../Utils/cn';

/** Small links above a title get a thumb-sized tap area without moving */
export const EYEBROW_LINKS =
  '[&_a]:relative [&_a]:after:absolute [&_a]:after:-inset-x-1 [&_a]:after:-inset-y-3';

export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    // the games put a page's title in a strip along the top of the screen
    <header className="on-bar title-strip mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 modern:pt-3 game:px-4 game:py-4 game:sm:px-6">
      <div className="min-w-0 flex-[1_1_14rem]">
        {eyebrow && (
          <p
            className={cn(
              'mb-1 t-label text-muted game:text-on-bar',
              EYEBROW_LINKS
            )}
          >
            {eyebrow}
          </p>
        )}
        <h1 className="t-h1 break-words">{title}</h1>
        {subtitle && (
          <p className="mt-1 max-w-prose t-body text-muted game:text-on-bar">
            {subtitle}
          </p>
        )}
      </div>
      {actions}
    </header>
  );
}
