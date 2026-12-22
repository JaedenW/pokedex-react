import React from 'react';
import { Link } from 'react-router';
import { useApi, useEncounters } from '../../api/pokeapi';
import { useGame } from '../../Hooks/useGame';
import { levelRange, summarise } from '../../Utils/encounters';
import {
  formatLocationName,
  getDisplayName,
  versionLabel,
} from '../../Utils/text';
import { EmptyState, Panel, SelectBox } from '../ui';
import type {
  LocationAreaEncounter,
  NamedAPIResourceList,
  Pokemon,
} from '../../types/pokeapi';

function AreaCard({
  area,
  version,
}: {
  area: LocationAreaEncounter;
  version: string;
}) {
  const details = area.version_details.find((d) => d.version.name === version);
  if (!details) return null;

  const lines = summarise(details.encounter_details);

  return (
    <li className="rounded-xl border border-pk-line bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="t-body leading-tight font-bold">
          <Link
            to={`/area/${area.location_area.name}`}
            className="text-pk-navy underline-offset-2 hover:underline"
          >
            {formatLocationName(area.location_area.name)}
          </Link>
        </h3>
        {lines.length > 1 && (
          <span className="shrink-0 t-small text-pk-muted">
            up to {Math.max(...lines.map((line) => line.chance))}%
          </span>
        )}
      </div>
      <ul className="mt-2 space-y-1.5 t-small text-pk-muted">
        {lines.map((line) => (
          <li key={`${line.method}${line.when}`}>
            <div className="flex flex-wrap gap-x-4">
              <span className="min-w-28 font-bold text-pk-ink">
                {getDisplayName(line.method)}
              </span>
              <span className="w-20">{levelRange(line)}</span>
              <span>{line.chance}%</span>
            </div>
            {line.when && <p className="leading-tight">{line.when}</p>}
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function LocationsTab({ pokemon }: { pokemon: Pokemon }) {
  const encounters = useEncounters(pokemon.id);
  const versions = useApi<NamedAPIResourceList>('version?limit=100');
  const [chosen, setChosen] = React.useState<string>();
  const { versions: selected } = useGame();

  // games with encounters, oldest first
  const games = React.useMemo(() => {
    const present = new Set(
      encounters.flatMap((e) => e.version_details.map((d) => d.version.name))
    );
    return versions.results
      .map((v) => v.name)
      .filter((name) => present.has(name));
  }, [encounters, versions]);

  if (!games.length) {
    return (
      <EmptyState title="Not found in the wild">
        No wild encounters are recorded for this form. It may be obtained by
        evolving, breeding, trading or as a gift.
      </EmptyState>
    );
  }

  const version =
    chosen && games.includes(chosen)
      ? chosen
      : (games.findLast((name) => selected.includes(name)) ?? games.at(-1)!);
  const areas = encounters.filter((e) =>
    e.version_details.some((d) => d.version.name === version)
  );

  return (
    <Panel
      title="Where to find it"
      actions={
        <SelectBox
          label="Game"
          value={version}
          onChange={setChosen}
          className="w-56"
        >
          {games.map((name) => (
            <option key={name} value={name}>
              {versionLabel(name)}
            </option>
          ))}
        </SelectBox>
      }
    >
      <ul className="grid gap-3 md:grid-cols-2">
        {areas.map((area) => (
          <AreaCard
            key={area.location_area.name}
            area={area}
            version={version}
          />
        ))}
      </ul>
    </Panel>
  );
}
