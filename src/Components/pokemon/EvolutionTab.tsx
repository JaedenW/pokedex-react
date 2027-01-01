import Link from '../Link';
import { idFromUrl, pathFromUrl, useEvolutionChain } from '../../api/pokeapi';
import { officialArtworkUrl, pokemonSpriteUrl } from '../../api/sprites';
import { useTheme } from '../../theme/ThemeProvider';
import FallbackImage from '../FallbackImage';
import PokemonSprite from '../PokemonSprite';
import { pokemonHref } from '../../Utils/dex';
import { evolutionWays, isBred } from '../../Utils/evolution';
import { useGame } from '../../Hooks/useGame';
import { useGameIndex } from '../../data/load';
import { useSelection } from '../../Utils/selection';
import {
  formatDexNumber,
  getDisplayName,
  versionGroupLabel,
} from '../../Utils/text';
import { cn } from '../../Utils/cn';
import { ChevronRightIcon } from '../Icons';
import { Panel } from '../ui';
import type {
  ChainLink,
  NamedAPIResource,
  PokemonSpecies,
} from '../../types/pokeapi';

function EvolutionCard({
  species,
  current,
}: {
  species: NamedAPIResource;
  current: boolean;
}) {
  const id = idFromUrl(species.url);
  const { game: selected } = useSelection();
  const picture = useGameIndex(selected).mon.get(id)?.form ?? id;
  const { look } = useTheme();
  return (
    <Link
      to={pokemonHref(species.name)}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'flex w-36 max-w-full shrink-0 flex-col items-center row row-hover p-3 text-center transition sm:w-40',
        current ? 'border-link! ring-2 ring-link' : ''
      )}
    >
      {look === 'game' ? (
        <PokemonSprite id={picture} className="size-24 max-w-full sm:size-28" />
      ) : (
        <FallbackImage
          sources={[officialArtworkUrl(picture), pokemonSpriteUrl(picture)]}
          className="size-24 max-w-full object-contain sm:size-28"
        />
      )}
      <span className="mt-1 t-label text-muted">{formatDexNumber(id)}</span>
      <span className="t-body leading-tight font-bold">
        {getDisplayName(species.name)}
      </span>
    </Link>
  );
}

function Requirement({
  link,
  from,
  down = false,
}: {
  link: ChainLink;
  /** The species it evolves from */
  from: string;
  /** Always point down, for a fan of branches laid out below */
  down?: boolean;
}) {
  const { game, regions } = useGame();
  const { ways, varies } = evolutionWays(
    link.evolution_details,
    link.species.name,
    from,
    game,
    regions
  );
  return (
    <div className="flex max-w-48 flex-col items-center text-center t-small leading-tight text-muted">
      <ChevronRightIcon
        className={cn(
          'size-6 shrink-0 rotate-90 text-danger',
          isBred(link.species.name) && 'invisible',
          !down && 'sm:rotate-0'
        )}
      />
      {ways.length ? (
        <ul className="space-y-1">
          {ways.map(({ form, text }) => (
            <li key={`${form}${text}`}>
              {form && <strong className="text-ink">{form}: </strong>}
              {text}
            </li>
          ))}
        </ul>
      ) : (
        <span>
          {isBred(link.species.name)
            ? `Not an evolution: hatches from ${getDisplayName(link.species.name)}’s eggs`
            : 'Evolves'}
        </span>
      )}
      {varies && (
        <p className="mt-1 t-label normal-case">Differs in some games</p>
      )}
    </div>
  );
}

// more branches than this fan out in a grid below, as for Eevee
const MAX_SIDE_BRANCHES = 2;

function Branch({ link, current }: { link: ChainLink; current: string }) {
  if (link.evolves_to.length > MAX_SIDE_BRANCHES) {
    return (
      <div className="flex flex-col items-center gap-3">
        <EvolutionCard
          species={link.species}
          current={link.species.name === current}
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
          {link.evolves_to.map((next) => (
            <div
              key={next.species.name}
              className="flex min-w-0 flex-col items-center gap-2"
            >
              <Requirement link={next} from={link.species.name} down />
              <Branch link={next} current={current} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2 sm:flex-row">
      <EvolutionCard
        species={link.species}
        current={link.species.name === current}
      />
      {link.evolves_to.length > 0 && (
        <div className="flex flex-col gap-3">
          {link.evolves_to.map((next) => (
            <div
              key={next.species.name}
              className="flex flex-col items-center gap-2 sm:flex-row"
            >
              <Requirement link={next} from={link.species.name} />
              <Branch link={next} current={current} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** A family without those a game lacks; what they lead to moves up. */
function kept(link: ChainLink, has: (name: string) => boolean): ChainLink[] {
  const next = link.evolves_to.flatMap((to) => kept(to, has));
  return has(link.species.name) ? [{ ...link, evolves_to: next }] : next;
}
const namesIn = (link: ChainLink): string[] => [
  link.species.name,
  ...link.evolves_to.flatMap(namesIn),
];

export default function EvolutionTab({ species }: { species: PokemonSpecies }) {
  const { chain } = useEvolutionChain(pathFromUrl(species.evolution_chain.url));
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  // a page on one the game lacks shows the family as it is elsewhere
  const has = (name: string) =>
    !game.monBySlug.has(species.name) || game.monBySlug.has(name);
  const roots = kept(chain, has);
  const absent = namesIn(chain).filter((name) => !has(name));
  const evolves = roots.some((root) =>
    root.evolves_to.some((link) => !isBred(link.species.name))
  );

  return (
    <Panel title="Evolution chain">
      <div className="flex flex-wrap justify-center-safe gap-4 overflow-x-auto py-2">
        {roots.map((root) => (
          <Branch key={root.species.name} link={root} current={species.name} />
        ))}
      </div>
      {!evolves && (
        <p className="text-center t-body text-muted">
          {getDisplayName(species.name)} does not evolve
          {absent.length > 0 && ' here'}.
        </p>
      )}
      {absent.length > 0 && selected && (
        <p className="mt-2 text-center t-small text-muted">
          Not in {versionGroupLabel(selected)}:{' '}
          {absent.map((name) => getDisplayName(name)).join(', ')}.
        </p>
      )}
    </Panel>
  );
}
