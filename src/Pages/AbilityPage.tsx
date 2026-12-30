import { useParams } from 'react-router';
import Link from '../Components/Link';
import { useAbility } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import GameTextPanel from '../Components/GameTextPanel';
import PokemonLinkGrid from '../Components/PokemonLinkGrid';
import { Page, Panel, Prose } from '../Components/ui';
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

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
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
