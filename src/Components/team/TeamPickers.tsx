import React from 'react';
import {
  idFromUrl,
  pokemonIndexPath,
  speciesIndexPath,
  useApi,
  useMove,
} from '../../api/pokeapi';
import { officialArtworkUrl, pokemonSpriteUrl } from '../../api/sprites';
import { matches, searchNames } from '../../Utils/search';
import { getDisplayName } from '../../Utils/text';
import { cn } from '../../Utils/cn';
import { FIRST_FORM_ID, isFormOffered } from '../../Utils/forms';
import { damageClassIn, moveValuesIn } from '../../Utils/history';
import ErrorBoundary, { PartBoundary } from '../ErrorBoundary';
import FallbackImage from '../FallbackImage';
import { DamageClassPill } from '../MoveRow';
import TypeBadge from '../TypeBadge';
import { CloseIcon } from '../Icons';
import { Chip, EmptyState, Loading, Modal, SearchInput, ShowMore } from '../ui';
import type { NamedAPIResourceList } from '../../types/pokeapi';

/* ---------- choosing a Pokémon ---------- */

function PokemonResults({
  roster,
  inGame,
  gameForms,
  taken,
  isTaken,
  numberOf,
  onPick,
}: {
  roster: Set<string> | null;
  /** Every species the game has, in its Pokédex or not */
  inGame: Set<string>;
  /** The ids of the forms it has */
  gameForms: Set<number>;
  taken: string[];
  isTaken: (id: number) => boolean;
  numberOf: (id: number) => number;
  onPick: (name: string) => void;
}) {
  const forms = useApi<NamedAPIResourceList>(pokemonIndexPath);
  const index = useApi<NamedAPIResourceList>(speciesIndexPath);
  const [query, setQuery] = React.useState('');
  // regional Pokédexes leave out Pokémon a game has, so offer the rest too
  const [regional, setRegional] = React.useState(true);
  const limitToRoster = roster && regional;
  // as the Dex counts them in this game
  const numbered = (id: number) => {
    const number = numberOf(id);
    return number ? `No. ${number}` : `National ${id}`;
  };

  const available = React.useMemo(() => {
    const species = index.results.filter((s) =>
      (limitToRoster ? roster : inGame).has(s.name)
    );
    // each followed by the forms of it that play differently
    const offered = forms.results.filter((p) => {
      const id = idFromUrl(p.url);
      return id >= FIRST_FORM_ID && isFormOffered(p.name, id, gameForms);
    });
    return species.flatMap((s) => [
      s,
      ...offered.filter((p) => p.name.startsWith(`${s.name}-`)),
    ]);
  }, [index, forms, roster, limitToRoster, inGame, gameForms]);
  const results = query.trim()
    ? searchNames(query, available, 24)
    : available.slice(0, 24);

  return (
    <>
      <SearchInput
        first
        label="Find a Pokémon"
        placeholder={`Search ${available.length} Pokémon…`}
        value={query}
        onChange={setQuery}
        className="mb-3"
      />
      {roster && (
        <div className="mb-4">
          <Chip active={regional} onClick={() => setRegional((on) => !on)}>
            Regional Pokédex only
          </Chip>
        </div>
      )}
      {results.length ? (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {results.map((species) => {
            const inTeam =
              taken.includes(species.name) || isTaken(idFromUrl(species.url));
            return (
              <li key={species.name}>
                <button
                  type="button"
                  disabled={inTeam}
                  onClick={() => onPick(species.name)}
                  className="flex w-full items-center gap-3 row px-2 py-1 text-left transition hover:border-link disabled:opacity-40"
                >
                  <FallbackImage
                    sources={[pokemonSpriteUrl, officialArtworkUrl].map((url) =>
                      url(idFromUrl(species.url))
                    )}
                    className="size-12 shrink-0 object-contain pixels"
                  />
                  <span className="min-w-0 flex-1 t-body leading-tight font-bold">
                    {getDisplayName(species.name)}
                  </span>
                  <span className="t-small text-muted">
                    {inTeam
                      ? 'In team'
                      : idFromUrl(species.url) < FIRST_FORM_ID
                        ? numbered(idFromUrl(species.url))
                        : 'Form'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Nothing found" />
      )}
    </>
  );
}

export function PokemonPicker({
  open,
  onClose,
  roster,
  inGame,
  gameForms,
  taken,
  isTaken,
  numberOf,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  roster: Set<string> | null;
  inGame: Set<string>;
  /** The ids of the forms it has */
  gameForms: Set<number>;
  taken: string[];
  /** Whether the team has one with this number, whatever it is called */
  isTaken: (id: number) => boolean;
  /** Its number in the game's Pokédex, or 0 */
  numberOf: (id: number) => number;
  onPick: (name: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Add a Pokémon" search>
      <PartBoundary>
        <React.Suspense fallback={<Loading />}>
          <PokemonResults
            roster={roster}
            inGame={inGame}
            gameForms={gameForms}
            taken={taken}
            isTaken={isTaken}
            numberOf={numberOf}
            onPick={onPick}
          />
        </React.Suspense>
      </PartBoundary>
    </Modal>
  );
}

/* ---------- choosing moves ---------- */

function MovePickRow({
  name,
  game,
  generation,
  selected,
  onPick,
}: {
  name: string;
  game: string;
  generation: number;
  selected: boolean;
  onPick: () => void;
}) {
  const move = useMove(name);
  const values = moveValuesIn(move, game);
  return (
    <li>
      <button
        type="button"
        disabled={selected}
        onClick={onPick}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 row px-3 py-2 text-left transition hover:border-link disabled:opacity-40"
      >
        <span className="min-w-0 flex-1 basis-full t-body leading-tight font-bold sm:basis-0">
          {getDisplayName(name)}
        </span>
        <TypeBadge name={values.type.name} size="sm" linked={false} />
        <DamageClassPill
          name={damageClassIn(move, values.type.name, generation)}
        />
        <span className="ml-auto text-right t-small whitespace-nowrap text-muted sm:w-28">
          {values.power ? `${values.power} pow` : '—'}
          {values.accuracy ? ` · ${values.accuracy}` : ''}
        </span>
      </button>
    </li>
  );
}

const MOVE_BATCH = 30;

export function MovePicker({
  open,
  onClose,
  name,
  ...options
}: MoveOptionsProps & {
  open: boolean;
  onClose: () => void;
  name: string;
}) {
  return (
    <Modal open={open} onClose={onClose} label={`Moves for ${name}`} search>
      {/* inside, so that a search doesn't outlive the dialog */}
      <MoveOptions {...options} />
    </Modal>
  );
}

interface MoveOptionsProps {
  /** Every move it can know in this game */
  learnable: Set<string>;
  game: string;
  generation: number;
  selected: string[];
  onPick: (move: string) => void;
}

function MoveOptions({
  learnable,
  game,
  generation,
  selected,
  onPick,
}: MoveOptionsProps) {
  const [query, setQuery] = React.useState('');
  const [count, setCount] = React.useState(MOVE_BATCH);
  const names = React.useMemo(() => [...learnable].sort(), [learnable]);
  const shown = names.filter((name) => matches(query, name));

  if (!names.length) {
    return (
      <EmptyState title="No moves recorded">
        PokeAPI has no moves for this Pokémon in this game.
      </EmptyState>
    );
  }
  return (
    <>
      <SearchInput
        first
        label="Filter moves"
        placeholder={`Search ${names.length} moves…`}
        value={query}
        onChange={(value) => {
          setQuery(value);
          setCount(MOVE_BATCH);
        }}
        className="mb-4"
      />
      {!shown.length && <EmptyState title="No moves match" />}
      <ul className="space-y-1.5">
        {shown.slice(0, count).map((name) => (
          <ErrorBoundary
            key={name}
            resetKey=""
            fallback={(_, retry) => (
              <li className="flex items-center justify-between row px-3 py-2 t-body">
                {getDisplayName(name)}
                <button
                  type="button"
                  onClick={retry}
                  className="t-small font-bold text-danger underline"
                >
                  Try again
                </button>
              </li>
            )}
          >
            <React.Suspense
              fallback={
                <li className="h-14 animate-pulse rounded-row bg-line/50" />
              }
            >
              <MovePickRow
                game={game}
                generation={generation}
                name={name}
                selected={selected.includes(name)}
                onPick={() => onPick(name)}
              />
            </React.Suspense>
          </ErrorBoundary>
        ))}
      </ul>
      <ShowMore
        shown={count}
        total={shown.length}
        onMore={() => setCount((c) => c + MOVE_BATCH)}
      />
    </>
  );
}

/** A chosen move, coloured by type, with a button to remove it. */
export function MoveChip({
  name,
  game,
  learnable,
  onRemove,
}: {
  name: string;
  game: string;
  /** false when the Pokémon can't learn it in this game (the game changed) */
  learnable: boolean;
  onRemove: () => void;
}) {
  const move = useMove(name);
  const values = moveValuesIn(move, game);
  return (
    <div
      className={cn(
        'flex items-center gap-2 row py-1.5 pr-1.5 pl-3',
        learnable ? '' : 'border-danger!'
      )}
    >
      <TypeBadge name={values.type.name} size="sm" linked={false} />
      <span className="min-w-0 flex-1 t-small font-bold">
        <span className={cn('block truncate', !learnable && 'line-through')}>
          {getDisplayName(name)}
        </span>
        {!learnable && (
          <span className="block t-label leading-tight text-danger">
            Not in this game
          </span>
        )}
      </span>
      <span className="t-label text-muted">
        {values.power
          ? values.power
          : move.damage_class.name === 'status'
            ? ''
            : '—'}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${getDisplayName(name)}`}
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-danger hover:text-on-danger'
        )}
      >
        <CloseIcon className="size-4" />
      </button>
    </div>
  );
}
