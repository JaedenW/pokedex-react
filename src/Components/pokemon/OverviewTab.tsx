import SelectBox, { type Choice } from '../Select';
import React from 'react';
import Link from '../Link';
import { useAbility } from '../../api/pokeapi';
import { Loading, Panel } from '../ui';
import ItemImage from '../ItemImage';
import {
  englishFlavorText,
  formatDexNumber,
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
  versionLabel,
} from '../../Utils/text';
import { catchChance, genderRatio, hatchSteps } from '../../Utils/stats';
import { useGame } from '../../Hooks/useGame';
import { useVersionChoice } from '../../Hooks/useVersionChoice';
import {
  abilitiesInGeneration,
  abilityEffectIn,
  hasAbilities,
  statsInGeneration,
} from '../../Utils/history';
import { hatches } from '../../Utils/species';
import { baseGame } from '../../Utils/games';
import { memberTypesInGeneration } from '../../Utils/teamPlan';
import HistoryPanel from './HistoryPanel';
import StatBars from './StatBars';
import TypeDefenses from './TypeDefenses';
import type { Pokemon, PokemonSpecies } from '../../types/pokeapi';

interface TabProps {
  species: PokemonSpecies;
  pokemon: Pokemon;
}

function PokedexEntry({ species }: { species: PokemonSpecies }) {
  const entries = React.useMemo(
    () => englishFlavorText(species.flavor_text_entries),
    [species]
  );
  const { versions, version, setVersion, note } = useVersionChoice(
    entries.flatMap((entry) => entry.version?.name ?? [])
  );
  const selected = entries.find((entry) => entry.version?.name === version);

  if (!version) return null;

  return (
    <Panel
      title="Pokédex entry"
      actions={
        <SelectBox
          label="Game"
          value={version}
          onChange={setVersion}
          className="w-52"
          options={versions.map((name): Choice => [name, versionLabel(name)])}
        />
      }
    >
      <p className="max-w-prose t-body">{selected?.flavor_text}</p>
      {note && <p className="mt-2 t-small text-muted">{note}</p>}
    </Panel>
  );
}

function GuideLink({
  to,
  children,
}: {
  to: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={`/guide/${to}`}
      className="text-link underline-offset-2 hover:underline"
    >
      {children}
    </Link>
  );
}

function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="row p-3">
      <dt className="t-label text-muted">{label}</dt>
      <dd className="mt-1.5 t-body font-bold">{children}</dd>
    </div>
  );
}

function Facts({
  species,
  pokemon,
  generation,
}: TabProps & { generation: number | null }) {
  // genders, Eggs and friendship all came with the second generation
  const bred = generation !== 1;
  const gender = genderRatio(species.gender_rate);
  const heightM = pokemon.height / 10;
  const totalInches = Math.round(heightM * 39.3701);
  const weightKg = pokemon.weight / 10;
  const note = 'text-muted font-normal t-small';

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Fact label="Height">
        {heightM} m{' '}
        <span className={note}>
          ({Math.floor(totalInches / 12)}′
          {String(totalInches % 12).padStart(2, '0')}″)
        </span>
      </Fact>
      <Fact label="Weight">
        {/* the games give these only as "???" */}
        {/-(gmax|eternamax)$/.test(pokemon.name) ? (
          '—'
        ) : (
          <>
            {weightKg} kg{' '}
            <span className={note}>({(weightKg * 2.20462).toFixed(1)} lb)</span>
          </>
        )}
      </Fact>
      {bred && (
        <Fact label="Gender">
          {gender ? (
            <span>
              <span className="text-[color-mix(in_srgb,#3a6be0_60%,var(--ink))]">
                ♂ {gender.male}%
              </span>{' '}
              <span className="text-[color-mix(in_srgb,#e0305f_60%,var(--ink))]">
                ♀ {gender.female}%
              </span>
            </span>
          ) : (
            'Genderless'
          )}
        </Fact>
      )}
      <Fact label="Catch rate">
        {species.capture_rate}{' '}
        <span className={note}>
          (~{catchChance(species.capture_rate).toFixed(1)}%)
        </span>
      </Fact>
      {bred && (
        <Fact label="Base friendship">{species.base_happiness ?? '—'}</Fact>
      )}
      <Fact label="Base EXP">{pokemon.base_experience ?? '—'}</Fact>
      <Fact label="Growth rate">
        <GuideLink to={`growth-rate/${species.growth_rate.name}`}>
          {getDisplayName(species.growth_rate.name)}
        </GuideLink>
      </Fact>
      {bred && (
        <Fact label="Egg groups">
          {species.egg_groups.length
            ? species.egg_groups.map((group, index) => (
                <span key={group.name}>
                  {index > 0 && ', '}
                  <GuideLink to={`egg-group/${group.name}`}>
                    {getDisplayName(group.name)}
                  </GuideLink>
                </span>
              ))
            : '—'}
        </Fact>
      )}
      {bred && (
        <Fact label="Hatch steps">
          {species.hatch_counter !== null && hatches(species)
            ? hatchSteps(species.hatch_counter).toLocaleString()
            : '—'}
        </Fact>
      )}
      <Fact label="Habitat">
        {species.habitat ? (
          <GuideLink to={`pokemon-habitat/${species.habitat.name}`}>
            {getDisplayName(species.habitat.name)}
          </GuideLink>
        ) : (
          '—'
        )}
      </Fact>
      <Fact label="Colour">
        {species.color ? (
          <GuideLink to={`pokemon-color/${species.color.name}`}>
            {getDisplayName(species.color.name)}
          </GuideLink>
        ) : (
          '—'
        )}
      </Fact>
      <Fact label="Shape">
        {species.shape ? (
          <GuideLink to={`pokemon-shape/${species.shape.name}`}>
            {getDisplayName(species.shape.name)}
          </GuideLink>
        ) : (
          '—'
        )}
      </Fact>
      <Fact label="Introduced">
        <Link
          to={`/generation/${species.generation.name}`}
          className="text-link underline-offset-2 hover:underline"
        >
          {formatGeneration(species.generation.name)}
        </Link>
      </Fact>
    </dl>
  );
}

function AbilityRow({ name, hidden }: { name: string; hidden: boolean }) {
  const ability = useAbility(name);
  const { game } = useGame();
  const text = abilityEffectIn(ability, game).short;

  return (
    <li className="row p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={`/ability/${name}`}
          className="t-body font-bold text-link underline-offset-2 hover:underline"
        >
          {getDisplayName(name)}
        </Link>
        {hidden && (
          <span className="rounded-md bg-sunken px-2 py-1 t-label text-muted">
            Hidden
          </span>
        )}
      </div>
      <p className="mt-1 t-small text-muted">{text}</p>
    </li>
  );
}

function DexNumbers({ species }: { species: PokemonSpecies }) {
  return (
    <Panel title="Pokédex numbers">
      <ul className="flex flex-wrap gap-2">
        {species.pokedex_numbers.map(({ entry_number, pokedex }) => (
          <li key={pokedex.name}>
            <Link
              to={`/dex/${pokedex.name}`}
              className="inline-flex items-center gap-2 row row-hover px-3 py-1 t-small transition"
            >
              <span className="font-bold">{getDisplayName(pokedex.name)}</span>
              <span className="text-muted">
                {formatDexNumber(entry_number)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function PalPark({ species }: { species: PokemonSpecies }) {
  return (
    <Panel title="Pal Park">
      <ul className="space-y-1 t-body">
        {species.pal_park_encounters.map(({ area, base_score, rate }) => (
          <li key={area.name} className="flex justify-between gap-3">
            <Link
              to={`/guide/pal-park-area/${area.name}`}
              className="font-bold text-link underline-offset-2 hover:underline"
            >
              {getDisplayName(area.name)}
            </Link>
            <span className="text-muted">
              {base_score} pts · {rate}%
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ForeignNames({ species }: { species: PokemonSpecies }) {
  return (
    <Panel title="Names around the world">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {species.names.map(({ name, language }) => (
          <div key={language.name} className="min-w-0">
            <dt className="t-label text-muted">
              <Link
                to={`/guide/language/${language.name}`}
                className="underline-offset-2 hover:underline"
              >
                {language.name}
              </Link>
            </dt>
            <dd className="font-sans text-base break-words">{name}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export default function OverviewTab({ species, pokemon }: TabProps) {
  const { game, generation, versions, wantedVersions } = useGame();
  const stats = generation
    ? statsInGeneration(pokemon, generation)
    : pokemon.stats;
  const abilities = !hasAbilities(game, generation)
    ? []
    : generation
      ? abilitiesInGeneration(pokemon, generation)
      : pokemon.abilities;
  // held items are recorded per version, so only show the selected game's
  const heldItems = pokemon.held_items.flatMap(({ item, version_details }) => {
    const details = versions.length
      ? version_details.filter((v) =>
          wantedVersions.flat().includes(v.version.name)
        )
      : version_details;
    return details.length ? [{ item, version_details: details }] : [];
  });
  const types = generation
    ? memberTypesInGeneration(pokemon, generation)
    : pokemon.types.map((t) => t.type.name);

  return (
    <div className="pairs">
      <div className="space-y-4">
        <PokedexEntry species={species} />
        <Panel title="Base stats">
          <StatBars
            stats={stats}
            generation={generation}
            // these two raise stats in ways of their own
            ranges={
              !['legends-arceus', 'lets-go-pikachu-lets-go-eevee'].includes(
                baseGame(game ?? '')
              )
            }
          />
        </Panel>
        <Panel title="Type matchups">
          <React.Suspense fallback={<Loading className="h-24" />}>
            <TypeDefenses types={types} generation={generation} />
          </React.Suspense>
        </Panel>
        <HistoryPanel species={species} pokemon={pokemon} />
      </div>
      <div className="space-y-4">
        <Panel title="Details">
          <Facts species={species} pokemon={pokemon} generation={generation} />
        </Panel>
        <Panel title="Abilities">
          {abilities.length ? (
            <ul className="space-y-2.5">
              {abilities.map(({ ability, is_hidden }) =>
                ability ? (
                  <React.Suspense
                    key={ability.name}
                    fallback={
                      <li className="h-20 animate-pulse rounded-row bg-line/50" />
                    }
                  >
                    <AbilityRow name={ability.name} hidden={is_hidden} />
                  </React.Suspense>
                ) : null
              )}
            </ul>
          ) : (
            <p className="t-body text-muted">
              {generation && generation < 3
                ? 'Abilities arrived in Generation III.'
                : hasAbilities(game, generation)
                  ? 'No abilities are recorded for this form yet.'
                  : `${versionGroupLabel(game ?? '')} plays without abilities.`}
            </p>
          )}
        </Panel>
        {heldItems.length > 0 && (
          <Panel title="Held items">
            <ul className="flex flex-wrap gap-2">
              {heldItems.map(({ item, version_details }) => (
                <li key={item.name}>
                  <Link
                    to={`/item/${item.name}`}
                    className="flex items-center gap-2 row row-hover py-1 pr-4 pl-2 transition"
                  >
                    <ItemImage name={item.name} className="size-9" />
                    <span className="t-small font-bold">
                      {getDisplayName(item.name)}
                    </span>
                    <span className="t-label text-muted">
                      {Math.max(...version_details.map((v) => v.rarity))}%
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {species.pal_park_encounters.length > 0 && (
          <PalPark species={species} />
        )}
        <DexNumbers species={species} />
        <ForeignNames species={species} />
      </div>
    </div>
  );
}
