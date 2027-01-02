import { battleStats, percentOf, type Hit } from '../data/battle';
import type { GameIndex, Mon } from '../data/decode';
import { useFight } from '../Hooks/useFight';
import { cn } from '../Utils/cn';
import { Art, Meter, TypeDot, typeStyle } from './kit';
import { Backdrop } from './Backdrop';
import Link from './Link';
import PokemonSprite from './PokemonSprite';
import TypeBadge from './TypeBadge';
import { buttonClass } from './ui';

/** How much of the other's health a hit takes, in words. */
export const shareOf = (hit: Hit) =>
  hit.fixed
    ? hit.fixed === 'set'
      ? 'a set amount'
      : 'a varying amount'
    : percentOf(hit);

const VERDICT: Record<number, string> = {
  0: 'No effect',
  0.25: 'Not very effective',
  0.5: 'Not very effective',
  1: 'Effective',
  2: 'Super effective',
  4: 'Extremely effective',
};

const Health = ({ hp, left = 1 }: { hp: number; left?: number }) => {
  const share = Math.max(0, left);
  return (
    <div className="mt-4 max-w-72 rounded-row bg-surface px-4 py-3 text-ink max-[22.5rem]:px-3">
      <p className="flex justify-between gap-3 t-small whitespace-nowrap max-[22.5rem]:gap-2 max-[22.5rem]:t-label">
        <span>
          <span className="max-[22.5rem]:hidden">Level</span>
          <span className="min-[22.5rem]:hidden">Lv.</span> 50
        </span>
        <span className="font-bold">
          {Math.round(hp * share)} / {hp}
          <span className="max-[22.5rem]:hidden"> HP</span>
        </span>
      </p>
      <Meter
        share={share}
        className="mt-2 h-3"
        fill={cn(
          'motion-safe:transition-[width] motion-safe:duration-700',
          share < 0.2
            ? 'bg-danger'
            : share <= 0.5
              ? 'bg-accent-text'
              : 'bg-good'
        )}
      />
    </div>
  );
};

/** One of the two, with room for a long name above its picture. */
const Side = ({
  mon,
  hp,
  left,
  lead,
  as: Name,
  place,
  className,
}: {
  mon: Mon;
  hp: number;
  left?: number;
  lead: string;
  as: 'h1' | 'h2';
  /** The type whose kind of place this is */
  place: string;
  className: string;
}) => (
  <section
    style={typeStyle(mon.types[0])}
    className={cn(
      'relative isolate overflow-hidden rounded-frame p-6 pr-0 sm:p-8',
      className
    )}
  >
    {/* fades out before it reaches the words */}
    <Backdrop
      type={place}
      w={560}
      h={380}
      horizon={200}
      stands={[{ x: 430, y: 334, r: 128 }]}
      c="absolute right-0 bottom-0 -z-10 h-full w-auto max-w-none mask-[radial-gradient(62%_70%_at_92%_92%,#000_50%,#0000)] sm:mask-[radial-gradient(70%_90%_at_92%_88%,#000_52%,#0000)]"
    />
    <p className="t-body">{lead}</p>
    <Name className="mt-1 pr-6 t-h1 text-balance break-words">{mon.name}</Name>
    <div className="flex items-end justify-between gap-2 sm:pr-2">
      <div className="min-w-0 flex-1 self-start">
        <div className="mt-3 flex flex-wrap gap-2">
          {mon.types.map((type) => (
            <TypeBadge key={type} name={type} />
          ))}
        </div>
        <Health hp={hp} left={left} />
      </div>
      <Art
        mon={mon}
        lazy={false}
        className="-mr-2 -mb-6 size-32 shrink-0 sm:-mt-10 sm:-mb-8 sm:size-52"
      />
    </div>
  </section>
);

/**
 * A battle to try out: what the consoles draw in the game look, for the look
 * that has no console. Choose who to send in, use a move, and see what's left.
 */
export default function Arena({
  game,
  foe,
  fighters,
  lead,
  waiting,
}: {
  game: GameIndex;
  foe: Mon;
  /** Who could answer, the best first */
  fighters: { mon: Mon; moves?: string[] }[];
  /** What to say above the first of them */
  lead: string;
  /** Their moves are still on the way */
  waiting: boolean;
}) {
  const fight = useFight(foe, fighters, game);
  const { me, hits, at, who, used, left, says, restart } = fight;
  const hpOf = (mon: Mon) => battleStats(mon.stats, game.generation)[0];

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Side
        mon={foe}
        hp={hpOf(foe)}
        left={left}
        lead="You are facing"
        as="h1"
        place={foe.types[0]}
        className="on-colour bg-(--type-deep) text-white"
      />
      {me && (
        <Side
          mon={me}
          hp={hpOf(me)}
          lead={who ? 'Or send in' : lead}
          as="h2"
          place={foe.types[0]}
          className="type-tile"
        />
      )}
      {me && (
        <section
          aria-label="Your turn"
          className="grid gap-5 frame p-4 sm:p-6 lg:col-span-2"
        >
          <p
            className="flex min-h-[2lh] items-center t-h3 sm:min-h-[1lh]"
            aria-live="polite"
          >
            <span>
              {says.join(' ')}
              {used &&
                left < 1 &&
                left > 0 &&
                ` ${foe.name} has ${Math.ceil(100 * left)}% left.`}
            </span>
          </p>
          {hits.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {hits.map((hit, index) => {
                const on = used && index === at;
                return (
                  <li key={hit.move.id}>
                    <button
                      type="button"
                      onClick={() => fight.attack(index)}
                      style={typeStyle(hit.move.type)}
                      className={cn(
                        'type-tile flex h-full min-h-20 w-full items-center gap-3 rounded-row px-4 py-3 text-left transition ring-inset hover:brightness-105',
                        on && 'ring-3 ring-ink'
                      )}
                    >
                      <TypeDot type={hit.move.type} className="size-4" />
                      <span className="min-w-0 flex-1">
                        <span className="block t-h3 break-words">
                          {hit.move.name}
                        </span>
                        <span className="block t-small">
                          {hit.fixed
                            ? `Takes ${shareOf(hit)}`
                            : `${VERDICT[hit.effect]}, ${shareOf(hit)}`}
                        </span>
                      </span>
                      <span className="t-small font-bold whitespace-nowrap">
                        PP {hit.move.pp}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="t-body text-muted">
              {waiting ? 'Working out its moves…' : fight.none}
            </p>
          )}
          {fighters.length > 1 && (
            <div>
              <h3 className="mb-2 t-small text-muted">Send in</h3>
              <ul className="flex flex-wrap gap-2">
                {fighters.map(({ mon }, index) => (
                  <li key={mon.form}>
                    <button
                      type="button"
                      aria-label={mon.name}
                      data-tip={mon.name}
                      aria-pressed={index === who}
                      onClick={() => fight.send(index)}
                      className={cn(
                        'flex size-16 items-center justify-center row row-hover transition',
                        index === who && 'ring-3 ring-ink ring-inset'
                      )}
                    >
                      <PokemonSprite id={mon.form} className="size-14" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              // stays in place, so that the focus does
              aria-disabled={!restart}
              onClick={restart}
              className={buttonClass(
                'primary',
                'md',
                'aria-disabled:cursor-default aria-disabled:opacity-50'
              )}
            >
              Start again
            </button>
            <Link to="/battle" className={buttonClass('secondary', 'md')}>
              Change opponent
            </Link>
            <Link to="/team" className={buttonClass('secondary', 'md')}>
              Your team
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
