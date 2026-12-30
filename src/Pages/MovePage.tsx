import React from 'react';
import { Link, useParams } from 'react-router';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, pathFromUrl, useMove, useOptionalApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import GameTextPanel from '../Components/GameTextPanel';
import { DamageClassPill, effectText } from '../Components/MoveRow';
import LinkChips from '../Components/LinkChips';
import PokemonLinkGrid from '../Components/PokemonLinkGrid';
import TypeBadge from '../Components/TypeBadge';
import { Loading, Page, Panel, Prose, StatTile } from '../Components/ui';
import { useGame } from '../Hooks/useGame';
import {
  damageClassIn,
  metaIn,
  moveHistory,
  moveValuesIn,
} from '../Utils/history';
import { STAT_LABELS } from '../Utils/stats';
import { typeColours } from '../Utils/typeColours';
import {
  compareVersionGroups,
  englishEffect,
  englishFlavorText,
  englishName,
  firstEnglish,
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
} from '../Utils/text';
import type {
  ContestCombo,
  ContestEffect,
  Machine,
  Move,
} from '../types/pokeapi';

const META_LABELS: [string, string, string][] = [
  ['crit_rate', 'Critical hit stage', ''],
  ['drain', 'Drain', '%'],
  ['recoil', 'Recoil', '%'],
  ['healing', 'Healing', '%'],
  ['cost', 'HP it costs', '%'],
  ['flinch_chance', 'Flinch chance', '%'],
  ['ailment_chance', 'Status chance', '%'],
  ['stat_chance', 'Stat change chance', '%'],
];

function range(min: number | null, max: number | null) {
  return min === max ? max : `${min}–${max}`;
}

/** Older values and effects, each listed against the game that changed them. */
function History({ move }: { move: Move }) {
  const rows = moveHistory(move);
  if (!rows.length && !move.effect_changes.length) return null;

  return (
    <Panel title="How it has changed" className="lg:col-span-2">
      <ul className="space-y-2 t-body">
        {rows.map((row) => (
          <li key={row.version_group.name}>
            <span className="t-small text-pk-muted">
              Before {versionGroupLabel(row.version_group.name)}:
            </span>{' '}
            {[
              row.power !== null && `Power ${row.power}`,
              row.accuracy !== null && `Accuracy ${row.accuracy}%`,
              row.pp !== null && `PP ${row.pp}`,
              row.effect_chance !== null &&
                `Effect chance ${row.effect_chance}%`,
              row.type && `${getDisplayName(row.type.name)} type`,
              row.effect,
            ]
              .filter(Boolean)
              .join(', ')}
          </li>
        ))}
        {move.effect_changes.map((change) => (
          <li key={change.version_group.name}>
            <span className="t-small text-pk-muted">
              Before {versionGroupLabel(change.version_group.name)}:
            </span>{' '}
            {englishEffect(change.effect_entries)?.effect}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** The moves that combine with one in contests, each named once. */
function Combos({
  label,
  combo,
}: {
  label: string;
  combo: ContestCombo | undefined;
}) {
  const names = new Set(
    [...(combo?.use_before ?? []), ...(combo?.use_after ?? [])].map(
      (move) => move.name
    )
  );
  if (!names.size) return null;
  return (
    <p className="mt-2 t-small text-pk-muted">
      {label}{' '}
      {[...names].map((name, index) => (
        <span key={name}>
          {index > 0 && ', '}
          <Link
            to={`/move/${name}`}
            className="font-bold text-pk-navy underline-offset-2 hover:underline"
          >
            {getDisplayName(name)}
          </Link>
        </span>
      ))}
    </p>
  );
}

function ContestPanel({ move }: { move: Move }) {
  const normal = useOptionalApi<ContestEffect>(
    move.contest_effect && pathFromUrl(move.contest_effect.url)
  );
  const superEffect = useOptionalApi<ContestEffect>(
    move.super_contest_effect && pathFromUrl(move.super_contest_effect.url)
  );
  if (!move.contest_type && !normal && !superEffect) return null;

  return (
    <Panel title="Contests">
      {move.contest_type && (
        <Link
          to={`/guide/contest-type/${move.contest_type.name}`}
          className="t-body font-bold text-pk-navy underline underline-offset-2"
        >
          {getDisplayName(move.contest_type.name)}
        </Link>
      )}
      {normal && (
        <p className="mt-2 t-body">
          {firstEnglish(normal.flavor_text_entries)?.flavor_text}{' '}
          <span className="t-small text-pk-muted">
            Appeal {normal.appeal}, jam {normal.jam}
          </span>
        </p>
      )}
      {superEffect && (
        <p className="mt-2 t-body">
          <span className="t-small text-pk-muted">Super Contest: </span>
          {firstEnglish(superEffect.flavor_text_entries)?.flavor_text}{' '}
          <span className="t-small text-pk-muted">
            Appeal {superEffect.appeal}
          </span>
        </p>
      )}
      <Combos label="Combos with" combo={move.contest_combos?.normal} />
      <Combos
        label="Super Contest combos with"
        combo={move.contest_combos?.super}
      />
    </Panel>
  );
}

function MachinesPanel({ move }: { move: Move }) {
  const machines = useSuspenseQueries({
    queries: move.machines.map(({ machine }) =>
      apiQuery<Machine>(pathFromUrl(machine.url))
    ),
  }).map((result) => result.data);

  return (
    <Panel title="As a TM or HM">
      <ul className="grid gap-x-4 gap-y-0.5 t-small sm:grid-cols-2">
        {[...machines]
          .sort((a, b) =>
            compareVersionGroups(a.version_group.name, b.version_group.name)
          )
          .map((machine) => (
            <li
              key={machine.id}
              className="flex justify-between gap-3 leading-snug"
            >
              <Link
                to={`/game/${machine.version_group.name}`}
                className="underline-offset-2 hover:underline"
              >
                {versionGroupLabel(machine.version_group.name)}
              </Link>
              <Link
                to={`/item/${machine.item.name}`}
                className="font-bold text-pk-navy uppercase underline-offset-2 hover:underline"
              >
                {machine.item.name}
              </Link>
            </li>
          ))}
      </ul>
    </Panel>
  );
}

export default function MovePage() {
  const { name: param = '' } = useParams();
  const move = useMove(param);
  const title = englishName(move.names, move.name);
  useDocumentTitle(title);

  const { game, generation } = useGame();
  const values = moveValuesIn(move, game);
  const damageClass = damageClassIn(move, values.type.name, generation);
  const effect = englishEffect(move.effect_entries);
  const description = effect
    ? effectText(effect.effect, values.effect_chance)
    : englishFlavorText(move.flavor_text_entries).at(-1)?.flavor_text;
  const meta = metaIn(move.meta, move.effect_chance, values.effect_chance);
  const ailment =
    meta && !['none', 'unknown'].includes(meta.ailment.name)
      ? meta.ailment.name
      : undefined;
  // PokeAPI gives HP a move costs its user as negative healing
  const metaValues: Record<string, number> | null = meta && {
    ...(meta as unknown as Record<string, number>),
    recoil: -meta.drain,
    cost: -meta.healing,
  };

  return (
    <Page>
      <DetailBanner
        back="/moves"
        colour={typeColours[values.type.name]}
        eyebrow={
          <>
            Move ·{' '}
            <Link
              to={`/generation/${move.generation.name}`}
              className="underline underline-offset-2"
            >
              {formatGeneration(move.generation.name)}
            </Link>
          </>
        }
        title={title}
        badges={
          <>
            <TypeBadge name={values.type.name} size="lg" icon />
            <Link to={`/guide/move-damage-class/${damageClass}`}>
              <DamageClassPill name={damageClass} />
            </Link>
          </>
        }
      />

      <dl className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Power" value={values.power ?? '—'} />
        <StatTile
          label="Accuracy"
          value={values.accuracy ? `${values.accuracy}%` : '—'}
        />
        <StatTile label="PP" value={values.pp ?? '—'} />
        <StatTile
          label="Priority"
          value={move.priority > 0 ? `+${move.priority}` : move.priority}
        />
        <StatTile
          label="Target"
          value={
            <Link
              to={`/guide/move-target/${move.target.name}`}
              className="t-body"
            >
              {getDisplayName(move.target.name)}
            </Link>
          }
        />
        <StatTile
          label="Effect chance"
          value={values.effect_chance ? `${values.effect_chance}%` : '—'}
        />
      </dl>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title="What it does">
          <Prose>{description || 'No description available.'}</Prose>
          {ailment && (
            <p className="mt-3 t-small text-pk-muted">
              Can cause{' '}
              <Link
                to={`/guide/move-ailment/${ailment}`}
                className="font-bold text-pk-navy underline underline-offset-2"
              >
                {getDisplayName(ailment)}
              </Link>
              .
            </p>
          )}
          {meta && (
            <ul className="mt-4 flex flex-wrap gap-2 t-small">
              {META_LABELS.filter(([key]) => (metaValues?.[key] ?? 0) > 0).map(
                ([key, label, unit]) => (
                  <li
                    key={key}
                    className="rounded-lg border border-pk-line bg-white px-3 py-1"
                  >
                    {label}:{' '}
                    <strong>
                      {metaValues?.[key]}
                      {unit}
                    </strong>
                  </li>
                )
              )}
              {meta.max_hits ? (
                <li className="rounded-lg border border-pk-line bg-white px-3 py-1">
                  Hits: <strong>{range(meta.min_hits, meta.max_hits)}</strong>
                </li>
              ) : null}
              {meta.max_turns ? (
                <li className="rounded-lg border border-pk-line bg-white px-3 py-1">
                  Turns:{' '}
                  <strong>{range(meta.min_turns, meta.max_turns)}</strong>
                </li>
              ) : null}
            </ul>
          )}
        </Panel>

        <GameTextPanel entries={move.flavor_text_entries} />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        {move.stat_changes.length > 0 && (
          <Panel title="Stat changes">
            <LinkChips
              items={move.stat_changes.map(({ change, stat }) => ({
                to: `/guide/stat/${stat.name}`,
                label: `${STAT_LABELS[stat.name] ?? getDisplayName(stat.name)} ${change > 0 ? '+' : ''}${change}`,
              }))}
            />
          </Panel>
        )}
        {meta && (
          <Panel title="Category">
            <LinkChips
              items={[
                {
                  to: `/guide/move-category/${meta.category.name}`,
                  label: getDisplayName(meta.category.name),
                },
              ]}
            />
          </Panel>
        )}
        <React.Suspense fallback={<Loading className="h-24" />}>
          <ContestPanel move={move} />
        </React.Suspense>
        {move.machines.length > 0 && (
          <React.Suspense fallback={<Loading className="h-24" />}>
            <MachinesPanel move={move} />
          </React.Suspense>
        )}
        <History move={move} />
      </div>

      <Panel
        title={`Learned by ${move.learned_by_pokemon.length} Pokémon`}
        actions={
          <Link
            to={`/moves?type=${values.type.name}`}
            className="t-small font-bold text-pk-red underline underline-offset-2"
          >
            More {getDisplayName(values.type.name)} moves
          </Link>
        }
      >
        <PokemonLinkGrid
          items={move.learned_by_pokemon.map((pokemon) => ({ pokemon }))}
          emptyTitle="No Pokémon learn this move"
        />
      </Panel>
    </Page>
  );
}
