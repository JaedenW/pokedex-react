import React from 'react';
import { Link } from 'react-router';
import {
  englishName,
  firstEnglish,
  formLabel,
  formatDexNumber,
} from '../../Utils/text';
import { DEFAULT_TYPE_COLOUR, typeColours } from '../../Utils/typeColours';
import { deepen } from '../../theme/colour';
import { useTheme } from '../../theme/ThemeProvider';
import GameStage from '../GameStage';
import { officialArtworkUrl, pokemonSpriteUrl } from '../../api/sprites';
import FallbackImage from '../FallbackImage';
import TypeBadge from '../TypeBadge';
import { PokeballOutline, SoundIcon, SparkleIcon, TeamIcon } from '../Icons';
import { buttonClass } from '../ui';
import { memberTypesInGeneration } from '../../Utils/teamPlan';
import type { Pokemon, PokemonSpecies } from '../../types/pokeapi';

const canPlayOgg =
  typeof document !== 'undefined' &&
  document.createElement('audio').canPlayType('audio/ogg') !== '';

function CryButton({ url }: { url: string }) {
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
    next.onended = () => setPlaying(false);
    next.onerror = () => setPlaying(false);
    audio.current = next;
    setPlaying(true);
    next.play().catch(() => setPlaying(false));
  }

  return (
    <button
      type="button"
      onClick={play}
      className={buttonClass(playing ? 'accent' : 'secondary', 'md')}
    >
      <SoundIcon className="size-5" />
      Cry
    </button>
  );
}

interface PokemonHeroProps {
  species: PokemonSpecies;
  pokemon: Pokemon;
  dexNumber?: number;
  dexLabel: string;
  /** Where "Plan a team" goes, with this Pokémon already on it */
  teamHref: string;
  /** The selected game's generation, for the types Pokémon had back then */
  generation: number | null;
}

export default function PokemonHero({
  species,
  pokemon,
  dexNumber,
  dexLabel,
  teamHref,
  generation,
}: PokemonHeroProps) {
  const { look } = useTheme();
  const [shiny, setShiny] = React.useState(false);
  const types = generation
    ? memberTypesInGeneration(pokemon, generation)
    : pokemon.types.map((t) => t.type.name);
  const colour = typeColours[types[0]] ?? DEFAULT_TYPE_COLOUR;
  const artwork = pokemon.sprites.other?.['official-artwork'];
  const key = shiny ? 'front_shiny' : 'front_default';
  const displayName = englishName(species.names, species.name);
  const form = formLabel(pokemon.name, species.name);
  const genus = firstEnglish(species.genera)?.genus;
  const alt = `${displayName}${form === 'Default' ? '' : ` (${form})`}`;

  const numbers = (
    <p className="t-label">
      {dexNumber !== undefined && (
        <>
          {dexLabel} {formatDexNumber(dexNumber)} ·{' '}
        </>
      )}
      National {formatDexNumber(species.id)}
    </p>
  );
  const kind = (
    <p className="t-body">
      {genus}
      {form !== 'Default' && ` · ${form}`}
    </p>
  );
  const badges = (
    <div className="flex flex-wrap items-center gap-2">
      {types.map((type) => (
        <TypeBadge key={type} name={type} size="lg" icon />
      ))}
      {[
        species.is_legendary && 'Legendary',
        species.is_mythical && 'Mythical',
        species.is_baby && 'Baby',
      ].map(
        (label) =>
          label && (
            <span
              key={label}
              className="inline-flex h-11 items-center rounded-badge bg-accent px-4 t-label font-bold text-on-accent"
            >
              {label}
            </span>
          )
      )}
    </div>
  );
  const buttons = (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        to={teamHref}
        className={buttonClass(look === 'game' ? 'primary' : 'secondary', 'md')}
      >
        <TeamIcon className="size-5" />
        Plan a team
      </Link>
      {canPlayOgg && pokemon.cries.latest && (
        <CryButton url={pokemon.cries.latest} />
      )}
      <button
        type="button"
        aria-pressed={shiny}
        onClick={() => setShiny((value) => !value)}
        className={buttonClass(shiny ? 'accent' : 'secondary', 'md')}
      >
        <SparkleIcon className="size-5" />
        Shiny
      </button>
    </div>
  );

  if (look === 'game') {
    return (
      <article className="overflow-hidden frame p-2 sm:p-3">
        <div className="title-strip px-4 py-3 sm:px-6">
          {numbers}
          <h1 className="mt-1 t-display break-words">{displayName}</h1>
        </div>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2 sm:mt-3 sm:gap-3 md:grid-cols-2">
          <GameStage
            pokemon={pokemon}
            speciesId={species.id}
            colour={colour}
            shiny={shiny}
            alt={alt}
            className="h-64 sm:h-80"
          />
          <div className="flex flex-col justify-center gap-4 p-3 sm:p-5">
            {kind}
            {badges}
            {buttons}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="on-colour relative overflow-hidden rounded-frame text-white"
      style={{ backgroundColor: deepen(colour) }}
    >
      <PokeballOutline
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-32 size-[34rem] opacity-15"
      />
      <div className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-2 p-6 sm:p-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {numbers}
          <h1 className="t-display break-words">{displayName}</h1>
          {kind}
          {badges}
          {buttons}
        </div>
        <FallbackImage
          lazy={false}
          previews={[pokemonSpriteUrl(pokemon.id, shiny)]}
          sources={[
            artwork?.[key],
            officialArtworkUrl(pokemon.id, shiny),
            pokemon.sprites.other?.home?.[key],
            pokemon.sprites[key],
            officialArtworkUrl(species.id, shiny),
          ]}
          alt={alt}
          className="mx-auto flex size-64 max-w-full object-contain sm:size-96"
        />
      </div>
    </article>
  );
}
