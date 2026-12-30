import { Link, useLocation } from 'react-router';
import Pokeball from '../Images/pokeball.png';
import { LookPicker } from './Appearance';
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
    <header className="on-bar fixed inset-x-0 top-0 z-40 flex h-(--header-h) items-center gap-[min(0.625rem,2vw)] border-b-(length:--bar-edge) bar pr-[max(min(1rem,4vw),env(safe-area-inset-right,0px))] pl-[max(min(1rem,4vw),env(safe-area-inset-left,0px))] lg:px-6">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2.5"
        aria-label="Pokédex home"
      >
        <img
          className="size-[min(2.25rem,11vw)] lg:size-10"
          src={Pokeball}
          alt=""
        />
        <span className="hidden t-h3 min-[30rem]:inline lg:hidden xl:inline">
          Pokédex
        </span>
      </Link>

      <nav
        aria-label="Sections"
        className="ml-1 hidden items-center gap-0.5 lg:flex xl:ml-3"
      >
        {SECTIONS.map((section) => {
          const active = section.isActive(pathname);
          return (
            <Link
              key={section.id}
              to={section.to(pokedex)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-key px-2.5 t-body font-semibold transition xl:px-3',
                active
                  ? 'bg-on-bar/10 game:bg-accent game:text-on-accent'
                  : 'hover:bg-on-bar/10'
              )}
            >
              <section.icon className="hidden size-5 xl:block" />
              {section.label}
            </Link>
          );
        })}
      </nav>

      <GameSelectorButton className="ml-auto max-w-52 lg:max-w-44 xl:max-w-56" />
      <button
        type="button"
        onClick={openSearch}
        aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
        className="hidden h-11 w-52 items-center gap-2.5 rounded-key bg-on-bar/10 px-4 text-left t-small transition hover:bg-on-bar/20 2xl:flex"
      >
        <SearchIcon className="size-5 shrink-0" />
        <span className="flex-1 truncate">Search…</span>
        <kbd
          aria-hidden="true"
          className="rounded-badge border border-on-bar/30 px-1.5 py-0.5 t-label"
        >
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search"
        className="flex size-[min(2.75rem,12vw)] shrink-0 items-center justify-center rounded-key bg-on-bar/10 transition hover:bg-on-bar/20 2xl:hidden"
      >
        <SearchIcon className="size-[min(1.5rem,6vw)]" />
      </button>
      <LookPicker />
    </header>
  );
}
