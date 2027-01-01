import { useParams } from 'react-router';
import Link from '../Components/Link';
import { useQueries, useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, pathFromUrl, useApi } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import LinkChips from '../Components/LinkChips';
import PageHeader from '../Components/PageHeader';
import { Page, Panel } from '../Components/ui';
import NotFoundPage from './NotFoundPage';
import { guideResource, type GuideResource } from '../Utils/guide';
import { STAT_LABELS } from '../Utils/stats';
import {
  englishEffect,
  entryTitle,
  firstEnglish,
  getDisplayName,
} from '../Utils/text';
import type {
  Characteristic,
  ContestEffect,
  GuideEntry,
  NamedAPIResourceList,
} from '../types/pokeapi';

function useAll<T>(resource: string) {
  const list = useApi<NamedAPIResourceList>(`${resource}?limit=200`);
  return useSuspenseQueries({
    queries: list.results.map((entry) => apiQuery<T>(pathFromUrl(entry.url))),
  }).map((result) => result.data);
}

function CharacteristicTable() {
  const rows = useAll<Characteristic>('characteristic');
  const stats = [...new Set(rows.map((row) => row.highest_stat.name))];

  return (
    <div className="pairs">
      {stats.map((stat) => (
        <Panel key={stat} title={`Highest IV: ${STAT_LABELS[stat] ?? stat}`}>
          <dl className="space-y-2">
            {rows
              .filter((row) => row.highest_stat.name === stat)
              .sort((a, b) => a.gene_modulo - b.gene_modulo)
              .map((row) => (
                <div key={row.id}>
                  <dt className="t-body font-bold">
                    {firstEnglish(row.descriptions)?.description ?? '—'}
                  </dt>
                  <dd className="t-small text-muted">
                    IV {row.possible_values.join(', ')}
                  </dd>
                </div>
              ))}
          </dl>
        </Panel>
      ))}
    </div>
  );
}

function ContestEffects({ resource }: { resource: string }) {
  const effects = useAll<ContestEffect>(resource);

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {effects.map((effect) => (
        <li key={effect.id} className="frame p-4">
          <p className="t-body">
            {firstEnglish(effect.flavor_text_entries)?.flavor_text}
          </p>
          {effect.effect_entries && (
            <p className="mt-1 t-small text-muted">
              {englishEffect(effect.effect_entries)?.effect}
            </p>
          )}
          <p className="mt-2 t-label text-muted">
            Appeal {effect.appeal}
            {effect.jam !== undefined && ` · Jam ${effect.jam}`}
          </p>
          {effect.moves && (
            <p className="mt-2 t-small">
              {effect.moves.map((move, index) => (
                <span key={move.name}>
                  {index > 0 && ', '}
                  <Link
                    to={`/move/${move.name}`}
                    className="font-bold text-link underline-offset-2 hover:underline"
                  >
                    {getDisplayName(move.name)}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function NamedList({ resource }: { resource: GuideResource }) {
  const list = useApi<NamedAPIResourceList>(`${resource.id}?limit=200`);
  // the proper names arrive entry by entry; the list needn't wait for them
  const entries = useQueries({
    queries: list.results.map((entry) =>
      apiQuery<GuideEntry>(pathFromUrl(entry.url).replace(/\d+$/, entry.name))
    ),
  });
  return (
    <Panel>
      <LinkChips
        items={list.results.map((entry, index) => ({
          to: `/guide/${resource.id}/${entry.name}`,
          label: entryTitle(entries[index].data?.names, entry.name),
        }))}
      />
    </Panel>
  );
}

export default function GuideListPage() {
  const { resource: id = '' } = useParams();
  const resource = guideResource(id);
  return resource ? <List resource={resource} /> : <NotFoundPage />;
}

function List({ resource }: { resource: GuideResource }) {
  const { id } = resource;
  useDocumentTitle(resource.title);

  return (
    <Page>
      <PageHeader
        eyebrow={<Link to="/dex?kind=more">Guide</Link>}
        title={resource.title}
        subtitle={resource.blurb}
      />
      {id === 'characteristic' ? (
        <CharacteristicTable />
      ) : resource.numbered ? (
        <ContestEffects resource={id} />
      ) : (
        <NamedList resource={resource} />
      )}
    </Page>
  );
}
