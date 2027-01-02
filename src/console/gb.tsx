import type React from 'react';
import { useState } from 'react';
import { LEVEL, percentOf } from '../data/battle';
import type { Mon } from '../data/decode';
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
  number,
  useCursor,
  useWorld,
} from './draw';
import {
  AMOUNT,
  knownMoves,
  levelled,
  placeOf,
  troubles,
  useEntry,
  useLevelMoves,
  warning,
  type Fight,
} from './facts';

/**
 * Red to Crystal: one screen of 20 by 18 tiles, each 8 dots across. The two
 * drawn here are two the games would show in turn.
 */
const W = 160;
const H = 144;
const t = (tiles: number) => tiles * 8;

/** A window, placed by tiles. */
const Win = ({
  x,
  y,
  w,
  h,
  c = '',
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c?: string;
  children?: React.ReactNode;
}) => (
  <B x={t(x)} y={t(y)} w={t(w)} h={t(h)} c={`gbx ${c}`}>
    {children}
  </B>
);
/** Words, placed by tiles. */
const G = ({
  x,
  r,
  y,
  children,
  c,
}: {
  x?: number;
  r?: number;
  y: number;
  children: React.ReactNode;
  c?: string;
}) => (
  <T
    x={x === undefined ? undefined : t(x)}
    r={r === undefined ? undefined : t(20 - r)}
    y={t(y)}
    c={c}
  >
    {children}
  </T>
);

/* ---------- Red, Blue and Yellow ---------- */

export function Dex({ mons }: { mons: Mon[] }) {
  const { game, up } = useWorld();
  const cursor = useCursor(mons, 6);
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={H} c="gb">
        <G x={1} y={1}>
          CONTENTS
        </G>
        {cursor.rows.map(({ item, index }, k) => (
          <K
            key={item.id}
            row={index}
            to={`/pokemon/${item.slug}`}
            onPoint={() => cursor.point(index)}
            x={0}
            y={22 + k * 20}
            w={113}
            h={20}
            label={item.name}
          >
            <T x={8} y={0}>
              {number(item)}
            </T>
            <T x={6} y={9}>
              <Arrow on={index === cursor.at} />
            </T>
            <T x={16} y={9}>
              {up(item.name)}
            </T>
          </K>
        ))}
        {!mons.length && (
          <P x={8} y={24} w={96}>
            NOTHING BY THAT NAME.
          </P>
        )}
        <B x={114} y={0} w={2} h={144} c="gl" />
        <G x={15} y={1}>
          LIST
        </G>
        <G r={19} y={2.2}>
          {game.roster.length}
        </G>
        <G x={15} y={4}>
          SHOW
        </G>
        <G r={19} y={5.2}>
          {mons.length}
        </G>
        <B x={116} y={56} w={44} h={2} c="gl" />
        {mon && (
          <K to={`/pokemon/${mon.slug}`} x={120} y={62} w={40} h={20} c="gmn">
            DATA
          </K>
        )}
        <K to="/dex?kind=moves" x={120} y={82} w={40} h={20} c="gmn">
          MOVE
        </K>
        <K to="/dex?kind=places" x={120} y={102} w={40} h={20} c="gmn">
          AREA
        </K>
        <K to="/games" x={120} y={122} w={40} h={20} c="gmn">
          QUIT
        </K>
      </Glass>
      <Data mon={mon} />
    </div>
  );
}

/** The page a Pokémon has in the Pokédex. */
function Data({ mon }: { mon: Mon | undefined }) {
  const { up } = useWorld();
  const entry = useEntry(mon);
  return (
    <Glass w={W} h={H} c="gb">
      <B x={0} y={0} w={W} h={H} c="gdx" />
      {mon && (
        <>
          <Sprite mon={mon} x={36} y={62} c="flip" />
          <Name x={72} y={16} w={79}>
            {up(mon.name)}
          </Name>
          <Name x={72} y={32} w={79}>
            {up(entry.kind)}
          </Name>
          <T x={72} y={48}>
            {entry.height && `HT ${entry.height}`}
          </T>
          <T x={72} y={60}>
            {entry.weight && `WT ${entry.weight.replace(' lbs.', 'lb')}`}
          </T>
          <T x={12} y={65}>
            №{number(mon)}
          </T>
          <B x={4} y={76} w={152} h={2} c="gl2" />
          <P x={8} y={84} w={146} lines={4} c="g2">
            {entry.text}
          </P>
        </>
      )}
    </Glass>
  );
}

export function Entry({ mon }: { mon: Mon }) {
  const { game, up } = useWorld();
  const { level, hp } = levelled(game, mon);
  const place = placeOf(game, mon);
  const stats = [
    ['ATTACK', mon.stats[1]],
    ['DEFENSE', mon.stats[2]],
    ['SPEED', mon.stats[5]],
    ['SPECIAL', mon.stats[3]],
  ] as const;
  return (
    <div className="console-duo">
      <Data mon={mon} />
      <Glass w={W} h={H} c="gb">
        <Sprite mon={mon} x={36} y={56} c="flip" />
        <T x={8} y={56}>
          №{number(mon)}
        </T>
        <Name x={72} y={8} w={79}>
          {up(mon.name)}
        </Name>
        <T x={112} y={18}>
          :L{level}
        </T>
        <T x={80} y={30} c="hpg">
          HP:
        </T>
        <Hp x={100} y={32} w={48} h={4} />
        <T r={12} y={40}>
          {hp}/ {hp}
        </T>
        <B x={154} y={10} w={2} h={52} c="gl" />
        <B x={74} y={60} w={82} h={2} c="gl" />
        <Win x={0} y={8.2} w={10} h={9.8}>
          {stats.map(([name, value], i) => (
            <span key={name}>
              <T x={8} y={3 + i * 17.5}>
                {name}
              </T>
              <T r={8} y={11.5 + i * 17.5}>
                {value}
              </T>
            </span>
          ))}
        </Win>
        {mon.types.map((type, i) => (
          <span key={type}>
            <T x={84} y={63 + i * 19}>
              TYPE{i + 1}/
            </T>
            <T x={92} y={72 + i * 19}>
              {type.toUpperCase()}
            </T>
          </span>
        ))}
        <K
          to={
            place
              ? `/location/${place.slug}`
              : `/pokemon/${mon.slug}?tab=locations`
          }
          x={84}
          y={102}
          w={76}
          h={13}
          c="gmn"
        >
          AREA
        </K>
        <K
          to={`/dex?kind=moves&learner=${mon.slug}`}
          x={84}
          y={115}
          w={76}
          h={13}
          c="gmn"
        >
          MOVES
        </K>
        <K to={`/battle/${mon.slug}`} x={84} y={128} w={76} h={13} c="gmn">
          BATTLE
        </K>
      </Glass>
    </div>
  );
}

/** The list of who is with you. */
function Party({
  mons,
  at,
  onPoint,
}: {
  mons: Mon[];
  at: number;
  onPoint: (index: number) => void;
}) {
  const { game, up, design } = useWorld();
  const view = design.family === 'gbc' ? 'icon' : 'front';
  return (
    <Glass w={W} h={H} c="gb">
      {mons.map((mon, k) => {
        const { level, hp } = levelled(game, mon);
        return (
          <K
            key={mon.form}
            row={k}
            to={`/pokemon/${mon.slug}`}
            onPoint={() => onPoint(k)}
            x={0}
            y={1 + k * 16.5}
            w={160}
            h={16.5}
          >
            <T x={0} y={3.5}>
              <Arrow on={k === at} />
            </T>
            <Sprite
              mon={mon}
              view={view}
              x={15}
              y={view === 'icon' ? 18 : 16}
              z={view === 'icon' ? 20 : 17}
            />
            <Name x={24} y={0} w={86}>
              {up(mon.name)}
            </Name>
            <T x={112} y={0}>
              :L{level}
            </T>
            <T x={32} y={9} c="hpg">
              HP:
            </T>
            <Hp x={56} y={11} w={48} h={4} />
            <T r={4} y={8}>
              {hp}
            </T>
          </K>
        );
      })}
      <Win x={0} y={12.5} w={20} h={5.5} />
      <P x={8} y={109} w={146} lines={2} c="g2">
        {mons.length
          ? 'Bring out which POKéMON?'
          : 'You have no POKéMON with you!'}
      </P>
      {!mons.length && (
        <K to="/dex" x={8} y={40} w={144} h={16} c="gmn">
          <Arrow />
          OPEN THE DEX
        </K>
      )}
    </Glass>
  );
}

export function Team({ mons }: { mons: Mon[] }) {
  const { game, up } = useWorld();
  const [at, setAt] = useState(0);
  return (
    <div className="console-duo">
      <Party mons={mons} at={at} onPoint={setAt} />
      <Glass w={W} h={H} c="gb">
        <Win x={0} y={0} w={20} h={18} />
        <G x={1} y={1}>
          WHAT HURTS US
        </G>
        {troubles(game, mons)
          .slice(0, 5)
          .map(({ type, mon }, i) => (
            <span key={type}>
              <G x={1} y={3 + i * 1.8}>
                {type.toUpperCase()}
              </G>
              <Name x={76} y={t(3 + i * 1.8)} w={76} c="right">
                {up(mon.name)}
              </Name>
            </span>
          ))}
        <B x={8} y={98} w={144} h={2} c="gl" />
        <P x={8} y={103} w={146} lines={2} c="g2">
          {warning(game, mons)}
        </P>
        <K to="/battle" x={8} y={128} w={144} h={12} c="gmn">
          <Arrow />
          TRY A BATTLE
        </K>
      </Glass>
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  const { game, up, design } = useWorld();
  const { foe, me, hits, hit, at, left, says } = fight;
  const mine = me && levelled(game, me);
  const colour = design.family === 'gbc';
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="gb">
        <Name x={8} y={2} w={84}>
          {up(foe.name)}
        </Name>
        <T x={32} y={10}>
          :L50
        </T>
        <T x={16} y={18.5} c="hpg">
          HP:
        </T>
        <Hp x={34} y={20.5} w={48} h={4} share={left} />
        <B x={8} y={16} w={2} h={12} c="gl" />
        <B x={8} y={27} w={80} h={2} c="gl" />
        <Sprite mon={foe} x={124} y={56} />
        {me && mine && (
          <>
            <Sprite mon={me} view="back" x={36} y={97} z={62} />
            <Name x={76} y={56} w={80}>
              {up(me.name)}
            </Name>
            <T x={112} y={64}>
              :L{mine.level}
            </T>
            <T x={78} y={72} c="hpg">
              HP:
            </T>
            <Hp x={98} y={74} w={50} h={4} />
            <T r={10} y={80}>
              {mine.hp}/ {mine.hp}
            </T>
            {colour && <B x={84} y={90} w={64} h={2} c="xpb" />}
            <B x={152} y={70} w={2} h={20} c="gl" />
            <B x={76} y={colour ? 92 : 89} w={78} h={2} c="gl" />
          </>
        )}
        <Win x={0} y={12} w={20} h={6} />
        {!fight.used && <Win x={8} y={12} w={12} h={6} />}
        {/* one button for both, so the keyboard stays where it is */}
        <K
          onPress={() => (fight.used ? fight.again() : fight.attack(at))}
          disabled={!hit}
          x={fight.used ? 6 : 72}
          y={106}
          w={fight.used ? 148 : 48}
          h={fight.used ? 34 : 16}
          c={fight.used ? 'gmn gsay' : 'gmn'}
        >
          {fight.used ? (
            <span>{says.join(' ')} ▼</span>
          ) : (
            <>
              <Arrow />
              FIGHT
            </>
          )}
        </K>
        {!fight.used && (
          <>
            <K to="/team" x={128} y={106} w={28} h={16} c="gmn" label="Pokémon">
              <i className="pk">PK</i>
              <i className="pk">MN</i>
            </K>
            <K
              onPress={fight.swap}
              disabled={!fight.swap}
              x={80}
              y={122}
              w={40}
              h={16}
              c="gmn"
            >
              SWAP
            </K>
            <K to="/battle" x={128} y={122} w={28} h={16} c="gmn">
              RUN
            </K>
          </>
        )}
      </Glass>
      <Glass w={W} h={H} c="gb">
        <Win x={0} y={0} w={20} h={5} />
        <P x={8} y={9} w={146} lines={2} c="g2">
          {!me
            ? 'Nobody is with you yet.'
            : !hit
              ? fight.none
              : hit.fixed
                ? `It takes ${AMOUNT[hit.fixed]}.`
                : `It would take ${percentOf(hit)}.`}
        </P>
        <Win x={colour ? 4 : 0} y={5} w={colour ? 16 : 20} h={8}>
          {hits.map(({ move }, k) => (
            <K
              key={move.id}
              row={k}
              pressed={k === at}
              onPress={() => fight.attack(k)}
              onPoint={() => fight.point(k)}
              x={4}
              y={4 + k * 14}
              w={colour ? 121 : 150}
              h={14}
              c="gmn"
            >
              <Arrow on={k === at} />
              {up(move.name)}
            </K>
          ))}
        </Win>
        <Win x={0} y={13} w={20} h={5} />
        {hit && (
          <>
            <G x={1} y={13.9}>
              TYPE/{hit.move.type.toUpperCase()}
            </G>
            <G x={1} y={15.6}>
              PP {hit.move.pp}/{hit.move.pp}
            </G>
            <G r={19} y={15.6}>
              {hit.fixed === 'set'
                ? ''
                : `${hit.effect === 0.5 ? '½' : hit.effect === 0.25 ? '¼' : hit.effect}×`}
            </G>
          </>
        )}
      </Glass>
    </div>
  );
}

/* ---------- Gold, Silver and Crystal ---------- */

export function ColourDex({ mons }: { mons: Mon[] }) {
  const { game, up } = useWorld();
  const cursor = useCursor(mons, 7);
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={H} c="gb gbc cdx">
        <B x={4} y={4} w={64} h={68} c="cdxw" />
        {mon && <Sprite mon={mon} x={36} y={66} />}
        <Win x={9} y={0} w={11} h={18} c="cl" />
        {cursor.rows.map(({ item, index }, k) => (
          <K
            key={item.id}
            row={index}
            to={`/pokemon/${item.slug}`}
            onPoint={() => cursor.point(index)}
            x={74}
            y={9 + k * 18}
            w={80}
            h={18}
            c="gmn sm8 cut"
            label={item.name}
          >
            <Arrow on={index === cursor.at} />
            {up(item.name)}
          </K>
        ))}
        {!mons.length && (
          <P x={80} y={12} w={72}>
            NOTHING.
          </P>
        )}
        <B x={4} y={78} w={64} h={62} c="cdk">
          <T x={4} y={6} c="w">
            LIST
          </T>
          <T r={4} y={16} c="w">
            {game.roster.length}
          </T>
          <T x={4} y={30} c="w">
            SHOW
          </T>
          <T r={4} y={40} c="w">
            {mons.length}
          </T>
        </B>
      </Glass>
      <ColourData mon={mon} />
    </div>
  );
}

function ColourData({ mon }: { mon: Mon | undefined }) {
  const { game, up } = useWorld();
  const entry = useEntry(mon);
  const place = mon && placeOf(game, mon);
  return (
    <Glass w={W} h={H} c="gb gbc cdx">
      <B x={0} y={0} w={W} h={H} c="cpp" />
      {mon && (
        <>
          <Sprite mon={mon} x={36} y={64} />
          <Name x={72} y={10} w={79}>
            {up(mon.name)}
          </Name>
          <Name x={72} y={26} w={79}>
            {up(entry.kind)}
          </Name>
          <T x={72} y={42}>
            {entry.height && `HT ${entry.height}`}
          </T>
          <T x={72} y={56}>
            {entry.weight && `WT ${entry.weight.replace(' lbs.', 'lb')}`}
          </T>
          <B x={4} y={69} w={152} h={2} c="gl" />
          <T x={8} y={73}>
            №.{number(mon)}
          </T>
          <P x={8} y={83} w={146} lines={4} c="g2">
            {entry.text}
          </P>
          <B x={0} y={132} w={W} h={12} c="cbar" />
          <K
            to={`/pokemon/${mon.slug}`}
            x={8}
            y={132}
            w={40}
            h={12}
            c="gmn w cx"
          >
            PAGE
          </K>
          <K
            to={
              place
                ? `/location/${place.slug}`
                : `/pokemon/${mon.slug}?tab=locations`
            }
            x={52}
            y={132}
            w={40}
            h={12}
            c="gmn w cx"
          >
            AREA
          </K>
          <K
            to={`/battle/${mon.slug}`}
            x={96}
            y={132}
            w={56}
            h={12}
            c="gmn w cx"
          >
            BATTLE
          </K>
        </>
      )}
    </Glass>
  );
}

/** One Pokémon's own pages: pink for its stats, green for its moves. */
function Status({ mon }: { mon: Mon }) {
  const { game, up } = useWorld();
  const [page, setPage] = useState(1);
  const moves = knownMoves(useLevelMoves(mon, LEVEL));
  const { level, hp } = levelled(game, mon);
  const stats = [
    ['ATTACK', 1],
    ['DEFENSE', 2],
    ['SPCL.ATK', 3],
    ['SPCL.DEF', 4],
    ['SPEED', 5],
  ] as const;
  return (
    <Glass w={W} h={H} c="gb gbc">
      <B x={0} y={0} w={W} h={58} c="cst" />
      <Sprite mon={mon} x={34} y={57} c="flip" />
      <T x={68} y={2}>
        №.{number(mon)} :L{level}
      </T>
      <Name x={68} y={13} w={88}>
        {up(mon.name)}
      </Name>
      {mon.types.map((type, i) => (
        <T key={type} x={68} y={24 + i * 9}>
          {type.toUpperCase()}
          {i < mon.types.length - 1 && '/'}
        </T>
      ))}
      {['Stats', 'Moves'].map((name, i) => (
        <K
          key={name}
          label={name}
          pressed={i === page}
          onPress={() => setPage(i)}
          x={112 + i * 20}
          y={43}
          w={15}
          h={12}
          c={`cpg tap all c${i} ${i === page ? 'on' : ''}`}
        />
      ))}
      <B x={0} y={58} w={W} h={86} c={page ? 'cgn' : 'cpk'} />
      {page ? (
        <>
          <T x={4} y={64}>
            MOVE
          </T>
          {moves.map((move, i) => (
            <K
              key={move.id}
              to={`/move/${move.slug}`}
              x={44}
              y={62 + i * 20}
              w={116}
              h={20}
            >
              <T x={4} y={1}>
                {up(move.name)}
              </T>
              <T r={4} y={10}>
                PP {move.pp}/{move.pp}
              </T>
            </K>
          ))}
          {!moves.length && (
            <P x={44} y={64} w={110}>
              None are recorded.
            </P>
          )}
        </>
      ) : (
        <>
          <T x={8} y={64} c="hpg">
            HP
          </T>
          <Hp x={22} y={66} w={46} h={4} />
          <T x={10} y={74}>
            {hp}/ {hp}
          </T>
          <B x={76} y={60} w={2} h={82} c="gl" />
          {stats.map(([name, i], k) => (
            <span key={name}>
              <T x={82} y={63 + k * 16}>
                {name}
              </T>
              <T r={6} y={71 + k * 16}>
                {mon.stats[i]}
              </T>
            </span>
          ))}
        </>
      )}
    </Glass>
  );
}

export const ColourEntry = ({ mon }: { mon: Mon }) => (
  <div className="console-duo">
    <ColourData mon={mon} />
    <Status key={mon.form} mon={mon} />
  </div>
);

export function ColourTeam({ mons }: { mons: Mon[] }) {
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  const { game } = useWorld();
  return (
    <div className="console-duo">
      <Party mons={mons} at={at} onPoint={setAt} />
      {mon ? (
        <Status key={mon.form} mon={mon} />
      ) : (
        <Glass w={W} h={H} c="gb gbc">
          <Win x={0} y={12} w={20} h={6} />
          <P x={8} y={106} w={146} lines={2} c="g2">
            {warning(game, mons)}
          </P>
        </Glass>
      )}
    </div>
  );
}
