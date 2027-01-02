import { useMemo, useState } from 'react';
import { answerTo, percentOf, type Hit } from '../data/battle';
import type { GameIndex, Mon } from '../data/decode';
import { useLearnsets } from '../data/load';
import { useSelection } from '../Utils/selection';

/** A battle to try out, the same on every console and without one. */
export interface Fight {
  foe: Mon;
  me: Mon | undefined;
  /** Its four best attacks, the best first */
  hits: Hit[];
  /** The one the cursor is on */
  hit: Hit | undefined;
  at: number;
  /** Which of those who could answer is out */
  who: number;
  send: (index: number) => void;
  point: (index: number) => void;
  /** Sends out the next that could answer */
  swap: (() => void) | undefined;
  /** Uses a move: what it takes adds up until the other faints */
  attack: (index: number) => void;
  /** One was used, and what came of it is being told */
  used: boolean;
  /** Goes back to choosing, against a fresh one if it fainted */
  again: () => void;
  /** From full health, once any has gone */
  restart: (() => void) | undefined;
  /** Where to go for someone to send in */
  next: { to: string; label: string };
  /** Health left on the other side, 0 to 1 */
  left: number;
  /** Why there is no attack to choose */
  none: string;
  /** What the game would say */
  says: [string, string];
}

export function useFight(
  foe: Mon,
  fighters: { mon: Mon; moves?: string[] }[],
  game: GameIndex,
  /** As the telling writes names */
  up: (name: string) => string = (name) => name
): Fight {
  const { game: selected } = useSelection();
  const { learnsets, missing, failed } = useLearnsets(selected);
  // who could stand in for a team takes the moves to work out
  const working = !learnsets && !missing;
  const fresh = { used: false, dealt: 0 };
  const [turn, setTurn] = useState({ who: 0, at: 0, ...fresh });
  const over = turn.dealt >= 1;
  const who = turn.who % (fighters.length || 1);
  const fighter = fighters[who] as (typeof fighters)[number] | undefined;
  const hits = useMemo(
    () =>
      fighter
        ? answerTo(game, fighter.mon, foe, {
            moves: fighter.moves,
            learnset: learnsets?.get(fighter.mon.id),
          })
            // of attacks it only might know, one of each type says more
            .filter(
              ({ move }, index, all) =>
                fighter.moves?.length ||
                all.findIndex((other) => other.move.type === move.type) ===
                  index
            )
            .slice(0, 4)
        : [],
    [game, fighter, foe, learnsets]
  );
  const at = Math.min(turn.at, Math.max(0, hits.length - 1));
  const hit = hits[at] as Hit | undefined;
  const name = fighter ? up(fighter.mon.name) : '';
  // of a set amount, only whether it does anything matters
  const effect =
    !hit || hit.fixed === 'set'
      ? ''
      : hit.effect > 1
        ? "It's super effective!"
        : !hit.effect
          ? `It doesn't affect ${up(foe.name)}.`
          : hit.effect < 1
            ? "It's not very effective."
            : hit.fixed
              ? ''
              : `It takes ${percentOf(hit)}.`;
  const choosing = { used: false, dealt: over ? 0 : turn.dealt };
  return {
    foe,
    me: fighter?.mon,
    hits,
    hit,
    at,
    who,
    send: (index) =>
      index !== who && setTurn({ who: index, at: 0, ...choosing }),
    point: (index) =>
      index !== at && setTurn({ ...turn, at: index, ...choosing }),
    swap:
      fighters.length > 1
        ? () => setTurn({ who: who + 1, at: 0, ...choosing })
        : undefined,
    attack: (index) => {
      if (over) return setTurn({ ...turn, at: index, ...fresh });
      const one = hits[index] as Hit | undefined;
      const takes = one && !one.fixed ? (one.low + one.high) / 200 : 0;
      setTurn({ ...turn, at: index, used: true, dealt: turn.dealt + takes });
    },
    used: turn.used && Boolean(hit),
    again: () => setTurn({ ...turn, ...choosing }),
    restart: turn.dealt ? () => setTurn({ ...turn, ...fresh }) : undefined,
    next: selected
      ? { to: '/team', label: 'Your team' }
      : { to: '/games', label: 'Choose a game' },
    left: Math.max(0, 1 - turn.dealt),
    none: !fighter
      ? working
        ? 'Looking…'
        : selected
          ? 'Start a team to see who could win.'
          : 'Choose a game to see who could win.'
      : learnsets || fighter.moves?.length
        ? 'It has no attack to use.'
        : !selected
          ? 'Choose a game to see its attacks.'
          : failed
            ? 'Its moves could not be loaded.'
            : missing
              ? 'Nobody has recorded its moves.'
              : 'Looking…',
    says: !fighter
      ? [
          `Wild ${up(foe.name)} appeared!`,
          working
            ? ''
            : selected
              ? 'Your team is empty.'
              : 'Choose a game to fight it.',
        ]
      : !hit
        ? ['What will', `${name} do?`]
        : turn.used
          ? [
              `${name} used ${hit.move.name}!`,
              over ? `${up(foe.name)} fainted!` : effect,
            ]
          : ['What will', `${name} do?`],
  };
}
