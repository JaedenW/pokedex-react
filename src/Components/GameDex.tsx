import React from 'react';
import { Link } from 'react-router';
import { idFromUrl } from '../api/pokeapi';
import { useGame } from '../Hooks/useGame';
import { usePokemonOf } from '../Hooks/usePokemonOf';
import { defaultVersion } from '../Utils/games';
import { pokemonHref } from '../Utils/dex';
import {
  englishFlavorText,
  firstEnglish,
  formatDexNumber,
  getDisplayName,
} from '../Utils/text';
import { typeColours } from '../Utils/typeColours';
import { cn } from '../Utils/cn';
import { PartBoundary } from './ErrorBoundary';
import GameStage from './GameStage';
import type { GridEntry } from './PokemonCard';
import PokemonSprite from './PokemonSprite';
import TypeBadge, { TypeIcon } from './TypeBadge';
import { Loading, buttonClass } from './ui';

// Only a pointer that comes to rest picks: crossing the list on the way to the
// preview, or just moving down it, leaves the picked one alone
const SETTLE_MS = 120;

/** The top screen: the picked Pokémon, with its entry from the game. */
function Preview({ species: { name, url }, number }: GridEntry) {
  const { species, pokemon, types } = usePokemonOf(url);
  const { wantedVersions } = useGame();
  const entries = englishFlavorText(species.flavor_text_entries);
  const { version } = defaultVersion(
    entries.flatMap((entry) => entry.version?.name ?? []),
    wantedVersions
  );
  const text = entries.find((e) => e.version?.name === version)?.flavor_text;

  return (
    <div className="overflow-hidden frame p-2">
      <div className="title-strip flex items-baseline gap-3 px-4 py-2.5">
        <span className="t-small">{formatDexNumber(number)}</span>
        <h2 className="min-w-0 truncate t-h2">{getDisplayName(name)}</h2>
      </div>
      <GameStage
        key={name}
        still
        pokemon={pokemon}
        speciesId={species.id}
        colour={typeColours[types[0]]}
        className="mt-2 h-56"
      />
      <div className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {types.map((type) => (
            <TypeBadge key={type} name={type} linked={false} size="sm" />
          ))}
          <span className="t-small">{firstEnglish(species.genera)?.genus}</span>
        </div>
        {text && <p className="row p-3 t-small">{text}</p>}
        <Link
          to={pokemonHref(name)}
          className={buttonClass('primary', 'md', 'w-full')}
        >
          Open entry
        </Link>
      </div>
    </div>
  );
}

/** The Pokédex as the games show it: a list, and a screen with the one picked. */
export default function GameDex({
  entries,
  typesOf,
}: {
  entries: GridEntry[];
  /** Undefined until they have loaded */
  typesOf: (id: number) => string[] | undefined;
}) {
  const [picked, setPicked] = React.useState(entries[0].species.name);
  const shown = React.useDeferredValue(picked);
  const entry = entries.find((e) => e.species.name === shown) ?? entries[0];
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function settleOn(name: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPicked(name), SETTLE_MS);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
      {/* touch screens have no pointer to pick with, so phones go straight in */}
      <div className="hidden lg:sticky lg:top-4 lg:block">
        <PartBoundary resetKey={entry.species.name}>
          <React.Suspense fallback={<Loading className="h-96 frame p-4" />}>
            <Preview {...entry} />
          </React.Suspense>
        </PartBoundary>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map(({ species, number }) => (
          <li key={species.name}>
            <Link
              to={pokemonHref(species.name)}
              onPointerMove={() => settleOn(species.name)}
              onPointerLeave={() => clearTimeout(timer.current)}
              onFocus={() => settleOn(species.name)}
              className={cn(
                'flex h-16 items-center gap-3 row row-hover pr-4 pl-2 transition',
                species.name === entry.species.name &&
                  'lg:border-accent-text! lg:ring-3 lg:ring-accent'
              )}
            >
              <PokemonSprite
                id={idFromUrl(species.url)}
                className="size-14 shrink-0"
              />
              <span className="shrink-0 t-small text-muted">
                {formatDexNumber(number)}
              </span>
              <span className="min-w-0 truncate t-body font-bold">
                {getDisplayName(species.name)}
              </span>
              {/* beside the list, the preview has them */}
              <span className="ml-auto flex shrink-0 gap-1 lg:hidden">
                {typesOf(idFromUrl(species.url))?.map((type) => (
                  <TypeIcon key={type} name={type} className="size-6" />
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
