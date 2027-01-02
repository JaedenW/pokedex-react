import { idFromUrl } from '../api/pokeapi';
import { useParams } from 'react-router';
import Link from '../Components/Link';
import { useAbility } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import GameTextPanel from '../Components/GameTextPanel';
import NotInGame from '../Components/NotInGame';
import PokemonLinkGrid from '../Components/PokemonLinkGrid';
import { Page, Panel, Prose } from '../Components/ui';
import { useGameIndex } from '../data/load';
import { generationNumber } from '../Utils/games';
import { abilityEffectIn, hasAbilities } from '../Utils/history';
import { useSelection } from '../Utils/selection';
import {
  englishEffect,
  englishName,
  formatGeneration,
  versionGroupLabel,
} from '../Utils/text';

export default function AbilityPage() {
  const { name = '' } = useParams();
  const ability = useAbility(name);
  const title = englishName(ability.names, ability.name);
  useDocumentTitle(title);
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const came = generationNumber(ability.generation.name);
  const holders = game.mons.flatMap((mon) => {
    const has = mon.abilities.find(({ slug }) => slug === ability.name);
    return has
      ? [
          {
            pokemon: { name: mon.slug, url: `/pokemon/${mon.form}/` },
            badge: has.hidden ? 'Hidden' : undefined,
          },
        ]
      : [];
  });
  const held = holders.length > 0;
  const shown = selected && held ? holders : [];
  const known = new Set(shown.map(({ pokemon }) => idFromUrl(pokemon.url)));
  const others = ability.pokemon
    .filter(({ pokemon }) => !known.has(idFromUrl(pokemon.url)))
    .map(({ pokemon, is_hidden }) => ({
      pokemon,
      badge: is_hidden ? 'Hidden' : undefined,
    }));

  const { short, full } = abilityEffectIn(ability, selected);

  return (
    <Page>
      <DetailBanner
        eyebrow={
          <>
            Ability ·{' '}
            <Link
              to={`/generation/${ability.generation.name}`}
              className="underline underline-offset-2"
            >
              {formatGeneration(ability.generation.name)}
            </Link>
          </>
        }
        title={title}
        subtitle={short}
      />

      {selected &&
        came > game.generation &&
        hasAbilities(selected, game.generation) && (
          <NotInGame>
            This ability came after {versionGroupLabel(selected)}.
          </NotInGame>
        )}
      {selected && !hasAbilities(selected, game.generation) ? (
        <NotInGame>
          Pokémon have no abilities in {versionGroupLabel(selected)}.
        </NotInGame>
      ) : (
        selected &&
        came <= game.generation &&
        !held && (
          <NotInGame>
            No Pokémon has this ability in its usual form in{' '}
            {versionGroupLabel(selected)}.
          </NotInGame>
        )
      )}

      <div className="pairs mb-4">
        <Panel title="What it does">
          <Prose>{full || 'No description available.'}</Prose>
        </Panel>
        <GameTextPanel entries={ability.flavor_text_entries} />
      </div>

      {ability.effect_changes.length > 0 && (
        <Panel title="How it has changed" className="mb-4">
          <ul className="space-y-2 t-body">
            {ability.effect_changes.map((change) => (
              <li key={change.version_group.name}>
                <span className="t-small text-muted">
                  Before {versionGroupLabel(change.version_group.name)}:
                </span>{' '}
                {englishEffect(change.effect_entries)?.effect}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {shown.length > 0 && (
        <Panel
          title={`${shown.length} Pokémon ${shown.length === 1 ? 'has' : 'have'} it in ${versionGroupLabel(selected ?? '')}`}
          className="mb-4"
        >
          <PokemonLinkGrid items={shown} />
        </Panel>
      )}
      {(others.length > 0 || !shown.length) && (
        <Panel
          title={
            shown.length
              ? `${others.length} more ${others.length === 1 ? 'has' : 'have'} it in other games`
              : `${others.length} Pokémon ${others.length === 1 ? 'has' : 'have'} this ability${selected ? ' in other games' : ''}`
          }
        >
          <PokemonLinkGrid
            items={others}
            emptyTitle="No Pokémon have this ability"
          />
        </Panel>
      )}
    </Page>
  );
}
