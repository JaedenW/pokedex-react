import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import Navbar from './Components/Navbar';
import BottomTabs from './Components/BottomTabs';
import ErrorBoundary from './Components/ErrorBoundary';
import ProgressIndicator from './Components/ProgressIndicator';
import SearchPalette from './Components/SearchPalette';
import { Loading } from './Components/ui';
import { useScrollRestoration } from './Hooks/useScrollRestoration';
import { GameSelectorModal } from './Components/GameSelector';
import { ANNOUNCER_ID } from './Utils/announce';
import { dexHref } from './Utils/dex';
import { useSelection } from './Utils/selection';
import './index.css';

const DexPage = React.lazy(() => import('./Pages/DexPage'));
const PokemonPage = React.lazy(() => import('./Pages/PokemonPage'));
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
  const { dex } = useSelection();
  const scrollRef = React.useRef<HTMLElement>(null);

  useScrollRestoration(scrollRef);

  // the page area is what scrolls, so keys only reach it while it has focus;
  // this also moves screen readers to the new page
  React.useEffect(() => {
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
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-full ds-gloss-yellow px-5 py-2 t-body font-bold text-pk-navy ds-key focus:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <main
        ref={scrollRef}
        id="main"
        tabIndex={-1}
        data-scroll-root
        className="fixed inset-x-0 top-(--header-h) bottom-(--tabbar-h) overflow-y-scroll overscroll-contain outline-none lg:bottom-0"
      >
        <ErrorBoundary resetKey={pathname + search}>
          <React.Suspense
            fallback={
              <>
                <ProgressIndicator />
                <Loading className="h-[60vh]" />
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
      <p id={ANNOUNCER_ID} role="status" className="sr-only" />
      <SearchPalette />
      <GameSelectorModal />
    </>
  );
}

export default App;
