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
  /** Uses a move, to see what is left of the other */
  attack: (index: number) => void;
  /** One was used, and what came of it is being told */
  used: boolean;
  /** Goes back to choosing */
  again: () => void;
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
  const { learnsets, missing } = useLearnsets(selected);
  const [turn, setTurn] = useState({ who: 0, at: 0, used: false });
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
  const known = hit && !hit.fixed;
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
  return {
    foe,
    me: fighter?.mon,
    hits,
    hit,
    at,
    who,
    send: (index) =>
      index !== who && setTurn({ who: index, at: 0, used: false }),
    point: (index) =>
      index !== at && setTurn({ ...turn, at: index, used: false }),
    swap:
      fighters.length > 1
        ? () => setTurn({ who: who + 1, at: 0, used: false })
        : undefined,
    attack: (index) => setTurn({ ...turn, at: index, used: true }),
    used: turn.used && Boolean(hit),
    again: () => setTurn({ ...turn, used: false }),
    left: turn.used && known ? 1 - (hit.low + hit.high) / 200 : 1,
    none: !fighter
      ? 'Start a team to see who could win.'
      : learnsets || fighter.moves?.length
        ? 'It has no attack to use.'
        : !selected
          ? 'Choose a game to see its attacks.'
          : missing
            ? 'Nobody has recorded its moves.'
            : 'Looking…',
    says: !fighter
      ? [`Wild ${up(foe.name)} appeared!`, 'Your team is empty.']
      : !hit
        ? ['What will', `${name} do?`]
        : turn.used
          ? [`${name} used ${hit.move.name}!`, effect]
          : ['What will', `${name} do?`],
  };
}
