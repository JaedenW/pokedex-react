import React from 'react';
import type { GameIndex } from '../data/decode';
import { cn } from '../Utils/cn';
import { getDisplayName } from '../Utils/text';
import { typeColours } from '../Utils/typeColours';
import Link from './Link';
import { TypeIcon } from './TypeBadge';
import { Chip } from './ui';
import TypeBadge from './TypeBadge';

const CELL: Record<number, { text: string; tone: string }> = {
  2: { text: '2', tone: 'bg-[#1c7a40] text-white' },
  0.5: { text: '½', tone: 'bg-[#c2362f] text-white' },
  0: { text: '0', tone: 'bg-ink text-surface' },
};
const KEY = [
  ['2', 'bg-[#1c7a40] text-white', 'super effective'],
  ['½', 'bg-[#c2362f] text-white', 'not very effective'],
  ['0', 'bg-ink text-surface', 'no effect'],
];

/** What hits one or two types, and how hard. */
export function Matchups({
  game,
  types,
}: {
  game: GameIndex;
  types: string[];
}) {
  const groups = [4, 2, 0.5, 0.25, 0].flatMap((effect) => {
    const those = game.types.filter((t) => game.effect(t, types) === effect);
    return those.length ? [{ effect, those }] : [];
  });
  const label: Record<number, string> = {
    4: '4× damage',
    2: '2× damage',
    0.5: '½ damage',
    0.25: '¼ damage',
    0: 'No effect',
  };
  return (
    <dl className="grid gap-3">
      {groups.map(({ effect, those }) => (
        <div
          key={effect}
          className="grid grid-cols-[6.5rem_1fr] items-baseline gap-2"
        >
          <dt className="t-small text-muted">{label[effect]}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {those.map((type) => (
              <TypeBadge key={type} name={type} size="sm" />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Every type against every other, as they are in the game. */
export default function TypeChart({ game }: { game: GameIndex }) {
  const [focus, setFocus] = React.useState<[string?, string?]>([]);
  const [picked, setPicked] = React.useState(['water', 'flying']);
  const both = picked.filter((type) => game.types.includes(type));

  const head = (type: string, on: boolean, scope: 'row' | 'col') => (
    <th
      key={type}
      scope={scope}
      className={cn(
        'p-1.5',
        scope === 'row' ? 'sticky left-0 z-10' : 'sticky top-0 z-10',
        on ? 'bg-accent' : 'bg-surface'
      )}
    >
      <Link
        to={`/type/${type}`}
        aria-label={getDisplayName(type)}
        className="flex justify-center"
      >
        <TypeIcon name={type} className="size-8" />
      </Link>
    </th>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <section>
        <h2 className="mb-1.5 t-h2">What hits it hardest</h2>
        <p className="mb-4 t-body text-muted">
          Pick the one or two types a Pokémon has.
        </p>
        <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2">
          {game.types.map((type) => (
            <Chip
              key={type}
              active={both.includes(type)}
              colour={typeColours[type]}
              className="justify-center px-2!"
              onClick={() =>
                setPicked(
                  both.includes(type)
                    ? both.filter((t) => t !== type)
                    : [...both, type].slice(-2)
                )
              }
            >
              {getDisplayName(type)}
            </Chip>
          ))}
        </div>
        {both.length > 0 && <Matchups game={game} types={both} />}
      </section>
      <section>
        <h2 className="mb-4 t-h2">Every type against every other</h2>
        <div
          className="max-h-[75vh] overflow-auto row"
          onMouseLeave={() => setFocus([])}
          // a table wider than its box has to be scrollable from the keyboard
          tabIndex={0}
          role="region"
          aria-label="Type chart"
        >
          <table className="w-full border-separate border-spacing-0 text-center">
            <thead>
              <tr>
                <th className="sticky top-0 left-0 z-20 bg-surface p-1.5 t-label leading-tight whitespace-nowrap text-muted">
                  Attack ↓<br />
                  Defend →
                </th>
                {game.types.map((type) => head(type, focus[1] === type, 'col'))}
              </tr>
            </thead>
            <tbody>
              {game.types.map((attacker) => (
                <tr key={attacker}>
                  {head(attacker, focus[0] === attacker, 'row')}
                  {game.types.map((defender) => {
                    const cell = CELL[game.effect(attacker, [defender])];
                    const near = focus[0] === attacker || focus[1] === defender;
                    return (
                      <td
                        key={defender}
                        onMouseEnter={() => setFocus([attacker, defender])}
                        data-tip={`${getDisplayName(attacker)} against ${getDisplayName(defender)}`}
                        className={cn(
                          'h-10 min-w-10 border border-surface t-body font-bold',
                          cell?.tone ?? (near ? 'bg-accent/30' : 'bg-surface')
                        )}
                      >
                        {cell?.text}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 t-small text-muted">
          {KEY.map(([text, tone, means]) => (
            <span key={text}>
              <b className={cn('rounded px-2', tone)}>{text}</b> {means}
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
