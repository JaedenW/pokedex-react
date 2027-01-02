import { percentOf } from '../data/battle';
import type React from 'react';
import { useState } from 'react';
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
  number,
  useCursor,
  useWorld,
} from './draw';
import { levelled, troubles, useEntry, warning, type Fight } from './facts';

/** Colosseum and XD: a television's picture, on a 320 by 240 grid. */
const W = 320;
const H = 240;

const Head = ({ title, note }: { title: string; note?: string }) => (
  <B x={0} y={10} w={W} h={26} c="xhd">
    <T x={18} y={4}>
      {title}
    </T>
    <T r={16} y={4} c="dim">
      {note}
    </T>
  </B>
);
const Orb = ({ x, y, z }: { x: number; y: number; z: number }) => (
  <B x={x} y={y} w={z} h={z} c="xorb" />
);
const Foot = ({ children }: { children?: React.ReactNode }) => (
  <B x={0} y={222} w={W} h={18} c="xft">
    {children}
  </B>
);

export function Dex({ mons }: { mons: Mon[] }) {
  const { empty, label } = useWorld();
  const cursor = useCursor(mons, 7);
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={H} c="xd">
        <Orb x={-60} y={40} z={180} />
        <Head title="POKéMON DATA" note={label} />
        {cursor.rows.map(({ item, index }, k) => (
          <K
            key={item.id}
            row={index}
            to={`/pokemon/${item.slug}`}
            onPoint={() => cursor.point(index)}
            x={130 + Math.abs(3 - k) * 5}
            y={44 + k * 25}
            w={172}
            h={23}
            c={index === cursor.at ? 'xrw on' : 'xrw'}
          >
            <span className="cut">{item.name}</span>
            <span>{number(item)}</span>
          </K>
        ))}
        {!mons.length && (
          <P x={140} y={60} w={160}>
            {empty}
          </P>
        )}
        {mon && <Sprite mon={mon} view="model" x={64} y={196} z={120} />}
        <Foot>
          {mon && (
            <K to={`/pokemon/${mon.slug}`} x={14} y={1} w={70} h={16} c="tap">
              A Open
            </K>
          )}
          <BackKey to="/games" x={90} y={1} w={70} h={16} c="tap">
            B Back
          </BackKey>
          <K to="/ask" x={230} y={1} w={76} h={16} c="tap">
            Y Search
          </K>
        </Foot>
      </Glass>
      <Data mon={mon} />
    </div>
  );
}

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

function Data({ mon, text = false }: { mon: Mon | undefined; text?: boolean }) {
  const entry = useEntry(mon);
  if (!mon)
    return (
      <Glass w={W} h={H} c="xd">
        <Orb x={150} y={10} z={230} />
      </Glass>
    );
  return (
    <Glass w={W} h={H} c="xd">
      <Orb x={150} y={10} z={230} />
      <Head
        title={mon.name.toUpperCase()}
        note={entry.kind && `${entry.kind} Pokémon`}
      />
      <Sprite mon={mon} view="model" x={236} y={214} z={164} />
      {mon.types.map((type, i) => (
        <Chip key={type} type={type} x={18 + i * 62} y={44} w={56} h={16} />
      ))}
      <B x={14} y={66} w={142} h={122} c="xpn">
        {text ? (
          <P x={10} y={8} w={122} lines={6}>
            {entry.text}
          </P>
        ) : (
          STATS.map((name, i) => (
            <span key={name}>
              <T x={10} y={6 + i * 18.5}>
                {name}
              </T>
              <Hp
                x={64}
                y={12 + i * 18.5}
                w={40}
                h={5}
                share={mon.stats[i] / 160}
                c="xs"
              />
              <T r={8} y={6 + i * 18.5}>
                {mon.stats[i]}
              </T>
            </span>
          ))
        )}
      </B>
      <B x={14} y={193} w={142} h={24} c="xpn">
        <T x={10} y={3}>
          {text
            ? entry.height && `${entry.height}, ${entry.weight}`
            : (mon.abilities[0]?.name ?? 'No ability')}
        </T>
      </B>
      <Foot>
        <K
          to={`/dex?kind=moves&learner=${mon.slug}`}
          x={14}
          y={1}
          w={76}
          h={16}
          c="tap"
        >
          L Moves
        </K>
        <K to={`/battle/${mon.slug}`} x={96} y={1} w={80} h={16} c="tap">
          R Battle
        </K>
      </Foot>
    </Glass>
  );
}

export const Entry = ({ mon }: { mon: Mon }) => (
  <div className="console-duo">
    <Data mon={mon} text />
    <Data mon={mon} />
  </div>
);

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const [at, setAt] = useState(0);
  const listed = troubles(game, mons).slice(0, 6);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="xd">
        <Head title="POKéMON" note={`${mons.length} of 6`} />
        {Array.from({ length: 6 }, (_, k) => {
          const one = mons[k] as Mon | undefined;
          const spot = {
            x: 12 + (k % 2) * 150,
            y: 44 + (k >> 1) * 58,
            w: 146,
            h: 54,
          };
          if (!one) return <B key={k} {...spot} c="xsl none" />;
          const { level, hp } = levelled(game, one);
          return (
            <K
              key={one.form}
              row={k}
              to={`/pokemon/${one.slug}`}
              onPoint={() => setAt(k)}
              {...spot}
              c={k === at ? 'xsl on' : 'xsl'}
            >
              <Sprite mon={one} x={28} y={51} z={48} />
              <Name x={54} y={2} w={82}>
                {one.name}
              </Name>
              <T x={54} y={18}>
                Lv. {level}
              </T>
              <T r={8} y={18}>
                {hp}
              </T>
              <Hp x={54} y={39} w={80} h={6} />
            </K>
          );
        })}
        <Foot>
          <K to="/battle" x={14} y={1} w={100} h={16} c="tap">
            A Try a battle
          </K>
          <K to="/dex" x={130} y={1} w={100} h={16} c="tap">
            B The Dex
          </K>
        </Foot>
      </Glass>
      <Glass w={W} h={H} c="xd">
        <Orb x={170} y={20} z={200} />
        <Head title="WHAT HITS US HARD" />
        {mon && <Sprite mon={mon} view="model" x={252} y={214} z={120} />}
        <B x={14} y={46} w={180} h={166} c="xpn">
          {listed.map(({ type, mon: hurt, by }, i) => (
            <span key={type}>
              <T x={12} y={8 + i * 25}>
                {getDisplayName(type)}
              </T>
              <T r={12} y={8 + i * 25} w={104} c="cut right">
                {hurt.name} {by}×
              </T>
            </span>
          ))}
          {!listed.length && (
            <P x={12} y={10} w={156}>
              {mons.length ? 'Nothing does.' : 'Nobody is with you yet.'}
            </P>
          )}
        </B>
        <Foot>
          <T x={18} y={1}>
            {warning(game, mons)}
          </T>
        </Foot>
      </Glass>
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  const { game } = useWorld();
  const { foe, me, hits, at, left, says } = fight;
  const mine = me && levelled(game, me);
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="xd">
        <Backdrop
          type={foe.types[0]}
          w={W}
          h={H}
          horizon={104}
          stands={[
            { x: 222, y: 146, r: 70 },
            { x: 84, y: 208, r: 90 },
          ]}
        />
        <Sprite mon={foe} view="model" x={222} y={152} z={138} />
        {me && <Sprite mon={me} view="model" x={84} y={218} z={118} c="flip" />}
        <B x={14} y={14} w={132} h={36} c="xhp sd">
          <Name x={10} y={2} w={66} c="sh">
            {foe.name}
          </Name>
          <T r={10} y={2}>
            Lv. 50
          </T>
          <Hp x={10} y={22} w={112} h={7} share={left} />
        </B>
        {me && mine && (
          <B x={176} y={160} w={132} h={50} c="xhp">
            <Name x={10} y={2} w={66}>
              {me.name}
            </Name>
            <T r={10} y={2}>
              Lv. {mine.level}
            </T>
            <Hp x={10} y={21} w={112} h={7} />
            <T r={10} y={29}>
              {mine.hp}/{mine.hp}
            </T>
          </B>
        )}
        <B x={0} y={214} w={W} h={26} c="xft tl">
          <Name x={18} y={4} w={W - 36}>
            {says.join(' ')}
          </Name>
        </B>
      </Glass>
      <Glass w={W} h={H} c="xd">
        <Backdrop
          type={foe.types[0]}
          w={W}
          h={H}
          horizon={104}
          stands={[
            { x: 222, y: 146, r: 70 },
            { x: 84, y: 208, r: 90 },
          ]}
          c="dk"
        />
        <B x={20} y={18} w={280} h={34} c="xpn">
          <T x={14} y={7}>
            {foe.name} is{' '}
            {foe.types.map((type) => getDisplayName(type)).join(' and ')}
          </T>
        </B>
        {hits.map(({ move, fixed, ...share }, k) => (
          <K
            key={move.id}
            row={k}
            pressed={k === at}
            onPress={() => fight.attack(k)}
            onPoint={() => fight.point(k)}
            x={20 + Math.abs(1.5 - k) * 8}
            y={62 + k * 37}
            w={268 - Math.abs(1.5 - k) * 8}
            h={33}
            c={k === at ? 'xrw on' : 'xrw'}
          >
            <Chip type={move.type} x={10} y={9} w={52} h={15} />
            <Name x={72} y={7} w={92}>
              {move.name}
            </Name>
            <T x={170} y={7}>
              PP {move.pp}
            </T>
            <T r={12} y={7}>
              {fixed ? fixed : percentOf(share).replace(' to ', '–')}
            </T>
          </K>
        ))}
        {!hits.length && (
          <P x={34} y={70} w={250}>
            {fight.none}
          </P>
        )}
        <Foot>
          {fight.swap ? (
            <K onPress={fight.swap} x={14} y={1} w={120} h={16} c="tap">
              Y Send in another
            </K>
          ) : (
            <K to={fight.next.to} x={14} y={1} w={120} h={16} c="tap">
              Y {fight.next.label}
            </K>
          )}
          <BackKey to="/battle" x={160} y={1} w={140} h={16} c="tap">
            B Another opponent
          </BackKey>
        </Foot>
      </Glass>
    </div>
  );
}
