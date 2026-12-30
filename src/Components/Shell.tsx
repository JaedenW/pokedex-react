import type { ComponentProps, ReactNode } from 'react';
import {
  Link as PlainLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router';
import React from 'react';
import Pokeball from '../Images/pokeball.png';
import { useJournal } from '../data/journal';
import { usePeekGame } from '../data/load';
import { nameOf, parentOf, sectionOf, type Section } from '../data/pages';
import { backTo, trailOf, withoutTrail } from '../data/trail';
import { dialogOpen } from '../Hooks/useDialog';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { versionGroupLabel } from '../Utils/text';
import { LookPicker } from './Appearance';
import {
  BackIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  PinIcon,
  PokeballIcon,
  SearchIcon,
  TeamIcon,
} from './Icons';
import Link from './Link';
import PokemonSprite from './PokemonSprite';

/** The pages that led here, oldest first, and this one. */
function Trail() {
  const { pathname, search } = useLocation();
  const { shownGame } = useSelection();
  const game = usePeekGame(shownGame);
  const here = withoutTrail(pathname + search);
  const led = trailOf(search);
  const parent = parentOf(pathname);
  const pages = led.length ? led : parent ? [parent] : [];
  const steps = [
    ...pages.map((page, index) => ({
      to: led.length ? backTo(pages, index) : page,
      ...nameOf(page, game),
    })),
    { to: here, ...nameOf(here, game) },
  ];
  const last = steps.length - 1;
  const back = steps[last - 1];

  return (
    <nav aria-label="Where you are" className="min-w-0 flex-1 overflow-hidden">
      <ol className="flex min-w-0 items-center gap-1">
        {steps.map((step, index) => (
          <li
            // a page can only be on it once
            key={step.to}
            className={cn(
              'flex min-w-0 items-center gap-1',
              index < last && 'max-sm:hidden',
              index < last - 2 && 'max-lg:hidden'
            )}
          >
            {index > 0 && (
              <ChevronRightIcon className="size-4 shrink-0 opacity-70 max-sm:hidden" />
            )}
            {index === last && back && (
              <PlainLink
                to={back.to}
                aria-label={`Back to ${back.label}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-on-bar/10 sm:hidden"
              >
                <BackIcon className="size-5" />
              </PlainLink>
            )}
            <PlainLink
              to={step.to}
              aria-current={index === last ? 'page' : undefined}
              // this page is only named here; its trail stays as it is
              onClick={(event) => index === last && event.preventDefault()}
              className={cn(
                'inline-flex h-10 min-w-0 items-center gap-1 rounded-full px-3 t-small font-bold',
                index === last ? 'bg-on-bar/10' : 'hover:bg-on-bar/10'
              )}
            >
              {step.mon && (
                <PokemonSprite
                  id={step.mon}
                  className="-ml-1.5 size-8 shrink-0 max-sm:hidden"
                />
              )}
              <span className="truncate">{step.label}</span>
            </PlainLink>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Header() {
  const { pathname, search } = useLocation();
  // on a phone the way back takes its place
  const hasBack = trailOf(search).length > 0 || parentOf(pathname) !== null;
  const { shownGame: game } = useSelection();
  const label = game ? versionGroupLabel(game) : 'every game';
  return (
    <header className="on-bar fixed inset-x-0 top-0 z-40 flex h-(--header-h) items-center gap-[min(0.5rem,1.5vw)] border-b-(length:--bar-edge) bar pr-[max(min(0.75rem,3vw),env(safe-area-inset-right,0px))] pl-[max(min(0.75rem,3vw),env(safe-area-inset-left,0px))] lg:px-6">
      <PlainLink
        to="/"
        aria-label="Pokédex, start"
        className={cn(
          'flex size-11 shrink-0 items-center justify-center',
          hasBack && 'max-sm:hidden'
        )}
      >
        <img className="size-9" src={Pokeball} alt="" />
      </PlainLink>
      <Trail />
      <Link
        to="/games"
        aria-label={`Reading as ${label}: change game`}
        aria-current={pathname === '/games' ? 'page' : undefined}
        className="flex h-11 max-w-[38vw] min-w-0 shrink-0 items-center gap-2 key key-accent px-3 t-bar font-bold transition hover:brightness-105 lg:max-w-72 lg:px-4 lg:t-small"
      >
        <PokeballIcon className="size-5 shrink-0" />
        <span className="shrink-0 max-xl:hidden">Reading as</span>
        <span className="truncate first-letter:uppercase">{label}</span>
        <ChevronDownIcon className="size-4 shrink-0 max-sm:hidden" />
      </Link>
      <LookPicker />
    </header>
  );
}

/* ---------- the dock ---------- */

const DOCK =
  'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[inherit] px-1 t-bar font-bold transition lg:h-12 lg:flex-row lg:gap-2 lg:px-5 lg:t-small short:h-11 short:flex-row short:gap-2';

function Place({
  to,
  current,
  wide,
  children,
  className,
  ...props
}: ComponentProps<typeof PlainLink> & {
  current: boolean;
  /** Takes the room the others leave */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <PlainLink
      to={to}
      aria-current={current ? 'true' : undefined}
      className={cn(
        DOCK,
        !wide && 'lg:flex-none',
        current ? 'bg-on-strong text-strong' : 'hover:bg-on-strong/10',
        className
      )}
      {...props}
    >
      {children}
    </PlainLink>
  );
}

const PLACES: {
  id: Section;
  to: string;
  label: string;
  Icon: typeof PinIcon;
}[] = [
  { id: 'journey', to: '/', label: 'Journey', Icon: PinIcon },
  { id: 'dex', to: '/dex', label: 'Dex', Icon: PokeballIcon },
  { id: 'team', to: '/team', label: 'Team', Icon: TeamIcon },
];

export function Dock() {
  const { pathname } = useLocation();
  const section = sectionOf(pathname);
  const { pocket } = useJournal();
  const { shownGame } = useSelection();
  const game = usePeekGame(shownGame);
  const icon = 'size-6 shrink-0 lg:size-5';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pr-[max(0.5rem,env(safe-area-inset-right,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pl-[max(0.5rem,env(safe-area-inset-left,0px))] short:pb-1.5">
      <nav
        aria-label="Main"
        className="on-bar pointer-events-auto mx-auto flex w-full max-w-4xl items-center gap-1 dock p-1.5 short:p-1"
      >
        {PLACES.map(({ id, to, label, Icon }) => (
          <Place key={id} to={to} current={section === id}>
            <Icon className={icon} />
            {label}
          </Place>
        ))}
        <Place
          to="/ask"
          current={section === 'ask'}
          wide
          aria-keyshortcuts="/"
          className={cn(
            'lg:justify-start lg:gap-3',
            section !== 'ask' && 'lg:bg-on-strong/15'
          )}
        >
          <SearchIcon className={icon} />
          <span className="lg:hidden">Ask</span>
          <span className="truncate max-lg:hidden">
            Find anything, or ask a question
          </span>
        </Place>
        <Place to="/pocket" current={section === 'pocket'}>
          {pocket.length > 0 && (
            <span className="flex max-lg:hidden" aria-hidden="true">
              {pocket.map((slug) => (
                <span
                  key={slug}
                  className="-ml-3 size-10 rounded-full bg-surface ring-2 ring-strong first:-ml-2"
                >
                  <PokemonSprite
                    id={game?.monBySlug.get(slug)?.form ?? 0}
                    className="size-10"
                  />
                </span>
              ))}
            </span>
          )}
          <span
            className={cn(
              'flex size-6 items-center justify-center rounded-full border-2 border-current t-bar',
              pocket.length > 0 && 'lg:hidden'
            )}
          >
            {pocket.length}
          </span>
          Pocket
        </Place>
      </nav>
    </div>
  );
}

/** "/" and Ctrl or ⌘ with K open Ask, wherever you are. */
export function useAskKeys() {
  const navigate = useNavigate();
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing =
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
        target.isContentEditable;
      const wanted =
        (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey
          ? event.key.toLowerCase() === 'k'
          : event.key === '/' && !typing;
      if (!wanted || dialogOpen()) return;
      event.preventDefault();
      if (window.location.pathname === '/ask') {
        document.querySelector<HTMLInputElement>('#ask')?.focus();
      } else void navigate('/ask');
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);
}

/** The page before this one, when it is a Pokémon's and can stay in view. */
export function usePageBefore() {
  const [params] = useSearchParams();
  const before = trailOf(params).at(-1);
  const name = before && /^\/pokemon\/([^/?]+)/.exec(before)?.[1];
  return name ? { to: before, name: decodeURIComponent(name) } : null;
}
