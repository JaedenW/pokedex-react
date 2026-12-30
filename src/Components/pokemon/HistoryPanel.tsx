import React from 'react';
import { useGame } from '../../Hooks/useGame';
import { FIRST_FORM_ID, formGeneration } from '../../Utils/forms';
import { generationNumber } from '../../Utils/games';
import { baseStatTotal } from '../../Utils/stats';
import { getDisplayName } from '../../Utils/text';
import TypeBadge from '../TypeBadge';
import { Chip, Loading, Panel } from '../ui';
import { changesIn, snapshot } from './historyChanges';
import TypeDefenses from './TypeDefenses';
import type { Pokemon, PokemonSpecies } from '../../types/pokeapi';

const LATEST = 9;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

/** A switch through the generations, showing how a Pokémon has changed. */
export default function HistoryPanel({
  species,
  pokemon,
}: {
  species: PokemonSpecies;
  pokemon: Pokemon;
}) {
  const { generation: selected } = useGame();
  // a form may be newer than its species
  const introduced = Math.max(
    generationNumber(species.generation.name),
    pokemon.id >= FIRST_FORM_ID ? formGeneration(pokemon.id) : 0
  );
  const [picked, setPicked] = React.useState<{
    for: number | null;
    generation: number;
  }>();
  const generation = Math.max(
    introduced,
    picked && picked.for === selected ? picked.generation : (selected ?? LATEST)
  );
  if (introduced >= LATEST) return null;

  const { types, stats, abilities } = snapshot(pokemon, generation);
  const changes = changesIn(pokemon, generation, introduced);

  return (
    <Panel title="Through the generations">
      <div
        role="group"
        aria-label="Generation"
        className="mb-4 flex flex-wrap gap-2"
      >
        {ROMAN.map((numeral, index) =>
          index + 1 < introduced ? null : (
            <Chip
              key={numeral}
              active={index + 1 === generation}
              onClick={() =>
                setPicked({ for: selected, generation: index + 1 })
              }
            >
              <span className="sr-only">Generation </span>
              {numeral}
            </Chip>
          )
        )}
      </div>
      <div role="status" className="mb-4 t-body">
        {generation === introduced ? (
          <p>First appeared in this generation.</p>
        ) : changes.length ? (
          <ul className="space-y-1">
            {changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">
            No change from Generation {ROMAN[generation - 2]}.
          </p>
        )}
      </div>
      <dl className="mb-4 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-3 t-body">
        <dt className="text-muted">Type</dt>
        <dd className="flex flex-wrap gap-1.5">
          {types.map((type) => (
            <TypeBadge key={type} name={type} size="sm" />
          ))}
        </dd>
        <dt className="text-muted">Abilities</dt>
        <dd>
          {abilities
            .map((a) => getDisplayName(a.name) + (a.hidden ? ' (hidden)' : ''))
            .join(', ') || 'None yet'}
        </dd>
        <dt className="text-muted">Stat total</dt>
        <dd>{baseStatTotal(stats)}</dd>
      </dl>
      <React.Suspense fallback={<Loading className="h-24" />}>
        <TypeDefenses types={types} generation={generation} />
      </React.Suspense>
    </Panel>
  );
}
