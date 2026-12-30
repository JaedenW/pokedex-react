import React from 'react';
import { Link } from 'react-router';
import { officialArtworkUrl, pokemonSpriteUrl } from '../../api/sprites';
import { generationNumber } from '../../Utils/games';
import { focusIsLost } from '../../Hooks/useDialog';
import { PartBoundary } from '../ErrorBoundary';
import FallbackImage from '../FallbackImage';
import { pokemonHref } from '../../Utils/dex';
import { isInGame } from '../../Utils/history';
import { memberTypesInGeneration, MAX_MOVES } from '../../Utils/teamPlan';
import type { TeamMember } from '../../Utils/teamPlan';
import { getDisplayName } from '../../Utils/text';
import { BackIcon, ChevronRightIcon, CloseIcon, PlusIcon } from '../Icons';
import TypeBadge from '../TypeBadge';
import { MoveChip, MovePicker } from './TeamPickers';
import { useMember } from './useMember';

interface MemberCardProps {
  member: TeamMember;
  index: number;
  count: number;
  game: string;
  generation: number;
  /** Pokémon obtainable in the game, or null when the game has no Pokédex */
  roster: Set<string> | null;
  /** Changes its moves, given the ones it has at that moment */
  onMoves: (change: (moves: string[]) => string[]) => void;
  onRemove: () => void;
  onShift: (direction: -1 | 1) => void;
}

export default function MemberCard({
  member,
  index,
  count,
  game,
  generation,
  roster,
  onMoves,
  onRemove,
  onShift,
}: MemberCardProps) {
  const { species, pokemon, learnable } = useMember(member.name, game);
  const [picking, setPicking] = React.useState(false);
  const types = memberTypesInGeneration(pokemon, generation);
  const introduced = generationNumber(species.generation.name);
  const available = isInGame(pokemon, introduced, { game, generation, roster });
  const name = getDisplayName(member.name);

  // adding the last move, or removing one, takes the button used with it
  const nameRef = React.useRef<HTMLAnchorElement>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);
  const edited = React.useRef(false);
  React.useEffect(() => {
    if (!edited.current) return;
    edited.current = false;
    if (focusIsLost()) (addRef.current ?? nameRef.current)?.focus();
  }, [member.moves]);
  const control =
    'flex size-9 items-center justify-center rounded-full border border-pk-line bg-white transition hover:border-pk-navy aria-disabled:opacity-30 aria-disabled:hover:border-pk-line';

  return (
    <li className="min-w-0 ds-frame p-4">
      <div className="flex items-start gap-3">
        <FallbackImage
          sources={[
            officialArtworkUrl(pokemon.id),
            pokemonSpriteUrl(pokemon.id),
          ]}
          className="size-24 shrink object-contain max-[23rem]:size-16"
        />
        <div className="min-w-0 flex-1">
          <Link
            ref={nameRef}
            to={pokemonHref(member.name)}
            className="block t-h3 leading-tight break-words underline-offset-2 hover:underline"
          >
            {name}
          </Link>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {types.map((type) => (
              <TypeBadge key={type} name={type} size="sm" linked={false} />
            ))}
          </div>
          {!available && (
            <p className="mt-1.5 t-small font-bold text-pk-red">
              Not in this game
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-1.5">
        {member.moves.map((move) => (
          <PartBoundary key={move} className="py-2">
            <React.Suspense
              fallback={
                <div className="h-12 animate-pulse rounded-xl bg-pk-line/50" />
              }
            >
              <MoveChip
                name={move}
                game={game}
                learnable={learnable.has(move)}
                onRemove={() => {
                  edited.current = true;
                  onMoves((moves) => moves.filter((m) => m !== move));
                }}
              />
            </React.Suspense>
          </PartBoundary>
        ))}
        {member.moves.length < MAX_MOVES && (
          <button
            ref={addRef}
            type="button"
            onClick={() => setPicking(true)}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-pk-line t-small font-bold text-pk-muted transition hover:border-pk-navy hover:text-pk-navy"
          >
            <PlusIcon className="size-4" />
            Add move ({member.moves.length}/{MAX_MOVES})
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-pk-line pt-3">
        <div className="flex gap-1.5">
          <button
            type="button"
            id={`earlier-${member.name}`}
            // disabling it would drop the focus of whoever is pressing it
            aria-disabled={index === 0}
            onClick={() => onShift(-1)}
            aria-label={`Move ${name} earlier`}
            className={control}
          >
            <BackIcon className="size-4" />
          </button>
          <button
            type="button"
            id={`later-${member.name}`}
            aria-disabled={index === count - 1}
            onClick={() => onShift(1)}
            aria-label={`Move ${name} later`}
            className={control}
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
        <button
          type="button"
          id={`remove-${member.name}`}
          onClick={onRemove}
          aria-label={`Remove ${name} from the team`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 t-small font-bold text-pk-muted transition hover:bg-pk-red hover:text-white"
        >
          <CloseIcon className="size-4" />
          Remove
        </button>
      </div>

      <MovePicker
        open={picking}
        onClose={() => setPicking(false)}
        name={name}
        learnable={learnable}
        game={game}
        generation={generation}
        selected={member.moves}
        onPick={(move) => {
          edited.current = true;
          onMoves((moves) =>
            moves.includes(move) || moves.length >= MAX_MOVES
              ? moves
              : [...moves, move]
          );
          setPicking(false);
        }}
      />
    </li>
  );
}
