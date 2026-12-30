import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import Navbar from './Components/Navbar';
import BottomTabs from './Components/BottomTabs';
import ErrorBoundary from './Components/ErrorBoundary';
import NavigationFeedback from './Components/NavigationFeedback';
import PageSkeleton from './Components/PageSkeleton';
import ProgressIndicator from './Components/ProgressIndicator';
import { AppearanceDialog } from './Components/Appearance';
import SearchPalette from './Components/SearchPalette';
import { buttonClass } from './Components/ui';
import { useScrollRestoration } from './Hooks/useScrollRestoration';
import { GameSelectorModal } from './Components/GameSelector';
import { ANNOUNCER_ID } from './Utils/announce';
import { dexHref } from './Utils/dex';
import { useSelection } from './Utils/selection';
import './index.css';

const DexPage = React.lazy(() => import('./Pages/DexPage'));
const loadPokemonPage = () => import('./Pages/PokemonPage');
const PokemonPage = React.lazy(loadPokemonPage);
const TypePage = React.lazy(() => import('./Pages/TypePage'));
const TypesPage = React.lazy(() => import('./Pages/TypesPage'));
const MovesPage = React.lazy(() => import('./Pages/MovesPage'));
const MovePage = React.lazy(() => import('./Pages/MovePage'));
const AbilitiesPage = React.lazy(() => import('./Pages/AbilitiesPage'));
const AbilityPage = React.lazy(() => import('./Pages/AbilityPage'));
const ItemsPage = React.lazy(() => import('./Pages/ItemsPage'));
const ItemPage = React.lazy(() => import('./Pages/ItemPage'));
const TeamPage = React.lazy(() => import('./Pages/TeamPage'));
const GamesPage = React.lazy(() => import('./Pages/GamesPage'));
const GamePage = React.lazy(() => import('./Pages/GamePage'));
const RegionsPage = React.lazy(() => import('./Pages/RegionsPage'));
const RegionPage = React.lazy(() => import('./Pages/RegionPage'));
const LocationPage = React.lazy(() => import('./Pages/LocationPage'));
const AreaPage = React.lazy(() => import('./Pages/AreaPage'));
const GenerationsPage = React.lazy(() => import('./Pages/GenerationsPage'));
const GenerationPage = React.lazy(() => import('./Pages/GenerationPage'));
const MachinesPage = React.lazy(() => import('./Pages/MachinesPage'));
const BerriesPage = React.lazy(() => import('./Pages/BerriesPage'));
const BerryPage = React.lazy(() => import('./Pages/BerryPage'));
const GuidePage = React.lazy(() => import('./Pages/GuidePage'));
const GuideListPage = React.lazy(() => import('./Pages/GuideListPage'));
const GuideEntryPage = React.lazy(() => import('./Pages/GuideEntryPage'));
const NotFoundPage = React.lazy(() => import('./Pages/NotFoundPage'));

function App() {
  const { pathname, search } = useLocation();
  const { game, dex, problem, dismissProblem } = useSelection();
  const scrollRef = React.useRef<HTMLElement>(null);

  useScrollRestoration(scrollRef);

  // where most visits go next; fetched once the first page has settled
  React.useEffect(() => {
    const timer = setTimeout(
      () => void loadPokemonPage().catch(() => {}),
      3000
    );
    return () => clearTimeout(timer);
  }, []);

  // the page area is what scrolls, so keys only reach it while it has focus;
  // this also moves screen readers to the new page
  const focusedFor = React.useRef(pathname);
  React.useEffect(() => {
    if (focusedFor.current === pathname) return; // the first page needs no help
    focusedFor.current = pathname;
    scrollRef.current?.focus({ preventScroll: true });
  }, [pathname]);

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
      <Navbar />
      <NavigationFeedback />
      <main
        ref={scrollRef}
        id="main"
        tabIndex={-1}
        data-scroll-root
        className="fixed inset-x-0 top-(--header-h) bottom-(--tabbar-h) overflow-y-scroll overscroll-contain pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] outline-none lg:bottom-0"
      >
        <ErrorBoundary resetKey={`${pathname}${search}|${game}|${dex}`}>
          <React.Suspense
            fallback={
              <>
                <ProgressIndicator />
                <PageSkeleton pathname={pathname} />
              </>
            }
          >
            <Routes>
              <Route
                path="/"
                element={<Navigate to={dexHref(dex)} replace />}
              />
              <Route path="/dex/:pokedex" element={<DexPage />} />
              <Route path="/pokemon/:name" element={<PokemonPage />} />
              <Route path="/types" element={<TypesPage />} />
              <Route path="/type/:name" element={<TypePage />} />
              <Route path="/moves" element={<MovesPage />} />
              <Route path="/move/:name" element={<MovePage />} />
              <Route path="/abilities" element={<AbilitiesPage />} />
              <Route path="/ability/:name" element={<AbilityPage />} />
              <Route path="/items" element={<ItemsPage />} />
              <Route path="/item/:name" element={<ItemPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/machines" element={<MachinesPage />} />
              <Route path="/berries" element={<BerriesPage />} />
              <Route path="/berry/:name" element={<BerryPage />} />
              <Route path="/games" element={<GamesPage />} />
              <Route path="/game/:name" element={<GamePage />} />
              <Route path="/regions" element={<RegionsPage />} />
              <Route path="/region/:name" element={<RegionPage />} />
              <Route path="/location/:name" element={<LocationPage />} />
              <Route path="/area/:name" element={<AreaPage />} />
              <Route path="/generations" element={<GenerationsPage />} />
              <Route path="/generation/:name" element={<GenerationPage />} />
              <Route path="/guide" element={<GuidePage />} />
              <Route path="/guide/:resource" element={<GuideListPage />} />
              <Route
                path="/guide/:resource/:name"
                element={<GuideEntryPage />}
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </React.Suspense>
        </ErrorBoundary>
      </main>
      <BottomTabs />
      {problem && (
        <div
          role="alert"
          className="fixed inset-x-0 bottom-[calc(var(--tabbar-h)+0.75rem)] z-[70] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 frame py-2 pr-2 pl-5 lg:bottom-4"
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
      <SearchPalette />
      <GameSelectorModal />
      <AppearanceDialog />
    </>
  );
}

export default App;
