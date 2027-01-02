import type React from 'react';
import { useState } from 'react';
import { percentOf } from '../data/battle';
import type { Mon } from '../data/decode';
import { getDisplayName } from '../Utils/text';
import { Backdrop } from '../Components/Backdrop';
import {
  BackKey,
  B,
  Chip,
  Glass,
  Hp,
  K,
  Name,
  P,
  Sprite,
  T,
  colourOf,
  useCursor,
  useWorld,
  Says,
} from './draw';
import {
  AMOUNT,
  levelled,
  placeOf,
  useEntry,
  warning,
  weaknesses,
  type Fight,
} from './facts';

/** Black and White: two 256 by 192 screens, black bars and slanted white. */
const W = 256;
const H = 192;

const Top = ({ left, right }: { left: string; right?: string }) => (
  <B x={0} y={0} w={W} h={18} c="nbar">
    <T x={8} y={0} c="w">
      {left}
    </T>
    <T r={8} y={0} c="w">
      {right}
    </T>
  </B>
);
const Foot = ({
  back,
  children,
}: {
  back?: string;
  children?: React.ReactNode;
}) => (
  <B x={0} y={168} w={W} h={24} c="nbar">
    {children}
    {back && (
      <BackKey to={back} x={224} y={1} w={28} h={21} c="nbk" label="Back">
        ↩
      </BackKey>
    )}
  </B>
);

export function Dex({ mons }: { mons: Mon[] }) {
  const { empty, game, label } = useWorld();
  const cursor = useCursor(mons, 5, 0);
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={H} c="bw">
        <Top left="Pokédex" right={label} />
        <B x={0} y={24} w={122} h={136} c="nstr" />
        {mon && <Sprite mon={mon} x={62} y={146} />}
        {cursor.rows.map(({ item, index }, k) => (
          <K
            key={item.id}
            row={index}
            to={`/pokemon/${item.slug}`}
            onPoint={() => cursor.point(index)}
            x={128}
            y={24 + k * 28}
            w={126}
            h={26}
            c={index === cursor.at ? 'nrw on' : 'nrw'}
          >
            <span className="cut">{item.name}</span>
          </K>
        ))}
        {!mons.length && (
          <P x={136} y={30} w={112}>
            {empty}
          </P>
        )}
        <Foot>
          <T x={8} y={3} c="w">
            Listed {game.roster.length}
          </T>
          <T r={8} y={3} c="w">
            Shown {mons.length}
          </T>
        </Foot>
      </Glass>
      <Data mon={mon} />
    </div>
  );
}

function Data({ mon }: { mon: Mon | undefined }) {
  const { game } = useWorld();
  const entry = useEntry(mon);
  const place = mon && placeOf(game, mon);
  if (!mon)
    return (
      <Glass w={W} h={H} c="bw">
        <Top left="Pokédex" />
        <Foot back="/games" />
      </Glass>
    );
  return (
    <Glass w={W} h={H} c="bw">
      <Top left={mon.name} right={entry.kind && `${entry.kind} Pokémon`} />
      {mon.types.map((type, i) => (
        <Chip key={type} type={type} x={10 + i * 56} y={24} w={52} h={15} />
      ))}
      <T r={10} y={22}>
        {entry.height && `${entry.height}, ${entry.weight}`}
      </T>
      <B x={6} y={44} w={244} h={62} c="npn">
        <P x={8} y={3} w={226} lines={4} c="sm">
          {entry.text}
        </P>
      </B>
      <K to={`/pokemon/${mon.slug}`} x={6} y={110} w={120} h={26} c="nbt on">
        Info
      </K>
      <K
        to={
          place
            ? `/location/${place.slug}`
            : `/pokemon/${mon.slug}?tab=locations`
        }
        x={130}
        y={110}
        w={120}
        h={26}
        c="nbt"
      >
        Area
      </K>
      <K to={`/battle/${mon.slug}`} x={6} y={139} w={120} h={26} c="nbt">
        Battle
      </K>
      <K
        to={`/dex?kind=moves&learner=${mon.slug}`}
        x={130}
        y={139}
        w={120}
        h={26}
        c="nbt"
      >
        Moves
      </K>
      <Foot back="/dex" />
    </Glass>
  );
}

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

function Status({ mon }: { mon: Mon }) {
  const { game } = useWorld();
  const [worst] = weaknesses(game, mon);
  return (
    <Glass w={W} h={H} c="bw">
      <Top left="Pokémon" right={`No. ${mon.number || mon.id}`} />
      <B x={8} y={24} w={240} h={140} c="npn">
        <Name x={10} y={5} w={98}>
          {mon.name}
        </Name>
        <T x={112} y={5}>
          Lv. {levelled(game, mon).level}
        </T>
        {mon.types.map((type, i) => (
          <Chip key={type} type={type} x={180} y={8 + i * 17} w={52} h={15} />
        ))}
        <Sprite mon={mon} x={186} y={130} />
        {STATS.map((name, i) => (
          <span key={name}>
            <T x={10} y={26 + i * 17.5}>
              {name}
            </T>
            <T r={142} y={26 + i * 17.5}>
              {mon.stats[i]}
            </T>
          </span>
        ))}
      </B>
      <Foot>
        <T x={8} y={3} w={120} c="w cut">
          {mon.abilities[0]?.name ?? ''}
        </T>
        <T r={8} y={3} c="w">
          {worst
            ? `${getDisplayName(worst.type)}: ${worst.by}×`
            : 'No weakness'}
        </T>
      </Foot>
    </Glass>
  );
}

export const Entry = ({ mon }: { mon: Mon }) => (
  <div className="console-duo">
    <Status mon={mon} />
    <Data mon={mon} />
  </div>
);

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  return (
    <div className="console-duo">
      {mon ? (
        <Status mon={mon} />
      ) : (
        <Glass w={W} h={H} c="bw">
          <Top left="Pokémon" />
          <P x={16} y={40} w={220}>
            Nobody is with you yet.
          </P>
          <Foot />
        </Glass>
      )}
      <Glass w={W} h={H} c="bw bwt">
        {Array.from({ length: 6 }, (_, k) => {
          const one = mons[k] as Mon | undefined;
          const spot = {
            x: 2 + (k % 2) * 127,
            y: 4 + (k >> 1) * 50 + (k % 2) * 6,
            w: 125,
            h: 46,
          };
          if (!one) return <B key={k} {...spot} c="nps none" />;
          const { level, hp } = levelled(game, one);
          return (
            <K
              key={one.form}
              row={k}
              to={`/pokemon/${one.slug}`}
              onPoint={() => setAt(k)}
              {...spot}
              c={k === at ? 'nps on' : 'nps'}
            >
              <Sprite mon={one} view="icon" x={20} y={38} z={40} />
              <Name x={41} y={2} w={76}>
                {one.name}
              </Name>
              <Hp x={42} y={21} w={74} h={6} />
              <T x={41} y={27}>
                Lv. {level}
              </T>
              <T r={7} y={27}>
                {hp}
              </T>
            </K>
          );
        })}
        <Foot back="/dex">
          <K
            to={mons.length ? '/battle' : '/dex'}
            x={4}
            y={1}
            w={216}
            h={21}
            c="w cut"
          >
            {mons.length ? warning(game, mons) : 'Open the Dex to find some.'}
          </K>
        </Foot>
      </Glass>
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  const { game } = useWorld();
  const { foe, me, hits, hit, at, left, says, used } = fight;
  const mine = me && levelled(game, me);
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="bw">
        <Backdrop
          type={foe.types[0]}
          w={W}
          h={H}
          horizon={74}
          stands={[
            { x: 194, y: 96, r: 58 },
            { x: 62, y: 176, r: 82 },
          ]}
          shades={24}
        />
        <Sprite mon={foe} x={194} y={102} />
        {me && <Sprite mon={me} view="back" x={64} y={184} z={116} />}
        <B x={0} y={20} w={128} h={28} c="nhp">
          <Name x={8} y={0} w={70} size={15} c="w">
            {foe.name}
          </Name>
          <T r={14} y={0} c="w">
            Lv.50
          </T>
          <Hp x={34} y={18} w={78} h={5} share={left} />
        </B>
        {me && mine && (
          <B x={128} y={118} w={128} h={40} c="nhp me">
            <Name x={16} y={0} w={70} size={15} c="w">
              {me.name}
            </Name>
            <T r={6} y={0} c="w">
              Lv.{mine.level}
            </T>
            <Hp x={42} y={18} w={78} h={5} />
            <T r={8} y={23} c="w">
              {mine.hp}/{mine.hp}
            </T>
          </B>
        )}
        <B x={0} y={used ? 156 : 166} w={W} h={used ? 36 : 26} c="nbar">
          {used ? (
            <B x={10} y={1} w={238} c="w">
              <Says lines={says} w={238} />
            </B>
          ) : (
            <Name x={10} y={4} w={238} c="w">
              {says.join(' ')}
            </Name>
          )}
        </B>
      </Glass>
      <Glass w={W} h={H} c="bw bwt">
        <T x={8} y={1} c="w">
          {!hit
            ? fight.none
            : hit.fixed
              ? `Takes ${AMOUNT[hit.fixed]}`
              : `${hit.move.name} takes ${percentOf(hit)}`}
        </T>
        {hits.map(({ move }, k) => (
          <K
            key={move.id}
            row={k}
            pressed={k === at}
            onPress={() => fight.attack(k)}
            onPoint={() => fight.point(k)}
            x={4 + (k % 2) * 126}
            y={20 + (k >> 1) * 64}
            w={122}
            h={58}
            c={k === at ? 'nmv on' : 'nmv'}
            s={{ ['--c' as string]: colourOf(move.type) }}
          >
            <T x={0} y={6} w={120} c="w mid-text cut">
              {move.name}
            </T>
            <Chip type={move.type} c="chp ln" x={8} y={34} w={50} h={14} />
            <T r={8} y={32} c="w">
              {move.pp}/{move.pp}
            </T>
          </K>
        ))}
        <B x={0} y={152} w={W} h={40} c="nbar">
          {fight.swap ? (
            <K onPress={fight.swap} x={6} y={5} w={150} h={29} c="nbt">
              Send in another
            </K>
          ) : (
            <K to={fight.next.to} x={6} y={5} w={150} h={29} c="nbt">
              {fight.next.label}
            </K>
          )}
          <BackKey to="/battle" x={166} y={5} w={84} h={29} c="nbt">
            Back
          </BackKey>
        </B>
      </Glass>
    </div>
  );
}
