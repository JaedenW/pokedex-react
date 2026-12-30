import { Link, useParams } from 'react-router';
import { segment, useApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import AreaEncounters from '../Components/AreaEncounters';
import DetailBanner from '../Components/DetailBanner';
import { EmptyState, Page } from '../Components/ui';
import {
  areaLabel,
  englishName,
  formatGeneration,
  getDisplayName,
} from '../Utils/text';
import type { Location } from '../types/pokeapi';

export default function LocationPage() {
  const { name: param = '' } = useParams();
  const location = useApi<Location>(`location/${segment(param)}`);
  const { name } = location; // the address may hold an id
  const title = englishName(location.names, name);
  const region = location.region?.name;
  useDocumentTitle(title);

  return (
    <Page>
      <DetailBanner
        back={region ? `/region/${region}` : '/regions'}
        eyebrow={
          region ? (
            <Link
              to={`/region/${region}`}
              className="underline underline-offset-2"
            >
              {getDisplayName(region)}
            </Link>
          ) : (
            'Location'
          )
        }
        title={title}
        subtitle={
          location.game_indices.length > 0
            ? `Appears in ${[
                ...new Set(
                  location.game_indices.map((g) =>
                    formatGeneration(g.generation.name)
                  )
                ),
              ].join(', ')}`
            : undefined
        }
      />

      {location.areas.length ? (
        <AreaEncounters
          key={name}
          areas={location.areas.map((area) => {
            const label = areaLabel(area.name, name);
            const only = location.areas.length === 1;
            return {
              name: area.name,
              title: only && label === 'Main area' ? 'Wild Pokémon' : label,
            };
          })}
        />
      ) : (
        <EmptyState title="No encounter data for this location">
          It may be a story location with no wild Pokémon.
        </EmptyState>
      )}
    </Page>
  );
}
