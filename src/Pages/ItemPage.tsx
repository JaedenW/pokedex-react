import React from 'react';
import { Link, useParams } from 'react-router';
import { useSuspenseQueries } from '@tanstack/react-query';
import { apiQuery, pathFromUrl, useApi, useItem } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import DetailBanner from '../Components/DetailBanner';
import GameTextPanel from '../Components/GameTextPanel';
import ItemImage from '../Components/ItemImage';
import PokemonLinkGrid from '../Components/PokemonLinkGrid';
import {
  Loading,
  Page,
  Panel,
  Pill,
  Prose,
  buttonClass,
} from '../Components/ui';
import { baseGame } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import { cn } from '../Utils/cn';
import {
  compareVersionGroups,
  englishEffect,
  englishFlavorText,
  getDisplayName,
  itemName,
  versionGroupLabel,
} from '../Utils/text';
import type { Item, ItemCategory, Machine } from '../types/pokeapi';

// PokeAPI gives 0 for an item that can't be bought or sold
const hasPrice = (value: number | null): value is number =>
  value !== null && value > 0;

const priceText = (value: number | null, currency: string) =>
  !hasPrice(value)
    ? '—'
    : `${value.toLocaleString()}${currency === 'poke-dollar' ? '' : ` ${getDisplayName(currency)}`}`;

/** Buying and selling prices, with the selected game listed first. */
function Prices({ item, game }: { item: Item; game: string | null }) {
  const rows = [...item.prices]
    .filter((p) => hasPrice(p.purchase_price) || hasPrice(p.sell_price))
    .sort(
      (a, b) =>
        Number(b.version_group.name === game) -
          Number(a.version_group.name === game) ||
        compareVersionGroups(a.version_group.name, b.version_group.name)
    );
  if (!rows.length) return null;

  return (
    <Panel title="Prices" className="mb-4">
      <div className="overflow-x-auto">
        <table className="w-full t-small">
          <thead>
            <tr className="t-label text-pk-muted">
              <th className="text-left font-normal">Game</th>
              <th className="text-right font-normal">Buy</th>
              <th className="text-right font-normal">Sell</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.version_group.name}${row.currency.name}`}
                className={cn(
                  row.version_group.name === game && 'font-bold text-pk-navy'
                )}
              >
                <td>
                  <Link
                    to={`/game/${row.version_group.name}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {versionGroupLabel(row.version_group.name)}
                  </Link>
                </td>
                <td className="text-right">
                  {priceText(row.purchase_price, row.currency.name)}
                </td>
                <td className="text-right">
                  {priceText(row.sell_price, row.currency.name)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Machines({ item }: { item: Item }) {
  const machines = useSuspenseQueries({
    queries: item.machines.map(({ machine }) =>
      apiQuery<Machine>(pathFromUrl(machine.url))
    ),
  }).map((result) => result.data);

  return (
    <Panel title="Teaches, by game" className="mb-4">
      <ul className="grid gap-x-4 gap-y-0.5 t-small sm:grid-cols-2 lg:grid-cols-3">
        {[...machines]
          .sort((a, b) =>
            compareVersionGroups(a.version_group.name, b.version_group.name)
          )
          .map((machine) => (
            <li key={machine.id} className="flex justify-between gap-3">
              <Link
                to={`/game/${machine.version_group.name}`}
                className="underline-offset-2 hover:underline"
              >
                {versionGroupLabel(machine.version_group.name)}
              </Link>
              <Link
                to={`/move/${machine.move.name}`}
                className="font-bold text-pk-navy underline-offset-2 hover:underline"
              >
                {getDisplayName(machine.move.name)}
              </Link>
            </li>
          ))}
      </ul>
    </Panel>
  );
}

export default function ItemPage() {
  const { name: param = '' } = useParams();
  const item = useItem(param);
  const { name } = item; // the address may hold an id
  const title = itemName(item);
  useDocumentTitle(title);

  const effect = englishEffect(item.effect_entries);
  const { game: selected } = useSelection();
  const game = selected && baseGame(selected); // DLC has no prices of its own
  const description =
    effect?.effect ||
    effect?.short_effect ||
    englishFlavorText(item.flavor_text_entries).at(-1)?.flavor_text;
  const category = useApi<ItemCategory>(`item-category/${item.category.name}`);

  return (
    <Page>
      <DetailBanner
        back="/items"
        eyebrow={
          <Link
            to={`/items?category=${item.category.name}`}
            className="underline underline-offset-2"
          >
            {getDisplayName(item.category.name)}
          </Link>
        }
        badges={
          <Link
            to={`/guide/item-pocket/${category.pocket.name}`}
            className={buttonClass('secondary', 'sm')}
          >
            {getDisplayName(category.pocket.name)} pocket
          </Link>
        }
        title={title}
        subtitle={effect?.short_effect}
        media={
          <ItemImage
            name={name}
            className="size-20 rounded-xl border border-pk-line bg-white p-2 sm:size-28"
          />
        }
      />

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title="What it does">
          <Prose>{description || 'No description available.'}</Prose>
          <div className="mt-4 flex flex-wrap gap-2">
            {item.attributes.map((attribute) => (
              <Link
                key={attribute.name}
                to={`/guide/item-attribute/${attribute.name}`}
              >
                <Pill colour="#0a285f">{getDisplayName(attribute.name)}</Pill>
              </Link>
            ))}
            {item.fling_power !== null &&
              (item.fling_effect ? (
                <Link to={`/guide/item-fling-effect/${item.fling_effect.name}`}>
                  <Pill colour="#C22E28">Fling power {item.fling_power}</Pill>
                </Link>
              ) : (
                <Pill colour="#C22E28">Fling power {item.fling_power}</Pill>
              ))}
          </div>
        </Panel>
        <GameTextPanel entries={item.flavor_text_entries} />
      </div>

      {(item.prices?.length ?? 0) > 0 && <Prices item={item} game={game} />}

      {item.machines.length > 0 && (
        <React.Suspense fallback={<Loading className="h-24" />}>
          <Machines item={item} />
        </React.Suspense>
      )}

      {item.held_by_pokemon.length > 0 && (
        <Panel title={`Held by ${item.held_by_pokemon.length} wild Pokémon`}>
          <PokemonLinkGrid
            items={item.held_by_pokemon.map(({ pokemon }) => ({ pokemon }))}
          />
        </Panel>
      )}
    </Page>
  );
}
