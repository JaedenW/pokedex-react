import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { AppearanceDialog } from './Components/Appearance';
import EntryPane from './Components/EntryPane';
import ErrorBoundary from './Components/ErrorBoundary';
import NavigationFeedback from './Components/NavigationFeedback';
import PageSkeleton from './Components/PageSkeleton';
import ProgressIndicator from './Components/ProgressIndicator';
import { Dock, Header, useAskKeys } from './Components/Shell';
import { buttonClass } from './Components/ui';
import { MOVED, newAddress } from './data/redirects';
import { useScrollRestoration } from './Hooks/useScrollRestoration';
import JourneyPage from './Pages/JourneyPage';
import { ANNOUNCER_ID } from './Utils/announce';
import { useSelection } from './Utils/selection';
import './index.css';

const loadDexPage = () => import('./Pages/DexPage');
const loadPokemonPage = () => import('./Pages/PokemonPage');
const DexPage = React.lazy(loadDexPage);
const PokemonPage = React.lazy(loadPokemonPage);
const CaughtPage = React.lazy(() => import('./Pages/CaughtPage'));
const PlacesPage = React.lazy(() => import('./Pages/PlacesPage'));
const LocationPage = React.lazy(() => import('./Pages/LocationPage'));
const AreaRedirect = React.lazy(() => import('./Pages/AreaRedirect'));
const RegionPage = React.lazy(() => import('./Pages/RegionPage'));
const MovePage = React.lazy(() => import('./Pages/MovePage'));
const TypePage = React.lazy(() => import('./Pages/TypePage'));
const AbilityPage = React.lazy(() => import('./Pages/AbilityPage'));
const ItemPage = React.lazy(() => import('./Pages/ItemPage'));
const BerryPage = React.lazy(() => import('./Pages/BerryPage'));
const TeamPage = React.lazy(() => import('./Pages/TeamPage'));
const BattlePage = React.lazy(() => import('./Pages/BattlePage'));
const PocketPage = React.lazy(() => import('./Pages/PocketPage'));
const AskPage = React.lazy(() => import('./Pages/AskPage'));
const GamesPage = React.lazy(() => import('./Pages/GamesPage'));
const GamePage = React.lazy(() => import('./Pages/GamePage'));
const GenerationPage = React.lazy(() => import('./Pages/GenerationPage'));
const GuideListPage = React.lazy(() => import('./Pages/GuideListPage'));
const GuideEntryPage = React.lazy(() => import('./Pages/GuideEntryPage'));
const NotFoundPage = React.lazy(() => import('./Pages/NotFoundPage'));

// pages that sit beside the Pokémon they were opened from
const BESIDE = /^\/(move|ability|item|berry|type|location|guide)\/./;

function App() {
  const { pathname, search } = useLocation();
  const { game, problem, dismissProblem } = useSelection();
  const scrollRef = React.useRef<HTMLElement>(null);

  useScrollRestoration(scrollRef);
  useAskKeys();

  // where most visits go next; fetched once the first page has settled
  React.useEffect(() => {
    const timer = setTimeout(() => {
      void loadDexPage().catch(() => {});
      void loadPokemonPage().catch(() => {});
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  // the page area is what scrolls, so keys only reach it while it has focus;
  // this also moves screen readers to the new page
  const focusedFor = React.useRef(pathname);
  React.useEffect(() => {
    if (focusedFor.current === pathname) return; // the first page needs no help
    focusedFor.current = pathname;
    if (pathname === '/ask') return; // it has a box to type in
    scrollRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const moved = newAddress(pathname + search);

  return (
    <>
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault(); // a hash would add a history entry
          scrollRef.current?.focus();
        }}
        className="fixed top-2 left-2 z-50 -translate-y-20 key key-accent px-5 py-2 t-body font-bold focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header />
      <NavigationFeedback />
      <main
        ref={scrollRef}
        id="main"
        tabIndex={-1}
        data-scroll-root
        className="fixed inset-x-0 top-(--header-h) bottom-0 scroll-pb-(--dock-h) overflow-y-scroll overscroll-contain pr-[env(safe-area-inset-right,0px)] pb-(--dock-h) pl-[env(safe-area-inset-left,0px)] outline-none"
      >
        <ErrorBoundary resetKey={`${pathname}${search}|${game}`}>
          <React.Suspense
            fallback={
              <>
                <ProgressIndicator />
                <PageSkeleton pathname={pathname} />
              </>
            }
          >
            {moved ? (
              <Navigate to={moved} replace />
            ) : (
              <EntryPane enabled={BESIDE.test(pathname)}>
                <Routes>
                  <Route path="/" element={<JourneyPage />} />
                  <Route path="/caught" element={<CaughtPage />} />
                  <Route path="/places" element={<PlacesPage />} />
                  <Route path="/location/:name" element={<LocationPage />} />
                  <Route path="/area/:name" element={<AreaRedirect />} />
                  <Route path="/region/:name" element={<RegionPage />} />
                  <Route path="/dex" element={<DexPage />} />
                  <Route path="/dex/:pokedex" element={<DexPage />} />
                  <Route path="/pokemon/:name" element={<PokemonPage />} />
                  <Route path="/move/:name" element={<MovePage />} />
                  <Route path="/type/:name" element={<TypePage />} />
                  <Route path="/ability/:name" element={<AbilityPage />} />
                  <Route path="/item/:name" element={<ItemPage />} />
                  <Route path="/berry/:name" element={<BerryPage />} />
                  <Route path="/team" element={<TeamPage />} />
                  <Route path="/battle" element={<BattlePage />} />
                  <Route path="/battle/:foe" element={<BattlePage />} />
                  <Route path="/pocket" element={<PocketPage />} />
                  <Route path="/ask" element={<AskPage />} />
                  <Route path="/games" element={<GamesPage />} />
                  <Route path="/game/:name" element={<GamePage />} />
                  <Route
                    path="/generation/:name"
                    element={<GenerationPage />}
                  />
                  <Route path="/guide/:resource" element={<GuideListPage />} />
                  <Route
                    path="/guide/:resource/:name"
                    element={<GuideEntryPage />}
                  />
                  {/* handled above, and listed so the router knows them */}
                  {MOVED.map((path) => (
                    <Route key={path} path={path} element={null} />
                  ))}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </EntryPane>
            )}
          </React.Suspense>
        </ErrorBoundary>
      </main>
      <Dock />
      {problem && (
        <div
          role="alert"
          className="fixed inset-x-0 bottom-(--dock-h) z-[70] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 frame py-2 pr-2 pl-5"
        >
          <p className="t-body">{problem}</p>
          <button
            type="button"
            onClick={dismissProblem}
            className={buttonClass('secondary', 'sm')}
          >
            OK
          </button>
        </div>
      )}
      <p id={ANNOUNCER_ID} role="status" className="sr-only" />
      <AppearanceDialog />
    </>
  );
}

export default App;
