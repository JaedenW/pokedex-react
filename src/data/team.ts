import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, segment } from '../api/pokeapi';
import {
  abilitiesInGeneration,
  hasAbilities,
  statsInGeneration,
} from '../Utils/history';
import {
  memberTypesInGeneration,
  parseTeam,
  type TeamMember,
} from '../Utils/teamPlan';
import { FIRST_FORM_ID } from '../Utils/forms';
import { formLabel, getDisplayName } from '../Utils/text';
import { useSelection } from '../Utils/selection';
import type { Pokemon } from '../types/pokeapi';
import type { GameIndex, Mon } from './decode';
import { useTeams } from './teams';

/** The species a name belongs to: "rotom-wash" is a Rotom. */
export function speciesOf(game: GameIndex, name: string) {
  for (let slug = name; slug; slug = slug.replace(/-?[^-]*$/, '')) {
    const mon = game.monBySlug.get(slug);
    if (mon) return mon;
  }
  return undefined;
}

export interface Teammate {
  member: TeamMember;
  mon: Mon;
}

/** A species in one of its other forms, as the game has it. */
export function asForm(game: GameIndex, mon: Mon, form: Pokemon): Mon {
  const stats = statsInGeneration(form, game.generation).map(
    (s) => s.base_stat
  );
  return {
    ...mon,
    form: form.id,
    name: `${mon.name} (${formLabel(form.name, mon.slug)})`,
    types: memberTypesInGeneration(form, game.generation),
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    abilities: (hasAbilities(game.name, game.generation)
      ? abilitiesInGeneration(form, game.generation)
      : []
    ).flatMap((a) =>
      a.ability
        ? [
            {
              id: 0,
              slug: a.ability.name,
              name: getDisplayName(a.ability.name),
              hidden: a.is_hidden,
            },
          ]
        : []
    ),
  };
}

/** Whether a game has a Pokémon in the form given. */
export const isHere = (game: GameIndex, mon: Mon) =>
  mon.form < FIRST_FORM_ID ||
  game.forms.has(mon.form) ||
  game.mon.get(mon.id)?.form === mon.form;

/** A team as the game has it; forms bring their own types and stats. */
export function useTeammates(game: GameIndex, members: TeamMember[]) {
  const known = members.flatMap((member) => {
    const mon = speciesOf(game, member.name);
    return mon ? [{ member, mon }] : [];
  });
  const forms = known.filter(({ member, mon }) => member.name !== mon.slug);
  const loaded = useSuspenseQueries({
    queries: forms.map(({ member }) =>
      apiQuery<Pokemon>(`pokemon/${segment(member.name)}`)
    ),
  });
  return known.map(({ member, mon }): Teammate => {
    const at = forms.findIndex((form) => form.member === member);
    if (at < 0) return { member, mon };
    return { member, mon: asForm(game, mon, loaded[at].data) };
  });
}

/** The team kept for the selected game. */
export function useMyTeam(game: GameIndex) {
  const { game: selected } = useSelection();
  const teams = useTeams();
  const mates = useTeammates(game, parseTeam(teams[selected ?? ''] ?? null));
  return mates.filter(({ mon }) => isHere(game, mon));
}
