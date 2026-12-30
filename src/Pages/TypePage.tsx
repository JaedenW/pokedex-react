import React from 'react';
import { Link, useParams } from 'react-router';
import { idFromUrl, usePokedexData, useApi, useTypeData } from '../api/pokeapi';
import { typeIconUrl } from '../api/sprites';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import PokemonGrid from '../Components/PokemonGrid';
import { PartBoundary } from '../Components/ErrorBoundary';
import type { GridEntry } from '../Components/PokemonCard';
import TypeBadge from '../Components/TypeBadge';
import { FIRST_FORM_ID } from '../Utils/games';
import { Loading, Page, Panel, SelectBox, buttonClass } from '../Components/ui';
import { useDexName, useSelection } from '../Utils/selection';
import { typeColours } from '../Utils/typeColours';
import { useGame } from '../Hooks/useGame';
import { useTypeMembers } from '../Hooks/useTypeMembers';
import { relationsInGeneration, typesInGeneration } from '../Utils/teamPlan';
import { TYPES } from '../Utils/typeChart';
import {
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type { NamedAPIResourceList } from '../types/pokeapi';

const SIDES: { title: string; rows: { label: string; key: string }[] }[] = [
  {
    title: 'Attacking',
    rows: [
      { label: 'Super effective against', key: 'double_damage_to' },
      { label: 'Not very effective against', key: 'half_damage_to' },
      { label: 'No effect on', key: 'no_damage_to' },
    ],
  },
  {
    title: 'Defending',
    rows: [
      { label: 'Weak to', key: 'double_damage_from' },
      { label: 'Resists', key: 'half_damage_from' },
      { label: 'Immune to', key: 'no_damage_from' },
    ],
  },
];

export default function TypePage() {
  const { name: param = '' } = useParams();
  const type = useTypeData(param);
  const { name } = type; // the address may hold an id
  const { game, generation } = useGame();
  const relations = generation
    ? relationsInGeneration(type, generation)
    : type.damage_relations;
  const existing: readonly string[] = generation
    ? typesInGeneration(generation)
    : TYPES;
  useDocumentTitle(`${getDisplayName(name)} type`);

  // alternate forms (megas, regional forms) have ids past the species range
  const speciesCount = type.pokemon.filter(
    (p) => idFromUrl(p.pokemon.url) < FIRST_FORM_ID
  ).length;
  const formCount = type.pokemon.length - speciesCount;

  const colour = typeColours[name] ?? '#68A090';

  return (
    <Page wide>
      <DetailBanner
        back="/types"
        colour={colour}
        eyebrow={
          <>
            Type ·{' '}
            <Link
              to={`/generation/${type.generation.name}`}
              className="underline underline-offset-2"
            >
              {formatGeneration(type.generation.name)}
            </Link>
          </>
        }
        title={getDisplayName(name)}
        subtitle={`${speciesCount} Pokémon${formCount ? `, ${formCount} more forms` : ''} and ${type.moves.length} moves`}
        badges={
          <Link
            to={`/moves?type=${name}`}
            className={buttonClass('primary', 'sm')}
          >
            Browse {getDisplayName(name)} moves
          </Link>
        }
        media={
          typeIconUrl(name) && (
            <span
              className="inline-flex size-16 rounded-full shadow-card sm:size-24"
              style={{ backgroundColor: colour }}
            >
              <img src={typeIconUrl(name)} alt="" className="size-full" />
            </span>
          )
        }
      />

      {game &&
        (TYPES as readonly string[]).includes(name) &&
        !existing.includes(name) && (
          <p className="mb-4 ds-frame px-5 py-3 t-body">
            <strong>
              {versionGroupLabel(game)} has no {getDisplayName(name)} type.
            </strong>{' '}
            It arrived in {formatGeneration(type.generation.name)}.
          </p>
        )}

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        {SIDES.map(({ title, rows }) => (
          <Panel key={title} title={title}>
            <dl className="space-y-4">
              {rows.map(({ label, key }) => {
                const types = (relations[key] ?? []).filter((t) =>
                  existing.includes(t.name)
                );
                return (
                  <div key={key}>
                    <dt className="mb-2 t-label text-pk-muted">{label}</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {types.length ? (
                        types.map((t) => (
                          <TypeBadge key={t.name} name={t.name} size="sm" />
                        ))
                      ) : (
                        <span className="t-small text-pk-muted">None</span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Panel>
        ))}
      </div>

      <PartBoundary resetKey={name}>
        <React.Suspense fallback={<Loading />}>
          <TypeMembers name={name} />
        </React.Suspense>
      </PartBoundary>
    </Page>
  );
}

/** The type's Pokémon in the chosen Pokédex. */
function TypeMembers({ name }: { name: string }) {
  const { generation } = useGame();
  const { chooseDex } = useSelection();
  const pokedexName = useDexName();
  const dex = usePokedexData(pokedexName);
  const dexes = useApi<NamedAPIResourceList>('pokedex?limit=100');

  const all = React.useMemo<GridEntry[]>(
    () =>
      dex.pokemon_entries.map((entry) => ({
        species: entry.pokemon_species,
        number: entry.entry_number,
      })),
    [dex]
  );
  const ids = React.useMemo(
    () => new Set(all.map(({ species }) => idFromUrl(species.url))),
    [all]
  );
  const [members] = useTypeMembers([name], generation, ids);
  const entries = React.useMemo(
    () => all.filter(({ species }) => members.has(idFromUrl(species.url))),
    [all, members]
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="t-h2">
          {getDisplayName(name)} Pokémon{' '}
          <span className="text-pk-muted">({entries.length})</span>
        </h2>
        <SelectBox
          label="Pokédex"
          value={pokedexName}
          onChange={chooseDex}
          className="w-64"
        >
          {dexes.results.map((d) => (
            <option key={d.name} value={d.name}>
              {getDisplayName(d.name)}
            </option>
          ))}
        </SelectBox>
      </div>
      <PokemonGrid
        entries={entries}
        resetKey={`${name}|${pokedexName}|${generation}`}
        emptyTitle={`No ${getDisplayName(name)} Pokémon in this Pokédex`}
        emptyHint="Pick another Pokédex above."
      />
    </>
  );
}
