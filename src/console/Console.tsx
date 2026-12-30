import { use, useMemo } from 'react';
import { useCaught } from '../Components/kit';
import { useGameIndex } from '../data/load';
import type { GameDesign } from '../theme/games';
import { useSelection } from '../Utils/selection';
import { versionGroupLabel } from '../Utils/text';
import {
  AskScreen,
  Box,
  Journey,
  MoveScreen,
  PlaceScreen,
  PocketScreen,
} from './common';
import { WorldProvider, type World } from './draw';
import { useFight } from './facts';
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
  return <Drawn fight={useFight(mon, fighters)} />;
}

function Drawn({ world, ...props }: ScreenProps & { world: World }) {
  const own = use(loadFamily(world.design.family));
  switch (props.name) {
    case 'dex':
      return <own.Dex mons={props.mons ?? world.game.roster} />;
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
    case 'journey':
      return <Journey />;
    case 'box':
      return <Box />;
    case 'place':
      return <PlaceScreen key={props.place.id} place={props.place} />;
    case 'move':
      return <MoveScreen key={props.move.id} move={props.move} />;
    case 'pocket':
      return <PocketScreen mons={props.mons} />;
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
  const caught = useCaught();
  const label = selected ? versionGroupLabel(selected) : 'Every game';
  const world = useMemo(
    (): World => ({
      game,
      selected,
      design,
      label,
      caught,
      up: LOUD.has(design.family) ? shout : (words) => words,
    }),
    // a set made afresh each time holds the same Pokémon while its size stays
    [game, selected, design, label, caught.size]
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
