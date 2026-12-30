import { Link, useLocation } from 'react-router';
import { SECTIONS } from './sections';
import { useSelection } from '../Utils/selection';
import { cn } from '../Utils/cn';

// Thumb-reach navigation for phones and tablets
export default function BottomTabs() {
  const { pathname } = useLocation();
  // not the one in the address, which may be a link to nowhere
  const { dex: pokedex } = useSelection();

  return (
    <nav
      aria-label="Sections"
      className="on-dark fixed inset-x-0 bottom-0 z-40 flex h-(--tabbar-h) border-t-4 border-pk-yellow ds-gloss pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] lg:hidden"
    >
      {SECTIONS.map((section) => {
        const active = section.isActive(pathname);
        return (
          <Link
            key={section.id}
            to={section.to(pokedex)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'm-1 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border-[3px] t-bar font-bold transition short:my-0 short:flex-row short:gap-2',
              active
                ? 'ds-gloss-yellow text-pk-navy ds-key'
                : 'border-transparent text-white/80 active:bg-white/15'
            )}
          >
            <section.icon className="size-6 max-h-[8vw] max-w-[8vw] shrink-0" />
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
