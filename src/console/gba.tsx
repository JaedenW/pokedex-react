import { useState } from 'react';
import { percentOf } from '../data/battle';
import type { Mon } from '../data/decode';
import { useMedia } from '../Hooks/useMedia';
import { Backdrop } from '../Components/Backdrop';
import {
  Arrow,
  B,
  Glass,
  Hp,
  K,
  Name,
  P,
  Sprite,
  T,
  fitted,
  longestOf,
  number,
  useCursor,
  useWorld,
  Says,
} from './draw';
import {
  levelled,
  placeOf,
  useEntry,
  warning,
  weaknesses,
  type Fight,
} from './facts';

/** Ruby to LeafGreen: 240 by 160, one screen after another. */
const W = 240;
const H = 160;

export function Dex({ mons }: { mons: Mon[] }) {
  const { empty, game, up } = useWorld();
  const cursor = useCursor(mons, 7);
  // as tall as a finger needs
  const foot = useMedia('(max-width: 639px)') ? 27 : 16;
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={144 + foot} c="gba edx">
        <B x={0} y={0} w={W} h={16} c="edt" />
        <B x={0} y={144} w={W} h={foot} c="edt" />
        <B x={8} y={20} w={56} h={58} c="eds">
          <T x={5} y={2} c="w">
            LIST
          </T>
          <T r={5} y={13} c="w">
            {game.roster.length}
          </T>
          <T x={5} y={28} c="w">
            SHOWN
          </T>
          <T r={5} y={39} c="w">
            {mons.length}
          </T>
        </B>
        {mon && <Sprite mon={mon} x={92} y={118} />}
        <B x={126} y={16} w={114} h={128}>
          {cursor.rows.map(({ item, index }, k) => (
            <K
              key={item.id}
              row={index}
              to={`/pokemon/${item.slug}`}
              onPoint={() => cursor.point(index)}
              x={0}
              y={k * 18.3}
              w={114}
              h={18.3}
              c={index === cursor.at ? 'edr on' : 'edr'}
            >
              <span>{number(item)}</span>
              <span className="cut">{up(item.name)}</span>
            </K>
          ))}
          {!mons.length && (
            <P x={8} y={8} w={100}>
              {empty}
            </P>
          )}
        </B>
        <K to="/ask" x={4} y={144} w={110} h={foot} c="w foot">
          SELECT: SEARCH
        </K>
        <K to="/games" x={166} y={144} w={72} h={foot} c="w right foot">
          START: MENU
        </K>
      </Glass>
      <Info mon={mon} />
    </div>
  );
}

function Info({ mon }: { mon: Mon | undefined }) {
  const { game, up } = useWorld();
  const entry = useEntry(mon);
  const place = mon && placeOf(game, mon);
  return (
    <Glass w={W} h={H} c="gba edx">
      <B x={0} y={0} w={W} h={16} c="edt" />
      <B x={14} y={22} w={74} h={74} c="edp" />
      <B x={0} y={100} w={W} h={60} c="edb" />
      {mon && (
        <>
          <K
            to={`/pokemon/${mon.slug}`}
            x={4}
            y={0}
            w={48}
            h={16}
            c="w mid-text tap low"
          >
            INFO
          </K>
          <K
            to={
              place
                ? `/location/${place.slug}`
                : `/pokemon/${mon.slug}?tab=locations`
            }
            x={56}
            y={0}
            w={48}
            h={16}
            c="w mid-text tap low"
          >
            AREA
          </K>
          <K
            to={`/dex?kind=moves&learner=${mon.slug}`}
            x={110}
            y={0}
            w={52}
            h={16}
            c="w mid-text tap low"
          >
            MOVES
          </K>
          <K
            to={`/battle/${mon.slug}`}
            x={170}
            y={0}
            w={60}
            h={16}
            c="w mid-text tap low"
          >
            BATTLE
          </K>
          <Sprite mon={mon} x={51} y={91} />
          <T x={98} y={21}>
            No.{number(mon)} {up(mon.name)}
          </T>
          <T x={98} y={37} w={138} c="cut">
            {entry.kind && `${up(entry.kind)} POKéMON`}
          </T>
          <T x={98} y={57}>
            HT
          </T>
          <T x={128} y={57}>
            {entry.height}
          </T>
          <T x={98} y={74}>
            WT
          </T>
          <T x={128} y={74}>
            {entry.weight}
          </T>
          <P
            x={12}
            y={2}
            w={218}
            lines={4}
            c="sm"
            s={{ top: 'calc(var(--u)*102)' }}
          >
            {entry.text}
          </P>
        </>
      )}
    </Glass>
  );
}

const STATS = ['HP', 'ATTACK', 'DEFENSE', 'SP.ATK', 'SP.DEF', 'SPEED'];

function Skills({ mon }: { mon: Mon }) {
  const { game, up } = useWorld();
  const [worst] = weaknesses(game, mon);
  const { level } = levelled(game, mon);
  return (
    <Glass w={W} h={H} c="gba esm">
      <B x={0} y={0} w={W} h={16} c="est" />
      <T x={8} y={0} c="w">
        POKéMON SKILLS
      </T>
      <B x={0} y={16} w={92} h={144} c="esl">
        <T x={8} y={4} c="w">
          No.{number(mon)}
        </T>
        <T r={8} y={4} c="w">
          Lv{level}
        </T>
        <B x={10} y={22} w={70} h={70} c="edp" />
        <Name x={8} y={96} w={80} c="w">
          {up(mon.name)}
        </Name>
        <Name x={8} y={112} w={80} c="w">
          {`/${mon.types.map(up).join('/')}`}
        </Name>
        <T x={8} y={127} c="w">
          {mon.total} IN ALL
        </T>
      </B>
      <Sprite mon={mon} x={45} y={105} />
      <B x={96} y={22} w={140} h={64} c="ewn">
        {STATS.map((name, i) => (
          <span key={name}>
            <T x={i > 2 ? 76 : 6} y={5 + (i % 3) * 18} c="sm">
              {name}
            </T>
            <T r={i > 2 ? 6 : 68} y={5 + (i % 3) * 18} c="sm">
              {mon.stats[i]}
            </T>
          </span>
        ))}
      </B>
      <B x={96} y={92} w={140} h={62} c="ewn">
        <T x={6} y={3}>
          {mon.abilities.length ? 'ABILITY' : 'TYPE'}
        </T>
        <Name x={54} y={3} w={78}>
          {up(mon.abilities[0]?.name.replaceAll('-', ' ') ?? mon.types[0])}
        </Name>
        <P x={6} y={20} w={126} lines={2}>
          {worst
            ? `${up(worst.type)} moves do ${worst.by}× to it.`
            : 'No type has the better of it.'}
        </P>
      </B>
    </Glass>
  );
}

export const Entry = ({ mon }: { mon: Mon }) => (
  <div className="console-duo">
    <Info mon={mon} />
    <Skills mon={mon} />
  </div>
);

export function Team({ mons }: { mons: Mon[] }) {
  const { game, up } = useWorld();
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  const [first, ...rest] = mons;
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="gba eptb">
        {first ? (
          <K
            row={0}
            to={`/pokemon/${first.slug}`}
            onPoint={() => setAt(0)}
            x={4}
            y={20}
            w={84}
            h={56}
            c={at ? 'ept' : 'ept on'}
          >
            <Sprite mon={first} view="icon" x={17} y={38} z={36} />
            <Name x={30} y={3} w={50} size={14} c="sm">
              {up(first.name)}
            </Name>
            <T x={30} y={17}>
              Lv{levelled(game, first).level}
            </T>
            <T x={7} y={31} c="ehp">
              HP
            </T>
            <Hp x={22} y={36} w={54} h={4} />
            <T r={5} y={40}>
              {levelled(game, first).hp}/{levelled(game, first).hp}
            </T>
          </K>
        ) : (
          <B x={4} y={20} w={84} h={56} c="ept none" />
        )}
        {Array.from({ length: 5 }, (_, k) => {
          const one = rest[k] as Mon | undefined;
          const spot = { x: 94, y: 5 + k * 25.4, w: 142, h: 24 };
          if (!one) return <B key={k} {...spot} c="ept none" />;
          const { level, hp } = levelled(game, one);
          return (
            <K
              key={one.form}
              row={k + 1}
              to={`/pokemon/${one.slug}`}
              onPoint={() => setAt(k + 1)}
              {...spot}
              c={at === k + 1 ? 'ept on' : 'ept'}
            >
              <Sprite mon={one} view="icon" x={16} y={27.5} z={32} />
              <Name x={32} y={-1} w={52} size={14} c="sm">
                {up(one.name)}
              </Name>
              <T x={32} y={8.6} c="sm">
                Lv{level}
              </T>
              <T x={86} y={-1.5} c="ehp">
                HP
              </T>
              <Hp x={100} y={4.5} w={36} h={4} />
              <T r={5} y={8.6} c="sm">
                {hp}/{hp}
              </T>
            </K>
          );
        })}
        <B x={2} y={132} w={180} h={26} c="ewn">
          <T x={8} y={4} w={166} c="cut">
            {mons.length ? warning(game, mons) : 'Nobody is with you yet.'}
          </T>
        </B>
        <K
          to={mons.length ? '/battle' : '/dex'}
          x={188}
          y={134}
          w={48}
          h={22}
          c="ecn"
        >
          {mons.length ? 'BATTLE' : 'DEX'}
        </K>
      </Glass>
      {mon ? (
        <Skills mon={mon} />
      ) : (
        <Glass w={W} h={H} c="gba esm">
          <B x={0} y={0} w={W} h={16} c="est" />
          <T x={8} y={0} c="w">
            POKéMON SKILLS
          </T>
        </Glass>
      )}
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  const { design, game, up } = useWorld();
  const { foe, me, hits, hit, at, left, says, used } = fight;
  const mine = me && levelled(game, me);
  const longest = longestOf(
    hits.map(({ move }) => up(move.name)),
    design.family
  );
  // on a phone the menus are as tall as a finger needs, and the rest moves over
  const phone = useMedia('(max-width: 639px)');
  const row = phone ? 34 : 18;
  const menu = phone ? 80 : 48;
  const head = phone ? 20 : 0;
  return (
    <div className="console-duo">
      <Glass w={W} h={112 + menu} c="gba">
        <Backdrop
          type={foe.types[0]}
          w={W}
          h={112}
          horizon={34}
          stands={[
            { x: 180, y: 60, r: 56 },
            { x: 54, y: 112, r: 70 },
          ]}
          shades={9}
        />
        <Sprite mon={foe} x={180} y={66} />
        {me && <Sprite mon={me} view="back" x={58} y={114} />}
        <B x={8} y={12} w={114} h={30} c="ebx">
          <Name x={7} y={1} w={74}>
            {up(foe.name)}
          </Name>
          <T r={6} y={1}>
            Lv50
          </T>
          <B x={40} y={17} w={66} h={8} c="ehb">
            <T x={2} y={-4} c="ehp">
              HP
            </T>
            <Hp x={15} y={2} w={48} h={4} share={left} />
          </B>
        </B>
        {me && mine && (
          <B x={122} y={70} w={114} h={39} c="ebx">
            <Name x={7} y={1} w={74}>
              {up(me.name)}
            </Name>
            <T r={6} y={1}>
              Lv{mine.level}
            </T>
            <B x={40} y={16} w={66} h={8} c="ehb">
              <T x={2} y={-4} c="ehp">
                HP
              </T>
              <Hp x={15} y={2} w={48} h={4} />
            </B>
            <T r={6} y={21.5}>
              {mine.hp}/{mine.hp}
            </T>
          </B>
        )}
        <B x={0} y={112} w={W} h={menu} c="etx">
          {!used && (
            <B x={12} y={phone ? 21 : 5} w={104} c="w">
              <Says lines={says} w={104} />
            </B>
          )}
        </B>
        {/* one button for both, so the keyboard stays where it is */}
        <K
          key="fight"
          onPress={() => (used ? fight.again() : fight.attack(at))}
          disabled={!hit}
          x={used ? 12 : 129}
          y={used ? 120 : 119}
          w={used ? 216 : 58}
          h={used ? menu - 14 : row}
          c={used ? 'emn gsay w' : 'emn top'}
        >
          {used ? (
            <span>
              <Says lines={[says[0], `${says[1]} ▼`]} w={204} />
            </span>
          ) : (
            <>
              <Arrow />
              FIGHT
            </>
          )}
        </K>
        {!used && (
          <B x={120} y={112} w={120} h={menu} c="ewn sq">
            <K to="/dex?kind=items" x={66} y={4} w={46} h={row} c="emn">
              <Arrow on={false} />
              BAG
            </K>
            <K to="/team" x={6} y={4 + row} w={60} h={row} c="emn">
              <Arrow on={false} />
              POKéMON
            </K>
            <K to="/battle" x={66} y={4 + row} w={46} h={row} c="emn">
              <Arrow on={false} />
              RUN
            </K>
          </B>
        )}
      </Glass>
      <Glass w={W} h={112 + head + menu} c="gba">
        <B x={0} y={0} w={W} h={112 + head} c="ebg" />
        <B x={12} y={8} w={216} h={96 + head} c="ewn">
          <Name x={8} y={3 + head / 2} w={fight.swap ? 134 : 196}>
            {`${up(foe.name)} ${foe.types.map(up).join('/')}`}
          </Name>
          <B x={8} y={21 + head} w={196} h={1} c="rule" />
          {hits.map((one, i) => (
            <span key={one.move.id}>
              <T x={8} y={24 + head + i * 16}>
                {up(one.move.name)}
              </T>
              <T r={8} y={24 + head + i * 16}>
                {one.fixed
                  ? one.fixed.toUpperCase()
                  : percentOf(one).replace(' to ', '-')}
              </T>
            </span>
          ))}
          {!hits.length && (
            <P x={8} y={26 + head} w={196}>
              {fight.none}
            </P>
          )}
        </B>
        <B x={0} y={112 + head} w={160} h={menu} c="ewn sq">
          {hits.map(({ move }, k) => (
            <K
              key={move.id}
              row={k}
              pressed={k === at}
              onPress={() => fight.attack(k)}
              onPoint={() => fight.point(k)}
              x={4 + (k % 2) * 76}
              y={3 + (k >> 1) * (row + 1)}
              w={75}
              h={row + 1}
              c="emn cut"
            >
              <Arrow on={k === at} />
              <span style={fitted(longest, 66, design.family)}>
                {up(move.name)}
              </span>
            </K>
          ))}
        </B>
        <B x={160} y={112 + head} w={80} h={menu} c="ewn sq">
          {hit && (
            <>
              <T x={5} y={phone ? 11 : 4}>
                PP
              </T>
              <T r={5} y={phone ? 11 : 4}>
                {hit.move.pp}/{hit.move.pp}
              </T>
              <T x={5} y={phone ? 46 : 21} w={68} c="cut">
                {up(hit.move.type)}
              </T>
            </>
          )}
        </B>
        {fight.swap && (
          <K
            onPress={fight.swap}
            x={164}
            y={11}
            w={56}
            h={phone ? 34 : 14}
            c="ecn sm"
          >
            SWAP
          </K>
        )}
      </Glass>
    </div>
  );
}
