import { Link } from 'react-router';
import { useVisibleCount } from '../Hooks/useVisibleCount';
import { compareVersionGroups, versionGroupLabel } from '../Utils/text';
import { EmptyState, ShowMore } from './ui';
import type { NamedAPIResource } from '../types/pokeapi';

export interface ChipLink {
  to: string;
  label: string;
}

/** Links to games, oldest first. */
export const gameLinks = (games: NamedAPIResource[]): ChipLink[] =>
  games
    .map((game) => game.name)
    .sort(compareVersionGroups)
    .map((name) => ({ to: `/game/${name}`, label: versionGroupLabel(name) }));

const BATCH = 60;

/** A compact set of links, for lists too long or too plain to need rows. */
export default function LinkChips({
  items,
  emptyTitle = 'Nothing here',
}: {
  items: ChipLink[];
  emptyTitle?: string;
}) {
  const [count, showMore] = useVisibleCount(
    BATCH,
    `${items[0]?.to}|${items.length}`
  );

  if (!items.length) return <EmptyState title={emptyTitle} />;

  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {items.slice(0, count).map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="inline-flex min-h-10 items-center rounded-full ds-gloss-silver px-4 py-1 t-small font-bold ds-key transition hover:brightness-105"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <ShowMore shown={count} total={items.length} onMore={showMore} />
    </div>
  );
}
