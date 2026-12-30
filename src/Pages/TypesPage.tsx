import React from 'react';
import { Link } from 'react-router';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import PageHeader from '../Components/PageHeader';
import TypeBadge, { TypeIcon } from '../Components/TypeBadge';
import TypeDefenses from '../Components/pokemon/TypeDefenses';
import { Chip, Loading, Page, Panel } from '../Components/ui';
import { TYPES, attackMultiplier } from '../Utils/typeChart';
import { typeColours } from '../Utils/typeColours';
import { useGame } from '../Hooks/useGame';
import { relationsInGeneration, typesInGeneration } from '../Utils/teamPlan';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import { cn } from '../Utils/cn';
import type { Type } from '../types/pokeapi';

const CELL: Record<number, { text: string; tone: string }> = {
  2: { text: '2', tone: 'bg-[#1c7a40] text-white' },
  0.5: { text: '½', tone: 'bg-[#c2362f] text-white' },
  0: { text: '0', tone: 'bg-ink text-surface' },
};

function Chart() {
  const results = useSuspenseQueries({
    queries: TYPES.map((type) => apiQuery<Type>(`type/${type}`)),
  });
  const { generation } = useGame();
  const shown = generation ? typesInGeneration(generation) : TYPES;
  const relations = Object.fromEntries(
    TYPES.map((type, index) => [
      type,
      generation
        ? relationsInGeneration(results[index].data, generation)
        : results[index].data.damage_relations,
    ])
  );
  const [focus, setFocus] = React.useState<{
    attacker?: string;
    defender?: string;
  }>({});

  return (
    <div>
      <div
        className="max-h-[75vh] overflow-auto row"
        onMouseLeave={() => setFocus({})}
      >
        <table className="border-separate border-spacing-0 text-center">
          <thead>
            <tr>
              <th className="sticky top-0 left-0 z-20 bg-surface p-1.5 t-label leading-tight text-muted">
                ATK ↓ DEF →
              </th>
              {shown.map((defender) => (
                <th
                  key={defender}
                  className={cn(
                    'sticky top-0 z-10 bg-surface p-1.5',
                    focus.defender === defender && 'bg-accent'
                  )}
                >
                  <Link
                    to={`/type/${defender}`}
                    aria-label={getDisplayName(defender)}
                  >
                    <TypeIcon name={defender} className="size-8" />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((attacker) => (
              <tr key={attacker}>
                <th
                  scope="row"
                  className={cn(
                    'sticky left-0 z-10 bg-surface p-1.5',
                    focus.attacker === attacker && 'bg-accent'
                  )}
                >
                  <Link
                    to={`/type/${attacker}`}
                    aria-label={getDisplayName(attacker)}
                  >
                    <TypeIcon name={attacker} className="size-8" />
                  </Link>
                </th>
                {shown.map((defender) => {
                  const multiplier = attackMultiplier(
                    relations[attacker],
                    defender
                  );
                  const cell = CELL[multiplier];
                  const highlighted =
                    focus.attacker === attacker || focus.defender === defender;
                  return (
                    <td
                      key={defender}
                      onMouseEnter={() => setFocus({ attacker, defender })}
                      title={`${getDisplayName(attacker)} → ${getDisplayName(defender)}: ×${multiplier}`}
                      className={cn(
                        'size-10 min-w-10 border border-surface t-body font-bold',
                        cell?.tone ??
                          (highlighted ? 'bg-accent/30' : 'bg-surface')
                      )}
                    >
                      {cell?.text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 t-small text-muted">
        <span>
          <b className="rounded bg-[#1c7a40] px-2 text-white">2</b> super
          effective
        </span>
        <span>
          <b className="rounded bg-[#c2362f] px-2 text-white">½</b> not very
          effective
        </span>
        <span>
          <b className="rounded bg-ink px-2 text-surface">0</b> no effect
        </span>
      </p>
    </div>
  );
}

function Calculator() {
  const { generation } = useGame();
  const shown: readonly string[] = generation
    ? typesInGeneration(generation)
    : TYPES;
  const [picked, setSelected] = React.useState<string[]>(['water', 'flying']);
  // a type the chosen game doesn't have can't count
  const selected = picked.filter((type) => shown.includes(type));

  function toggle(type: string) {
    setSelected(
      selected.includes(type)
        ? selected.filter((t) => t !== type)
        : [...selected, type].slice(-2)
    );
  }

  return (
    <div>
      <p className="mb-3 t-body text-muted">
        Pick one or two types to see what hits a Pokémon with them hardest.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {shown.map((type) => (
          <Chip
            key={type}
            active={selected.includes(type)}
            colour={typeColours[type]}
            onClick={() => toggle(type)}
          >
            {getDisplayName(type)}
          </Chip>
        ))}
      </div>
      {selected.length ? (
        <React.Suspense fallback={<Loading className="h-24" />}>
          <TypeDefenses types={selected} generation={generation} />
        </React.Suspense>
      ) : (
        <p className="t-body text-muted">Select a type to begin.</p>
      )}
    </div>
  );
}

export default function TypesPage() {
  useDocumentTitle('Types');
  const { game, generation } = useGame();
  const shown = generation ? typesInGeneration(generation) : TYPES;

  return (
    <Page>
      <PageHeader
        back="/guide"
        title="Types"
        subtitle={
          game
            ? `Who beats what in ${versionGroupLabel(game)}`
            : 'Who beats what'
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
        {shown.map((type) => (
          <Link
            key={type}
            to={`/type/${type}`}
            className="flex flex-col items-center gap-2 frame frame-hover p-4 transition motion-safe:hover:-translate-y-0.5"
          >
            <TypeIcon name={type} className="size-14" decorative />
            <TypeBadge name={type} linked={false} size="sm" />
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        <Panel title="Defence calculator">
          <Calculator />
        </Panel>
        <Panel title="Effectiveness chart">
          <React.Suspense fallback={<Loading />}>
            <Chart />
          </React.Suspense>
        </Panel>
      </div>
    </Page>
  );
}
