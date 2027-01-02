import { use, useMemo } from 'react';
import { useGameIndex } from '../data/load';
import type { GameDesign } from '../theme/games';
import { useSelection } from '../Utils/selection';
import { gameLabel } from '../Utils/text';
import {
  AskScreen,
  ListScreen,
  MoveScreen,
  PlaceScreen,
  CompareScreen,
} from './common';
import { useFight } from '../Hooks/useFight';
import { WorldProvider, useWorld, type World } from './draw';
import { loadFamily, type Own } from './families';
import type { ScreenProps } from './Screen';
import './console.css';

function Battle({
  mon,
  fighters,
  Drawn,
}: Omit<Extract<ScreenProps, { name: 'battle' }>, 'name'> & {
  Drawn: Own['Battle'];
}) {
  const { game, up } = useWorld();
  const fight = useFight(mon, fighters, game, up);
  return (
    <>
      {/* the consoles set it in boxes of their own, some of it twice */}
      <p className="sr-only" aria-live="polite">
        {fight.says.join(' ')}
        {fight.used &&
          fight.left > 0 &&
          fight.left < 1 &&
          ` ${fight.foe.name} has ${Math.ceil(100 * fight.left)}% left.`}
      </p>
      <Drawn fight={fight} />
    </>
  );
}

function Drawn({ world, ...props }: ScreenProps & { world: World }) {
  const own = use(loadFamily(world.design.family));
  switch (props.name) {
    case 'dex':
      return <own.Dex mons={props.mons ?? world.game.roster} />;
    case 'list':
      return <ListScreen {...props} />;
    case 'entry':
      return <own.Entry mon={props.mon} />;
    case 'team':
      return <own.Team mons={props.mons} />;
    case 'battle':
      return (
        <Battle
          key={props.mon.id}
          mon={props.mon}
          fighters={props.fighters}
          Drawn={own.Battle}
        />
      );
    case 'place':
      return <PlaceScreen key={props.place.id} place={props.place} />;
    case 'move':
      return <MoveScreen key={props.move.id} move={props.move} />;
    case 'compare':
      return <CompareScreen mons={props.mons} />;
    case 'ask':
      return <AskScreen {...props} />;
  }
}

/** Up to the fourth generation the games shout. */
const LOUD = new Set(['gb', 'gbc', 'gba', 'ds']);
const shout = (words: string) => words.toUpperCase().replaceAll('É', 'é');

export default function Console({
  design,
  ...props
}: ScreenProps & { design: GameDesign }) {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const label = gameLabel(selected);
  const empty =
    (props.name === 'dex' && props.empty) || 'Nothing by that name.';
  const world = useMemo(
    (): World => ({
      game,
      selected,
      design,
      label,
      up: LOUD.has(design.family) ? shout : (words) => words,
      empty,
    }),
    [game, selected, design, label, empty]
  );
  return (
    <section
      aria-label={`On the ${design.console}`}
      className={`console family-${design.family} game-${selected ?? 'any'}`}
    >
      <WorldProvider value={world}>
        <Drawn {...props} world={world} />
      </WorldProvider>
    </section>
  );
}
