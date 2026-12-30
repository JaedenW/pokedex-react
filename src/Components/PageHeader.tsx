import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { BackIcon } from './Icons';
import { cn } from '../Utils/cn';

/** Small links above a title get a thumb-sized tap area without moving */
export const EYEBROW_LINKS =
  '[&_a]:relative [&_a]:after:absolute [&_a]:after:-inset-x-1 [&_a]:after:-inset-y-3';

/** Goes back in history when there is some, otherwise to a sensible fallback. */
export function BackButton({ fallback = '/' }: { fallback?: string }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() =>
        // React Router counts the entries it added; 0 is where the visit began
        window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback)
      }
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full ds-gloss-silver ds-key transition hover:brightness-105"
      aria-label="Go back"
    >
      <BackIcon />
    </button>
  );
}

export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  back,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  back?: string;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
      {back !== undefined && <BackButton fallback={back} />}
      <div className="min-w-0 flex-[1_1_14rem]">
        {eyebrow && (
          <p className={cn('mb-1 t-label text-pk-muted', EYEBROW_LINKS)}>
            {eyebrow}
          </p>
        )}
        <h1 className="t-h1 break-words text-pk-ink">{title}</h1>
        {subtitle && <p className="mt-1 t-body text-pk-muted">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
