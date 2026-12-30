import { abilitiesInGeneration, statsInGeneration } from '../../Utils/history';
import { STAT_LABELS } from '../../Utils/stats';
import { memberTypesInGeneration } from '../../Utils/teamPlan';
import { getDisplayName } from '../../Utils/text';
import type { Pokemon } from '../../types/pokeapi';

/** What a Pokémon was like in one generation. */
export function snapshot(pokemon: Pokemon, generation: number) {
  return {
    types: memberTypesInGeneration(pokemon, generation),
    stats: statsInGeneration(pokemon, generation),
    abilities:
      generation < 3
        ? []
        : abilitiesInGeneration(pokemon, generation).flatMap(
            ({ ability, is_hidden }) =>
              ability ? [{ name: ability.name, hidden: is_hidden }] : []
          ),
  };
}

/** What changed since the generation before, in words. */
export function changesIn(
  pokemon: Pokemon,
  generation: number,
  introduced: number
) {
  if (generation <= introduced) return [];
  const [before, now] = [generation - 1, generation].map((g) =>
    snapshot(pokemon, g)
  );
  const changes: string[] = [];
  const names = (types: string[]) => types.map((t) => getDisplayName(t));
  if (before.types.join() !== now.types.join()) {
    changes.push(
      `Its type went from ${names(before.types).join(' and ')} to ${names(now.types).join(' and ')}.`
    );
  }
  // Generation II split Special in two, which every Pokémon went through
  for (const stat of now.stats) {
    const old = before.stats.find((s) => s.stat.name === stat.stat.name);
    if (old && old.base_stat !== stat.base_stat) {
      changes.push(
        `${STAT_LABELS[stat.stat.name] ?? getDisplayName(stat.stat.name)} went from ${old.base_stat} to ${stat.base_stat}.`
      );
    }
  }
  const had = new Set(before.abilities.map((a) => a.name));
  const has = new Set(now.abilities.map((a) => a.name));
  for (const { name, hidden } of now.abilities) {
    if (!had.has(name)) {
      changes.push(
        `Gained ${getDisplayName(name)}${hidden ? ' as a hidden ability' : ''}.`
      );
    }
  }
  for (const name of had) {
    if (!has.has(name)) changes.push(`Lost ${getDisplayName(name)}.`);
  }
  return changes;
}
