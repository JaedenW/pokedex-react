import { Link } from 'react-router';
import { useQueries } from '@tanstack/react-query';
import { apiQuery, idFromUrl, segment } from '../api/pokeapi';
import { pokemonSpriteUrl } from '../api/sprites';
import { useVersionChoice } from '../Hooks/useVersionChoice';
import { pokemonHref } from '../Utils/dex';
import { getDisplayName, versionLabel } from '../Utils/text';
import { levelRange, summarise, type EncounterLine } from '../Utils/encounters';
import { groupBy } from '../Utils/groupBy';
import { EmptyState, Loading, Panel, SelectBox, buttonClass } from './ui';
import type { LocationArea, NamedAPIResource } from '../types/pokeapi';

interface Row {
  pokemon: NamedAPIResource;
  /** Best chance first */
  lines: EncounterLine[];
}

const versionsOf = (area: LocationArea) =>
  area.pokemon_encounters.flatMap((e) =>
    e.version_details.map((d) => d.version.name)
  );

/** What can be caught somewhere, with one choice of game for all its areas. */
export default function AreaEncounters({
  areas,
}: {
  areas: { name: string; title: string }[];
}) {
  const results = useQueries({
    queries: areas.map(({ name }) =>
      apiQuery<LocationArea>(`location-area/${segment(name)}`)
    ),
  });
  const { versions, version, setVersion, note } = useVersionChoice(
    results.flatMap((r) => (r.data ? versionsOf(r.data) : []))
  );
  const loading = results.some((r) => r.isPending);

  if (!version && !loading && results.every((r) => r.data)) {
    return (
      <Panel>
        <EmptyState title="No wild Pokémon are recorded here" />
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      {version && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SelectBox
            label="Game"
            value={version}
            onChange={setVersion}
            className="w-56"
          >
            {versions.map((name) => (
              <option key={name} value={name}>
                {versionLabel(name)}
              </option>
            ))}
          </SelectBox>
          {note && !loading && (
            <p className="min-w-0 flex-[1_1_14rem] t-small text-pk-muted">
              {note}
            </p>
          )}
        </div>
      )}
      {areas.map(({ name, title }, index) => {
        const { data, isPending, refetch } = results[index];
        return (
          <Panel key={name} title={title}>
            {data && version ? (
              <Encounters area={data} version={version} />
            ) : isPending || data ? (
              <Loading className="h-24" />
            ) : (
              <div role="alert" className="flex flex-wrap items-center gap-3">
                <p className="t-body text-pk-muted">This area didn’t load.</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className={buttonClass('secondary', 'sm')}
                >
                  Try again
                </button>
              </div>
            )}
          </Panel>
        );
      })}
    </div>
  );
}

/** One area in one game, grouped by how you find each Pokémon. */
function Encounters({
  area,
  version,
}: {
  area: LocationArea;
  version: string;
}) {
  const byMethod = new Map<string, Row[]>();
  for (const encounter of area.pokemon_encounters) {
    const details = encounter.version_details.find(
      (d) => d.version.name === version
    );
    if (!details) continue;
    const lines = summarise(details.encounter_details);
    for (const [method, sameMethod] of groupBy(lines, (l) => l.method)) {
      byMethod.set(method, [
        ...(byMethod.get(method) ?? []),
        { pokemon: encounter.pokemon, lines: sameMethod },
      ]);
    }
  }

  const rates = area.encounter_method_rates.flatMap((entry) => {
    const rate = entry.version_details.find((d) => d.version.name === version);
    return rate ? [[entry.encounter_method.name, rate.rate] as const] : [];
  });
  const rateOf = new Map(rates);

  if (!byMethod.size) {
    return (
      <p className="t-body text-pk-muted">
        No wild Pokémon are recorded here in {versionLabel(version)}.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {[...byMethod.entries()].map(([method, rows]) => (
        <section key={method}>
          <h3 className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 t-body font-bold">
            <Link
              to={`/guide/encounter-method/${method}`}
              className="text-pk-navy underline-offset-2 hover:underline"
            >
              {getDisplayName(method)}
            </Link>
            {rateOf.has(method) && (
              <span className="t-small font-normal text-pk-muted">
                Encounter rate {rateOf.get(method)}%
              </span>
            )}
          </h3>
          <ul className="grid gap-2 md:grid-cols-2">
            {[...rows]
              .sort((a, b) => b.lines[0].chance - a.lines[0].chance)
              .map((row) => (
                <li
                  key={row.pokemon.name}
                  className="rounded-xl border border-pk-line bg-white"
                >
                  <Link
                    to={pokemonHref(row.pokemon.name)}
                    className="flex items-center gap-2 px-2 py-1.5 transition hover:bg-pk-yellow/20"
                  >
                    <img
                      src={pokemonSpriteUrl(idFromUrl(row.pokemon.url))}
                      alt=""
                      loading="lazy"
                      className="size-14 shrink-0 [image-rendering:pixelated]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block t-body leading-tight font-bold break-words">
                        {getDisplayName(row.pokemon.name)}
                      </span>
                      {row.lines.map((line) => (
                        <span
                          key={line.when}
                          className="flex justify-between gap-3 t-small text-pk-muted"
                        >
                          <span className="min-w-0">
                            {levelRange(line)}
                            {line.when && ` · ${line.when}`}
                          </span>
                          <span className="shrink-0 font-bold text-pk-bronze">
                            {line.chance}%
                          </span>
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
