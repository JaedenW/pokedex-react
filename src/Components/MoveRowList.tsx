import React from 'react';
import { Link } from 'react-router';
import { useLoadMoreOnVisible } from '../Hooks/useLoadMoreOnVisible';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import MoveRow, { MoveRowSkeleton } from './MoveRow';
import ErrorBoundary from './ErrorBoundary';
import { EmptyState, buttonClass } from './ui';
import { getDisplayName } from '../Utils/text';

interface MoveListItem {
  name: string;
  /** When set, the level (or 0 for "evolve") is shown first */
  level?: number;
  /** Shown first instead, e.g. the TM number */
  label?: string;
}

const BATCH = 30;

function FailedRow({ name, onRetry }: { name: string; onRetry: () => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pk-line bg-white px-3 py-2.5 sm:px-4">
      <Link
        to={`/move/${name}`}
        className="t-body font-bold text-pk-navy underline-offset-2 hover:underline"
      >
        {getDisplayName(name)}
      </Link>
      <span className="flex items-center gap-3 t-small text-pk-muted">
        Didn’t load
        <button
          type="button"
          onClick={onRetry}
          aria-label={`Try loading ${getDisplayName(name)} again`}
          className={buttonClass('secondary', 'sm')}
        >
          Try again
        </button>
      </span>
    </li>
  );
}

/** Moves rendered in batches as you scroll, each filling in as it loads. */
function MoveRowList({
  items,
  resetKey,
  emptyTitle = 'No moves found',
  game,
}: {
  items: MoveListItem[];
  resetKey: string;
  emptyTitle?: string;
  /** The game to give each move's values in, when not the selected one */
  game?: string;
}) {
  const [count, showMore] = useVisibleCount(BATCH, resetKey);
  const hasMore = count < items.length;
  const sentinelRef = useLoadMoreOnVisible(showMore, hasMore, count);

  if (!items.length) return <EmptyState title={emptyTitle} />;

  return (
    <>
      <ul className="space-y-2">
        {items.slice(0, count).map((item) => (
          <ErrorBoundary
            key={`${item.name}-${item.level ?? ''}-${item.label ?? ''}`}
            resetKey=""
            fallback={(_, retry) => (
              <FailedRow name={item.name} onRetry={retry} />
            )}
          >
            <React.Suspense fallback={<MoveRowSkeleton />}>
              <MoveRow {...item} game={game} />
            </React.Suspense>
          </ErrorBoundary>
        ))}
      </ul>
      {hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-0" />}
    </>
  );
}

// typing in a filter re-renders the page around it on every key
export default React.memo(MoveRowList);
