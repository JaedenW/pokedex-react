import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { prefetchPokemonCard } from '../Utils/prefetchPokemonCard';
import { useLoadMoreOnVisible } from '../Hooks/useLoadMoreOnVisible';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import GameDex from './GameDex';
import { useTheme } from '../theme/ThemeProvider';
import PokemonCard, { type GridEntry } from './PokemonCard';
import PokemonCardSkeleton from './PokemonCardSkeleton';
import PokemonTile from './PokemonTile';
import ErrorBoundary from './ErrorBoundary';
import { cn } from '../Utils/cn';
import { EmptyState } from './ui';

const BATCH_SIZE = { cards: 24, compact: 60 };
// Lets the visible batch start its requests before the next batch is warmed
const PREFETCH_DELAY_MS = 600;

interface PokemonGridProps {
  entries: GridEntry[];
  view?: 'cards' | 'compact';
  /** Changing this starts the list again from the first batch */
  resetKey: string;
  emptyTitle?: string;
  emptyHint?: React.ReactNode;
}

function PokemonGrid({
  entries,
  view = 'cards',
  resetKey,
  emptyTitle = 'No Pokémon match',
  emptyHint,
}: PokemonGridProps) {
  const queryClient = useQueryClient();
  const { look } = useTheme();
  const batch = BATCH_SIZE[view];

  const [visibleCount, loadMore] = useVisibleCount(batch, resetKey);
  const hasMore = visibleCount < entries.length;
  const sentinelRef = useLoadMoreOnVisible(loadMore, hasMore, visibleCount);

  React.useEffect(() => {
    if (view !== 'cards' || look !== 'modern') return;
    const timer = setTimeout(() => {
      entries
        .slice(visibleCount, visibleCount + batch)
        .forEach(({ species }) =>
          prefetchPokemonCard(queryClient, species.url)
        );
    }, PREFETCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [entries, visibleCount, queryClient, view, batch, look]);

  if (!entries.length) {
    return <EmptyState title={emptyTitle}>{emptyHint}</EmptyState>;
  }

  const visible = entries.slice(0, visibleCount);
  // the first leads the page, unless there are too few to go round it
  const isFeatured = (index: number) => index === 0 && entries.length > 8;

  return (
    <div>
      {view === 'cards' && look === 'game' ? (
        <GameDex entries={visible} />
      ) : view === 'cards' ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((entry, index) => (
            <li
              key={entry.species.name}
              className={cn(isFeatured(index) && 'sm:col-span-2 sm:row-span-2')}
            >
              {/* a card that can't load still leads to its page */}
              <ErrorBoundary
                resetKey=""
                fallback={() => <PokemonTile {...entry} />}
              >
                <React.Suspense fallback={<PokemonCardSkeleton />}>
                  <PokemonCard {...entry} featured={isFeatured(index)} />
                </React.Suspense>
              </ErrorBoundary>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
          {visible.map((entry) => (
            <li key={entry.species.name}>
              <PokemonTile {...entry} />
            </li>
          ))}
        </ul>
      )}
      {hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-0" />}
    </div>
  );
}

// typing in a filter re-renders the page around it on every key
export default React.memo(PokemonGrid);
