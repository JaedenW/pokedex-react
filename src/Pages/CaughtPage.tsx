import React from 'react';
import type { GameIndex, Mon } from '../data/decode';
import { useGameIndex } from '../data/load';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useUrlFilters } from '../Hooks/useUrlFilters';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { versionGroupLabel } from '../Utils/text';
import Link from '../Components/Link';
import {
  Art,
  Heading,
  typeStyle,
  useCatch,
  useCaught,
} from '../Components/kit';
import PokemonSprite from '../Components/PokemonSprite';
import { EmptyState, Page, buttonClass } from '../Components/ui';
import Screen, { useDrawn } from '../console/Screen';

const Slot = React.memo(function Slot({
  mon,
  has,
  onToggle,
  onShow,
}: {
  mon: Mon;
  has: boolean;
  onToggle: (mon: Mon, on: boolean) => void;
  onShow: (mon: Mon) => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={has}
        aria-label={mon.name}
        title={mon.name}
        onClick={() => onToggle(mon, !has)}
        onFocus={() => onShow(mon)}
        onPointerEnter={() => onShow(mon)}
        className={cn(
          'flex aspect-square w-full items-center justify-center rounded-row transition-colors',
          has ? 'bg-accent/25' : 'hover:bg-sunken'
        )}
      >
        <PokemonSprite
          id={mon.form}
          className={cn('size-[92%]', !has && 'uncaught')}
        />
      </button>
    </li>
  );
});

function whereFrom(game: GameIndex, mon: Mon) {
  const places = game.places.filter((place) => place.mons.includes(mon));
  if (places.length) {
    const [first, ...rest] = places;
    return {
      text: `Lives at ${first.name}${rest.length ? ` and ${rest.length} other place${rest.length > 1 ? 's' : ''}` : ''}.`,
      place: first,
    };
  }
  const from = game.mon.get(mon.from);
  if (from) return { text: `Evolves from ${from.name}.` };
  return {
    text: game.places.length
      ? 'Not found in the wild.'
      : 'Nobody has recorded where it lives in this game.',
  };
}

export default function CaughtPage() {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const caught = useCaught();
  const drawn = useDrawn();
  const mark = useCatch();
  const { params, setParam } = useUrlFilters();
  const missingOnly = params.get('show') === 'missing';
  const [shown, setShown] = React.useState<Mon>();
  useDocumentTitle('What you have caught');

  const { roster } = game;
  const have = roster.filter((mon) => caught.has(mon.id)).length;
  // one just caught keeps its place until the list is asked for again, so the
  // next tap lands where it was meant to
  const [kept, setKept] = React.useState<Set<number>>(new Set());
  const listed = missingOnly
    ? roster.filter((mon) => !caught.has(mon.id) || kept.has(mon.id))
    : roster;
  const mon =
    shown && game.mon.has(shown.id)
      ? shown
      : (listed.find((m) => !caught.has(m.id)) ?? listed[0]);

  const markRef = React.useRef(mark);
  React.useEffect(() => {
    markRef.current = mark;
  });
  const toggle = React.useCallback((which: Mon, on: boolean) => {
    if (on) setKept((ids) => new Set(ids).add(which.id));
    markRef.current([which], on);
    setShown(which);
  }, []);

  if (!selected) {
    return (
      <Page>
        <EmptyState title="Choose a game first">
          What you catch is kept for each game on its own.
          <span className="mt-4 block">
            <Link to="/games" className={buttonClass('primary', 'md')}>
              Choose a game
            </Link>
          </span>
        </EmptyState>
      </Page>
    );
  }
  const from = mon && whereFrom(game, mon);
  const has = Boolean(mon && caught.has(mon.id));

  return (
    <Page wide>
      <Screen name="box" />
      <Heading
        as="h1"
        title={`${have} of ${roster.length}`}
        note={`Tap a Pokémon to mark it caught in ${versionGroupLabel(selected)}. Kept on this device.`}
        action={
          <div className="flex gap-2" role="group" aria-label="Show">
            {(['', 'missing'] as const).map((show) => (
              <button
                key={show}
                type="button"
                aria-pressed={missingOnly === (show === 'missing')}
                onClick={() => {
                  setKept(new Set());
                  setParam('show', show || null);
                }}
                className={buttonClass(
                  missingOnly === (show === 'missing')
                    ? 'primary'
                    : 'secondary',
                  'md'
                )}
              >
                {show ? 'Missing' : 'Everything'}
              </button>
            ))}
          </div>
        }
      />
      <div
        className={cn(
          'mt-6 grid items-start gap-8',
          !drawn && 'lg:grid-cols-[minmax(0,1fr)_20rem]'
        )}
      >
        {listed.length ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-1">
            {listed.map((m) => (
              <Slot
                key={m.id}
                mon={m}
                has={caught.has(m.id)}
                onToggle={toggle}
                onShow={setShown}
              />
            ))}
          </ul>
        ) : (
          <EmptyState title="Nothing is missing">
            You have caught every Pokémon in this Pokédex.
          </EmptyState>
        )}
        {mon && from && !drawn && (
          <aside
            aria-label={mon.name}
            style={typeStyle(mon.types[0])}
            className="type-tile rounded-frame p-6 max-lg:hidden lg:sticky lg:top-6"
          >
            <p className="t-small">No. {mon.number || mon.id}</p>
            <h2 className="mt-1 t-h1 break-words">{mon.name}</h2>
            <div className="my-2 flex justify-center">
              <Art mon={mon} className="size-48" />
            </div>
            <p className="t-body">{from.text}</p>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={() => toggle(mon, !has)}
                className={buttonClass('primary', 'md')}
              >
                {has ? 'Not caught after all' : 'Mark as caught'}
              </button>
              {from.place && (
                <Link
                  to={`/location/${from.place.slug}`}
                  className={buttonClass('secondary', 'md')}
                >
                  Show me where
                </Link>
              )}
              <Link
                to={`/pokemon/${mon.slug}`}
                className={buttonClass('secondary', 'md')}
              >
                Open its page
              </Link>
            </div>
          </aside>
        )}
      </div>
    </Page>
  );
}
