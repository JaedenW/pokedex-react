import type { Type } from '../types/pokeapi';

/** Every Pokémon's types by id, main type first, from the lists types keep. */
export function indexTypes(types: Type[]) {
  const slots = new Map<number, string[]>();
  for (const type of types) {
    for (const { slot, pokemon } of type.pokemon) {
      const id = Number(pokemon.url.split('/').at(-2));
      const own = slots.get(id) ?? [];
      own[slot - 1] = type.name;
      slots.set(id, own);
    }
  }
  // a list still missing one of a Pokémon's types leaves a gap
  return new Map([...slots].map(([id, own]) => [id, own.filter(Boolean)]));
}
