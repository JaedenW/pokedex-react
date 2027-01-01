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
import { useSelection } from '../Utils/selection';
import {
  englishEffect,
  englishFlavorText,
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
  const held = game.mons.some((mon) =>
    mon.abilities.some(({ slug }) => slug === ability.name)
  );

  const effect = englishEffect(ability.effect_entries);
  const description =
    effect?.effect ||
    englishFlavorText(ability.flavor_text_entries).at(-1)?.flavor_text;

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
        subtitle={effect?.short_effect}
      />

      {selected && came > game.generation && (
        <NotInGame>
          This ability came after {versionGroupLabel(selected)}.
        </NotInGame>
      )}
      {selected && came <= game.generation && !held && (
        <NotInGame>
          No Pokémon has this ability in its usual form in{' '}
          {versionGroupLabel(selected)}.
        </NotInGame>
      )}

      <div className="pairs mb-4">
        <Panel title="What it does">
          <Prose>{description || 'No description available.'}</Prose>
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

      <Panel title={`${ability.pokemon.length} Pokémon have this ability`}>
        <PokemonLinkGrid
          items={ability.pokemon.map(({ pokemon, is_hidden }) => ({
            pokemon,
            badge: is_hidden ? 'Hidden' : undefined,
          }))}
          emptyTitle="No Pokémon have this ability"
        />
      </Panel>
    </Page>
  );
}
