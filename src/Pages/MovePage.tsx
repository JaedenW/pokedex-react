import React from 'react';
import { useParams } from 'react-router';
import Link from '../Components/Link';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, pathFromUrl, useMove, useOptionalApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import Screen from '../console/Screen';
import DetailBanner from '../Components/DetailBanner';
import GameTextPanel from '../Components/GameTextPanel';
import { DamageClassPill, effectText } from '../Components/MoveRow';
import LinkChips from '../Components/LinkChips';
import NotInGame from '../Components/NotInGame';
import PokemonLinkGrid from '../Components/PokemonLinkGrid';
import TypeBadge from '../Components/TypeBadge';
import { Loading, Page, Panel, Prose, StatTile } from '../Components/ui';
import { useGame } from '../Hooks/useGame';
import { useGameIndex, useLearnsets } from '../data/load';
import { useMyTeam } from '../data/team';
import { useSelection } from '../Utils/selection';
import { PartBoundary } from '../Components/ErrorBoundary';
import { ChevronRightIcon } from '../Components/Icons';
import PokemonSprite from '../Components/PokemonSprite';
import { usePageBefore } from '../Components/Shell';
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
    <Panel title="How it has changed" className="mb-4">
      <ul className="space-y-2 t-body">
        {rows.map((row) => (
          <li key={row.version_group.name}>
            <span className="t-small text-muted">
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
            <span className="t-small text-muted">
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
    <p className="mt-2 t-small text-muted">
      {label}{' '}
      {[...names].map((name, index) => (
        <span key={name}>
          {index > 0 && ', '}
          <Link
            to={`/move/${name}`}
            className="font-bold text-link underline-offset-2 hover:underline"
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
          className="t-body font-bold text-link underline underline-offset-2"
        >
          {getDisplayName(move.contest_type.name)}
        </Link>
      )}
      {normal && (
        <p className="mt-2 t-body">
          {firstEnglish(normal.flavor_text_entries)?.flavor_text}{' '}
          <span className="t-small text-muted">
            Appeal {normal.appeal}, jam {normal.jam}
          </span>
        </p>
      )}
      {superEffect && (
        <p className="mt-2 t-body">
          <span className="t-small text-muted">Super Contest: </span>
          {firstEnglish(superEffect.flavor_text_entries)?.flavor_text}{' '}
          <span className="t-small text-muted">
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
      <ul className="grid gap-x-10 gap-y-0.5 t-small sm:grid-cols-2">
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
                className="font-bold text-link uppercase underline-offset-2 hover:underline"
              >
                {machine.item.name}
              </Link>
            </li>
          ))}
      </ul>
    </Panel>
  );
}

function MoveOnScreen({ slug }: { slug: string }) {
  const { game: selected } = useSelection();
  const move = useGameIndex(selected).moveBySlug.get(slug);
  return move ? <Screen name="move" move={move} /> : null;
}

/** The move in the game being played: who learns it, and where to go on to. */
function InThisGame({ slug }: { slug: string }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const { learnsets } = useLearnsets(selected);
  const team = useMyTeam(game);
  const before = usePageBefore();
  const move = game.moveBySlug.get(slug);
  if (!move) {
    return (
      selected && (
        <NotInGame>This move isn’t in {versionGroupLabel(selected)}.</NotInGame>
      )
    );
  }

  const from = before && game.monBySlug.get(before.name);
  const attacks = move.damageClass !== 'status' && move.power > 1;
  const same = from?.types.includes(move.type);
  const strong = game.types.filter((t) => game.effect(move.type, [t]) > 1);
  const immune = game.types.filter((t) => !game.effect(move.type, [t]));
  const learners = learnsets
    ? game.roster.filter((mon) => learnsets.get(mon.id)?.all.has(move.id))
    : [];
  const byLevel = learners.filter((mon) =>
    learnsets?.get(mon.id)?.level.has(move.id)
  );
  // not from the learners: a team may hold what the game's Pokédex leaves out
  const mine = team.filter(({ mon }) =>
    learnsets?.get(mon.id)?.all.has(move.id)
  );
  const names = (types: string[]) =>
    types
      .map((type) => getDisplayName(type))
      .join(', ')
      .replace(/, ([^,]*)$/, ' and $1');
  const next: [string, string][] = [
    ...(attacks
      ? immune.map((type): [string, string] => [
          `Immune to it: ${getDisplayName(type)} types`,
          `/dex?type=${type}`,
        ])
      : []),
    ...(attacks &&
    game.moves.some((m) => m.type === move.type && m.power > move.power)
      ? [
          [
            `Stronger ${getDisplayName(move.type)} moves`,
            `/dex?kind=moves&type=${move.type}&power=${move.power + 1}..`,
          ] as [string, string],
        ]
      : []),
    ...(learners.length
      ? [
          [`Everything that learns it`, `/dex?learns=${move.slug}`] as [
            string,
            string,
          ],
        ]
      : []),
  ];

  if (!attacks && !(learnsets && selected) && !next.length) return null;

  return (
    <section className="mb-4 frame p-4 sm:p-6">
      {attacks && (
        <p className="mb-5 max-w-prose t-body">
          {from &&
            (same
              ? `It shares ${from.name}’s ${getDisplayName(move.type)} type, so it lands as if it had ${Math.floor(move.power * 1.5)} power. `
              : `${from.name} is not ${getDisplayName(move.type)}, so it gets no boost from it. `)}
          {strong.length
            ? `Best against ${names(strong)}.`
            : 'No type takes extra from it.'}
        </p>
      )}
      {learnsets && selected && (
        <>
          <h2 className="t-h2">
            Who learns it in {versionGroupLabel(selected)}
          </h2>
          <p className="mt-1.5 mb-3 t-body text-muted">
            {learners.length
              ? `${learners.length} Pokémon, ${byLevel.length} of them by level${move.tm ? `. Taught by ${move.tm}` : ''}.`
              : 'Nobody in its Pokédex does.'}
            {mine.length > 0 &&
              ` On your team: ${mine.map(({ mon }) => mon.name).join(', ')}.`}
          </p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
            {(byLevel.length ? byLevel : learners).slice(0, 24).map((mon) => (
              <Link
                key={mon.id}
                to={`/pokemon/${mon.slug}`}
                aria-label={mon.name}
                data-tip={mon.name}
                className="flex items-center justify-center row p-1 transition hover:bg-sunken"
              >
                <PokemonSprite id={mon.form} className="size-14" />
              </Link>
            ))}
          </div>
        </>
      )}
      {next.length > 0 && (
        <>
          <h2 className="mt-6 mb-3 t-h3">Where next</h2>
          <ul className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
            {next.map(([label, to]) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex h-full min-h-14 items-center justify-between gap-2 row row-hover px-4 py-2 t-body font-bold transition"
                >
                  {label}
                  <ChevronRightIcon className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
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
      <PartBoundary resetKey={move.name}>
        <React.Suspense fallback={null}>
          <MoveOnScreen slug={move.name} />
        </React.Suspense>
      </PartBoundary>
      <DetailBanner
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

      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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

      <PartBoundary resetKey={move.name}>
        <React.Suspense fallback={<Loading />}>
          <InThisGame slug={move.name} />
        </React.Suspense>
      </PartBoundary>

      <div className="pairs mb-4">
        <Panel title="What it does">
          <Prose>{description || 'No description available.'}</Prose>
          {ailment && (
            <p className="mt-3 t-small text-muted">
              Can cause{' '}
              <Link
                to={`/guide/move-ailment/${ailment}`}
                className="font-bold text-link underline underline-offset-2"
              >
                {getDisplayName(ailment)}
              </Link>
              .
            </p>
          )}
          {meta && (
            <ul className="mt-4 flex flex-wrap gap-2 t-small empty:hidden">
              {META_LABELS.filter(([key]) => (metaValues?.[key] ?? 0) > 0).map(
                ([key, label, unit]) => (
                  <li key={key} className="row px-3 py-1">
                    {label}:{' '}
                    <strong>
                      {metaValues?.[key]}
                      {unit}
                    </strong>
                  </li>
                )
              )}
              {meta.max_hits ? (
                <li className="row px-3 py-1">
                  Hits: <strong>{range(meta.min_hits, meta.max_hits)}</strong>
                </li>
              ) : null}
              {meta.max_turns ? (
                <li className="row px-3 py-1">
                  Turns:{' '}
                  <strong>{range(meta.min_turns, meta.max_turns)}</strong>
                </li>
              ) : null}
            </ul>
          )}
        </Panel>

        <GameTextPanel entries={move.flavor_text_entries} />
      </div>

      <div className="pairs mb-4">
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
      </div>
      <History move={move} />

      <Panel
        title={`Learned by ${move.learned_by_pokemon.length} Pokémon across every game`}
        actions={
          <Link
            to={`/dex?kind=moves&type=${values.type.name}`}
            className="t-small font-bold text-danger underline underline-offset-2"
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
