import React from 'react';
import { useParams } from 'react-router';
import Link from '../Components/Link';
import { idFromUrl, useTypeData } from '../api/pokeapi';
import { typeIconUrl } from '../api/sprites';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import { PartBoundary } from '../Components/ErrorBoundary';
import TypeBadge from '../Components/TypeBadge';
import { FIRST_FORM_ID } from '../Utils/games';
import {
  EmptyState,
  Loading,
  Page,
  Panel,
  buttonClass,
} from '../Components/ui';
import { useSelection } from '../Utils/selection';
import { typeColours } from '../Utils/typeColours';
import { useGame } from '../Hooks/useGame';
import { useGameIndex } from '../data/load';
import { Heading, MonRow } from '../Components/kit';
import { relationsInGeneration, typesInGeneration } from '../Utils/teamPlan';
import { TYPES } from '../Utils/typeChart';
import {
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
  gameInWords,
} from '../Utils/text';

const SHOWN = 24;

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
  const absent =
    (TYPES as readonly string[]).includes(name) && !existing.includes(name);

  return (
    <Page>
      <DetailBanner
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
        subtitle={`In every game together, ${speciesCount} Pokémon${formCount ? `, ${formCount} more forms` : ''} and ${type.moves.length} moves`}
        badges={
          !absent && (
            <Link
              to={`/dex?kind=moves&type=${name}`}
              className={buttonClass('primary', 'sm')}
            >
              Browse {getDisplayName(name)} moves
            </Link>
          )
        }
        media={
          typeIconUrl(name) && (
            <span
              className="inline-flex size-16 rounded-full shadow-frame sm:size-24"
              style={{ backgroundColor: colour }}
            >
              <img src={typeIconUrl(name)} alt="" className="size-full" />
            </span>
          )
        }
      />

      {game && absent && (
        <p className="mb-4 frame px-5 py-3 t-body">
          <strong>
            {versionGroupLabel(game)} has no {getDisplayName(name)} type.
          </strong>{' '}
          It arrived in {formatGeneration(type.generation.name)}.
        </p>
      )}

      <div className="pairs mb-6">
        {SIDES.map(({ title, rows }) => (
          <Panel key={title} title={title}>
            <dl className="space-y-4">
              {rows.map(({ label, key }) => {
                const types = (relations[key] ?? []).filter((t) =>
                  existing.includes(t.name)
                );
                return (
                  <div key={key}>
                    <dt className="mb-2 t-label text-muted">{label}</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {types.length ? (
                        types.map((t) => (
                          <TypeBadge key={t.name} name={t.name} size="sm" />
                        ))
                      ) : (
                        <span className="t-small text-muted">None</span>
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

/** The type's Pokémon in the selected game. */
function TypeMembers({ name }: { name: string }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const members = game.roster.filter((mon) => mon.types.includes(name));
  const label = `${getDisplayName(name)} Pokémon`;
  return (
    <section className="mt-10">
      <Heading
        title={`${members.length} ${label}`}
        note={`In ${gameInWords(selected)}`}
        action={
          members.length > SHOWN && (
            <Link
              to={`/dex?type=${name}`}
              className={buttonClass('secondary', 'md')}
            >
              See them all
            </Link>
          )
        }
      />
      {members.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.slice(0, SHOWN).map((mon) => (
            <li key={mon.id}>
              <MonRow mon={mon} note={`Stats ${mon.total}`} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={`No ${label} in this game`} />
      )}
    </section>
  );
}
