import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGamesByGeneration } from '../Hooks/useGame';
import { apiQuery, useApi, useRegionData } from '../api/pokeapi';
import { DEFAULT_DEX, dexLabel } from '../Utils/dex';
import { useSelection } from '../Utils/selection';
import {
  formatGeneration,
  getDisplayName,
  getPokedexLabel,
  versionGroupLabel,
} from '../Utils/text';
import { GAME_DESIGNS, designName } from '../theme/games';
import { useTheme } from '../theme/ThemeProvider';
import { cn } from '../Utils/cn';
import { ChevronDownIcon, PokeballIcon } from './Icons';
import { PartBoundary } from './ErrorBoundary';
import { Loading, Modal, buttonClass } from './ui';
import type { NamedAPIResourceList, VersionGroup } from '../types/pokeapi';

function Choice({
  current,
  onClick,
  children,
}: {
  current: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={current}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 key px-4 py-1 text-left t-small font-bold transition',
        current ? 'key-primary' : 'key-plain hover:brightness-105'
      )}
    >
      {children}
    </button>
  );
}

/** A glimpse of the design a game brings with it. */
function DesignSwatch({ game }: { game: string }) {
  const { backdrop, bar, accent } = GAME_DESIGNS[designName(game)].tokens;
  return (
    <span
      aria-hidden="true"
      className="size-4 shrink-0 rounded-full ring-1 ring-ink/40"
      style={{
        background: `conic-gradient(${backdrop} 0 33%, ${accent} 33% 66%, ${bar} 66%)`,
      }}
    />
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2.5 flex items-center gap-2.5 t-h3">
      <span aria-hidden="true" className="size-2.5 rotate-45 bg-accent" />
      {children}
    </h3>
  );
}

function RegionCard({ name }: { name: string }) {
  const { dex, chooseDex, closeSelector } = useSelection();
  const region = useRegionData(name);
  if (!region.pokedexes.length) return null; // e.g. Orre has no Pokédex yet

  return (
    <section className="frame p-4">
      <h4 className="mb-3 t-body font-bold">{getDisplayName(name)}</h4>
      <div className="flex flex-wrap gap-2">
        {region.pokedexes.map((entry) => (
          <Choice
            key={entry.name}
            current={entry.name === dex}
            onClick={() => {
              chooseDex(entry.name);
              closeSelector();
            }}
          >
            {getPokedexLabel(entry.name, name)
              .toLowerCase()
              .replace(/^./, (c) => c.toUpperCase())}
          </Choice>
        ))}
      </div>
    </section>
  );
}

function RegionList() {
  const regions = useApi<NamedAPIResourceList>('region?limit=100');
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {regions.results.map((region) => (
        <RegionCard key={region.name} name={region.name} />
      ))}
    </div>
  );
}

function SelectorContent() {
  const {
    shownGame: game,
    dex,
    chooseGame,
    chooseDex,
    closeSelector,
  } = useSelection();
  const { look } = useTheme();
  const [browsing, setBrowsing] = React.useState(false);
  const { games, generations: byGeneration } = useGamesByGeneration();

  const current = games.find((g) => g.name === game);
  const gameDexes = current?.pokedexes ?? [];

  // out of the way at once, so the page can be seen to follow
  function choose(name: string | null, firstDex?: string) {
    void chooseGame(name, firstDex);
    closeSelector();
  }

  return (
    <div className="space-y-6">
      <p className="t-body text-muted">
        Moves, locations, Pokédex entries, types and the team planner follow the
        game you pick
        {look === 'game' && ', and so does the look of the site'}. It is
        remembered for your next visit.
      </p>

      <section>
        <Heading>Game</Heading>
        <div className="mb-4">
          <Choice current={game === null} onClick={() => choose(null)}>
            All games
          </Choice>
        </div>
        <div className="space-y-4">
          {byGeneration.map(([number, items]) => (
            <div key={number}>
              <p className="mb-1.5 t-label text-muted">
                {formatGeneration(items[0].generation.name)}
              </p>
              <div className="flex flex-wrap gap-2">
                {items.map((item) => (
                  <Choice
                    key={item.name}
                    current={item.name === game}
                    onClick={() => choose(item.name, item.pokedexes[0]?.name)}
                  >
                    {look === 'game' && <DesignSwatch game={item.name} />}
                    {versionGroupLabel(item.name)}
                  </Choice>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <Heading>Pokédex</Heading>
        <div className="flex flex-wrap gap-2">
          <Choice
            current={dex === DEFAULT_DEX}
            onClick={() => {
              chooseDex(DEFAULT_DEX);
              closeSelector();
            }}
          >
            National
          </Choice>
          {gameDexes.map((entry) => (
            <Choice
              key={entry.name}
              current={entry.name === dex}
              onClick={() => {
                chooseDex(entry.name);
                closeSelector();
              }}
            >
              {dexLabel(entry.name)}
            </Choice>
          ))}
        </div>
        {game && !gameDexes.length && (
          <p className="mt-2 t-small text-muted">
            {versionGroupLabel(game)} has no Pokédex of its own, so the National
            one is used.
          </p>
        )}
        <details
          className="mt-4"
          onToggle={(event) => setBrowsing(event.currentTarget.open)}
        >
          <summary className="cursor-pointer t-body font-bold text-link">
            Browse every regional Pokédex
          </summary>
          {browsing && (
            <PartBoundary className="mt-3">
              <React.Suspense fallback={<Loading />}>
                <RegionList />
              </React.Suspense>
            </PartBoundary>
          )}
        </details>
      </section>

      <button
        type="button"
        onClick={closeSelector}
        className={buttonClass('accent', 'md', 'w-full')}
      >
        Done
      </button>
    </div>
  );
}

/** The dialog behind the header button; mounted once in the app shell. */
export function GameSelectorModal() {
  const { selectorOpen, closeSelector } = useSelection();
  return (
    <Modal open={selectorOpen} onClose={closeSelector} label="Game & Pokédex">
      <PartBoundary>
        <React.Suspense fallback={<Loading />}>
          <SelectorContent />
        </React.Suspense>
      </PartBoundary>
    </Modal>
  );
}

/** Shows the current game and Pokédex; opens the dialog. */
export function GameSelectorButton({ className }: { className?: string }) {
  const { shownGame: game, dex, openSelector } = useSelection();
  const queryClient = useQueryClient();

  // the dialog lists every game, so start loading them as the button is reached
  function warm() {
    void queryClient
      .fetchQuery(apiQuery<NamedAPIResourceList>('version-group?limit=50'))
      .then((list) =>
        list.results.forEach((g) =>
          queryClient.prefetchQuery(
            apiQuery<VersionGroup>(`version-group/${g.name}`)
          )
        )
      )
      .catch(() => undefined);
  }

  return (
    <button
      type="button"
      onClick={openSelector}
      onPointerEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
      aria-haspopup="dialog"
      aria-label={`${game ? versionGroupLabel(game) : 'All games'} ${dexLabel(dex)}: change game or Pokédex`}
      className={cn(
        'flex h-11 min-w-0 items-center gap-[min(0.5rem,2vw)] key key-accent px-[min(0.875rem,3.5vw)] text-left transition hover:brightness-105',
        className
      )}
    >
      <PokeballIcon className="size-[min(1.25rem,5vw)] shrink-0" />
      <span className="min-w-0 flex-1 leading-none">
        <span className="block truncate t-bar font-bold">
          {game ? versionGroupLabel(game) : 'All games'}
        </span>{' '}
        <span className="block truncate t-bar">{dexLabel(dex)}</span>
      </span>
      <ChevronDownIcon className="size-[min(1rem,4vw)] shrink-0" />
    </button>
  );
}
