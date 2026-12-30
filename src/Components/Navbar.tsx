import { Link, useLocation } from 'react-router';
import Pokeball from '../Images/pokeball.png';
import { SearchIcon } from './Icons';
import { GameSelectorButton } from './GameSelector';
import { SECTIONS } from './sections';
import { useSearch } from '../Utils/SearchContext';
import { useSelection } from '../Utils/selection';
import { cn } from '../Utils/cn';

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform);

export default function Navbar() {
  const { pathname } = useLocation();
  const { openSearch } = useSearch();
  // not the one in the address, which may be a link to nowhere
  const { dex: pokedex } = useSelection();

  return (
    <header className="on-dark fixed inset-x-0 top-0 z-40 flex h-(--header-h) items-center gap-[min(0.75rem,3vw)] border-b-4 border-pk-yellow ds-gloss pr-[max(min(1rem,4vw),env(safe-area-inset-right,0px))] pl-[max(min(1rem,4vw),env(safe-area-inset-left,0px))] text-white shadow-[0_3px_0_var(--color-pk-navy-deep)] lg:px-6">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2.5"
        aria-label="Pokédex home"
      >
        <img
          className="size-[min(2.5rem,12vw)] lg:size-12"
          src={Pokeball}
          alt=""
        />
        <span className="mt-0.5 hidden t-h3 ds-text-dark min-[26rem]:inline lg:text-[2.25rem]">
          Pokédex
        </span>
      </Link>

      <nav
        aria-label="Sections"
        className="ml-3 hidden items-center gap-1 lg:flex"
      >
        {SECTIONS.map((section) => {
          const active = section.isActive(pathname);
          return (
            <Link
              key={section.id}
              to={section.to(pokedex)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full border-[3px] px-1.5 t-body font-bold transition xl:px-3',
                active
                  ? 'ds-gloss-yellow text-pk-navy ds-key'
                  : 'border-transparent text-white/85 hover:border-white/25 hover:bg-white/10 hover:text-white'
              )}
            >
              <section.icon className="size-5" />
              {section.label}
            </Link>
          );
        })}
      </nav>

      <GameSelectorButton className="ml-auto max-w-52 sm:max-w-64" />
      <button
        type="button"
        onClick={openSearch}
        aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
        className="hidden h-11 w-44 items-center gap-2.5 rounded-full bg-pk-navy-deep/60 px-4 text-left t-small text-white/75 shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)] ring-1 ring-white/30 transition hover:bg-white/20 xl:flex xl:w-60 2xl:w-72"
      >
        <SearchIcon className="size-5 shrink-0" />
        <span className="flex-1 truncate">Search…</span>
        <kbd
          aria-hidden="true"
          className="hidden rounded-md border border-white/30 px-1.5 py-0.5 t-label text-white/70 xl:inline"
        >
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search"
        className="flex size-[min(2.75rem,12vw)] shrink-0 items-center justify-center rounded-full bg-pk-navy-deep/60 ring-1 ring-white/30 xl:hidden"
      >
        <SearchIcon className="size-[min(1.5rem,6vw)]" />
      </button>
    </header>
  );
}
