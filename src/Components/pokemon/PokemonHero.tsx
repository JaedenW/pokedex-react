import { currentTeam, saveTeam, useTeams } from '../../data/teams';
import React from 'react';
import type { GameIndex, Mon } from '../../data/decode';
import { STATS } from '../../data/filters';
import { cn } from '../../Utils/cn';
import { englishName, firstEnglish, formLabel } from '../../Utils/text';
import {
  MAX_TEAM,
  memberTypesInGeneration,
  parseTeam,
  serializeTeam,
} from '../../Utils/teamPlan';
import { useFocusAfter } from '../../Hooks/useFocusAfter';
import { announce } from '../../Utils/announce';
import { useSelection } from '../../Utils/selection';
import { officialArtworkUrl, pokemonSpriteUrl } from '../../api/sprites';
import FallbackImage from '../FallbackImage';
import {
  CheckIcon,
  CompareIcon,
  PlusIcon,
  PokeballOutline,
  SoundIcon,
  SparkleIcon,
  SwordsIcon,
} from '../Icons';
import { typeStyle } from '../kit';
import Link from '../Link';
import { useDrawn } from '../../console/Screen';
import TypeBadge from '../TypeBadge';
import { buttonClass } from '../ui';
import type { Pokemon, PokemonSpecies } from '../../types/pokeapi';

const canPlayOgg =
  typeof document !== 'undefined' &&
  document.createElement('audio').canPlayType('audio/ogg') !== '';

function CryButton({ url }: { url: string | undefined }) {
  const [playing, setPlaying] = React.useState(false);
  const audio = React.useRef<HTMLAudioElement | null>(null);

  // leaving, or changing form, ends the cry
  React.useEffect(
    () => () => {
      audio.current?.pause();
      setPlaying(false);
    },
    [url]
  );

  function play() {
    audio.current?.pause();
    const next = new Audio(url);
    next.volume = 0.5;
    // one cut short by another has nothing more to say
    const done = () => audio.current === next && setPlaying(false);
    next.onended = done;
    next.onerror = done;
    audio.current = next;
    setPlaying(true);
    next.play().catch(done);
  }

  return (
    <button
      type="button"
      onClick={() => url && play()}
      aria-disabled={!url}
      className={buttonClass(
        playing ? 'accent' : 'secondary',
        'md',
        'aria-disabled:cursor-default aria-disabled:opacity-50'
      )}
    >
      <SoundIcon className="size-5" />
      Cry
    </button>
  );
}

const PRAISE: Record<string, (share: number) => string> = {
  hp: (n) => `has more health than ${n}%`,
  attack: (n) => `hits harder than ${n}%`,
  defense: (n) => `takes physical moves better than ${n}%`,
  'sp-attack': (n) => `has stronger special moves than ${n}%`,
  'sp-defense': (n) => `shrugs off special moves better than ${n}%`,
  speed: (n) => `is faster than ${n}%`,
};

/** What it is best at, against everything else in the game. */
export function bestAt(game: GameIndex, mon: Mon) {
  const others = game.mons;
  const ranked = STATS.map(({ id }, k) => ({
    id,
    share: Math.floor(
      (100 * others.filter((m) => m.stats[k] < mon.stats[k]).length) /
        others.length
    ),
  })).sort((a, b) => b.share - a.share);
  const [first, second] = ranked;
  if (first.share < 50) return null;
  const words = PRAISE[first.id](first.share);
  return `${words[0].toUpperCase()}${words.slice(1)} of the Pokémon here${
    second.share >= 50 ? `, and ${PRAISE[second.id](second.share)}` : ''
  }.`;
}

/** Puts it on the team for the selected game, or opens the team. */
function OnTeam({ name, label }: { name: string; label: string }) {
  const { game } = useSelection();
  const members = parseTeam(useTeams()[game ?? ''] ?? null);
  const on = members.some((member) => member.name === name);
  const focusAfter = useFocusAfter(on);
  if (!game) return null;
  const look = buttonClass('secondary', 'md', 'max-sm:px-3!');
  if (on || members.length >= MAX_TEAM) {
    return (
      <Link to="/team" id="on-team" className={look}>
        {on ? (
          <>
            <CheckIcon className="size-5" />
            On your team
          </>
        ) : (
          'Your team is full'
        )}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        focusAfter('on-team');
        const now = parseTeam(currentTeam(game));
        saveTeam(game, serializeTeam([...now, { name, moves: [] }]));
        announce(`${label} is on your team`);
      }}
      className={look}
    >
      <PlusIcon className="size-5" />
      Add to team
    </button>
  );
}

/**
 * The top of a Pokémon's page. All but its extras come from the game's index,
 * so it is there at once; the rest fills in.
 */
export default function PokemonHero({
  game,
  mon,
  species,
  pokemon,
  here,
}: {
  game: GameIndex;
  mon: Mon;
  species: PokemonSpecies | undefined;
  pokemon: Pokemon | undefined;
  /** The selected game has it, in the form shown */
  here: boolean;
}) {
  const [shiny, setShiny] = React.useState(false);
  const shownForm = pokemon && pokemon.id !== mon.form ? pokemon : undefined;
  const types = shownForm
    ? memberTypesInGeneration(shownForm, game.generation)
    : mon.types;
  const name = species ? englishName(species.names, species.name) : mon.name;
  const form =
    pokemon && species ? formLabel(pokemon.name, species.name) : 'Default';
  const address = shownForm?.name ?? mon.slug;
  const picture = shownForm?.id ?? mon.form;
  // the console above shows it already, but not every form of it
  const pictured = !useDrawn() || shiny || Boolean(shownForm);
  // against the others in a game, so only in one that has it
  const praise = shownForm || !here ? null : bestAt(game, mon);

  return (
    <article
      className="on-colour relative overflow-hidden rounded-frame bg-(--type-deep) text-white"
      style={typeStyle(types[0])}
    >
      <PokeballOutline
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-32 size-[34rem] opacity-15"
      />
      <div
        className={cn(
          'relative grid grid-cols-[minmax(0,1fr)] gap-x-2 gap-y-6 p-6 sm:p-10',
          pictured &&
            'md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:grid-rows-[1fr_auto]'
        )}
      >
        <div className="md:self-end">
          <p className="t-small">
            {[
              mon.number > 0 && game.name && `No. ${mon.number} here`,
              `National ${String(mon.id).padStart(3, '0')}`,
              firstEnglish(species?.genera)?.genus,
              form !== 'Default' && form,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
          <h1 className="mt-1 t-display break-words">{name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {types.map((type) => (
              <TypeBadge key={type} name={type} size="lg" />
            ))}
            {(mon.legendary || mon.mythical || mon.baby) && (
              <span className="inline-flex h-11 items-center rounded-badge bg-white px-4 t-small font-bold text-[#16161d]">
                {mon.mythical
                  ? 'Mythical'
                  : mon.legendary
                    ? 'Legendary'
                    : 'Baby'}
              </span>
            )}
          </div>
          {praise && <p className="mt-5 max-w-sm t-body">{praise}</p>}
        </div>
        {pictured && (
          <div className="flex flex-col items-center md:row-span-2 md:self-end">
            <FallbackImage
              lazy={false}
              previews={[pokemonSpriteUrl(picture, shiny)]}
              sources={[
                officialArtworkUrl(picture, shiny),
                pokemon?.sprites.other?.home?.[
                  shiny ? 'front_shiny' : 'front_default'
                ],
                officialArtworkUrl(mon.id, shiny),
              ]}
              alt={`${name}${form === 'Default' ? '' : ` (${form})`}`}
              className={cn(
                'flex size-60 max-w-full object-contain max-md:-my-3 sm:size-96',
                'md:-mb-10'
              )}
            />
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap md:self-start max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
          {here && (
            <>
              <Link
                to={`/battle/${address}`}
                className={buttonClass('secondary', 'md', 'max-sm:px-3!')}
              >
                <SwordsIcon className="size-5" />
                Battle it
              </Link>
              <Link
                to={`/compare?with=${address}`}
                className={buttonClass('secondary', 'md', 'max-sm:px-3!')}
              >
                <CompareIcon className="size-5" />
                Compare
              </Link>
            </>
          )}
          {here && <OnTeam name={address} label={name} />}
          {canPlayOgg && <CryButton url={pokemon?.cries.latest ?? undefined} />}
          <button
            type="button"
            aria-pressed={shiny}
            onClick={() => setShiny((value) => !value)}
            className={buttonClass(
              shiny ? 'accent' : 'secondary',
              'md',
              'max-sm:px-3!'
            )}
          >
            <SparkleIcon className="size-5" />
            Shiny
          </button>
        </div>
      </div>
    </article>
  );
}
