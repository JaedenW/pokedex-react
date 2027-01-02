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
  number,
  useCursor,
  useWorld,
} from './draw';
import {
  levelled,
  placeOf,
  useEntry,
  warning,
  weaknesses,
  type Fight,
} from './facts';

/** X to Ultra Moon: a wide 400 by 240 screen over a 320 by 240 one for touch. */
const Upper = ({
  c = 'xy',
  children,
}: {
  c?: string;
  children: React.ReactNode;
}) => (
  <Glass w={400} h={240} c={c}>
    {children}
  </Glass>
);
const Lower = ({
  c = 'xy',
  children,
}: {
  c?: string;
  children: React.ReactNode;
}) => (
  <Glass w={320} h={240} c={c}>
    {children}
  </Glass>
);
const Head = ({
  w,
  left,
  right,
}: {
  w: number;
  left: string;
  right?: string;
}) => (
  <B x={0} y={0} w={w} h={28} c="yhd">
    <T x={14} y={4} c="w">
      {left}
    </T>
    <T r={14} y={4} c="w">
      {right}
    </T>
  </B>
);
const Foot = ({ children }: { children: React.ReactNode }) => (
  <B x={0} y={210} w={320} h={30} c="yft">
    {children}
  </B>
);

export function Dex({ mons }: { mons: Mon[] }) {
  const { empty, label } = useWorld();
  const cursor = useCursor(mons, 5);
  const mon = cursor.item;
  return (
    <div className="console-duo" data-family="3ds" {...cursor.keys}>
      <Data mon={mon} />
      <Lower>
        <Head w={320} left={label} right={`${mons.length}`} />
        {cursor.rows.map(({ item, index }, k) => (
          <K
            key={item.id}
            row={index}
            to={`/pokemon/${item.slug}`}
            onPoint={() => cursor.point(index)}
            x={10}
            y={34 + k * 35}
            w={300}
            h={32}
            c={index === cursor.at ? 'yrw on' : 'yrw'}
          >
            <span>{number(item)}</span>
            <Sprite mon={item} view="icon" z={26} />
            <span className="cut near">{item.name}</span>
          </K>
        ))}
        {!mons.length && (
          <P x={20} y={44} w={280}>
            {empty}
          </P>
        )}
        <Foot>
          <K to="/ask" x={8} y={3} w={90} h={24} c="ybt">
            Search
          </K>
          <K
            onPress={() => cursor.step(-5)}
            label="Up the list"
            x={124}
            y={3}
            w={34}
            h={24}
            c="ybt"
          >
            ▲
          </K>
          <K
            onPress={() => cursor.step(5)}
            label="Down the list"
            x={162}
            y={3}
            w={34}
            h={24}
            c="ybt"
          >
            ▼
          </K>
          <BackKey to="/games" x={222} y={3} w={90} h={24} c="ybt">
            Back
          </BackKey>
        </Foot>
      </Lower>
    </div>
  );
}

function Data({ mon }: { mon: Mon | undefined }) {
  const { label } = useWorld();
  const entry = useEntry(mon);
  return (
    <Upper>
      <Head w={400} left="Pokédex" right={label} />
      {mon && (
        <>
          <Sprite mon={mon} view="model" x={96} y={222} z={176} />
          <B x={188} y={36} w={204} h={86} c="ypn">
            <Name x={12} y={6} w={146} size={21} c="lg">
              {mon.name}
            </Name>
            <T r={12} y={10}>
              {number(mon)}
            </T>
            <T x={12} y={32}>
              {entry.kind && `${entry.kind} Pokémon`}
            </T>
            {mon.types.map((type, i) => (
              <Chip
                key={type}
                type={type}
                x={12 + i * 62}
                y={58}
                w={58}
                h={16}
              />
            ))}
          </B>
          <B x={188} y={128} w={204} h={104} c="ypn">
            <P x={12} y={6} w={184} lines={3} c="sm">
              {entry.text}
            </P>
            <T x={12} y={78}>
              {entry.height && `${entry.height}, ${entry.weight}`}
            </T>
          </B>
        </>
      )}
    </Upper>
  );
}

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

function Status({ mon }: { mon: Mon }) {
  const { game } = useWorld();
  const [worst] = weaknesses(game, mon);
  return (
    <Upper>
      <Head
        w={400}
        left={mon.name}
        right={`Lv. ${levelled(game, mon).level}`}
      />
      <Sprite mon={mon} view="model" x={96} y={222} z={176} />
      <B x={190} y={36} w={202} h={196} c="ypn">
        {STATS.map((name, i) => (
          <span key={name}>
            <T x={12} y={8 + i * 23}>
              {name}
            </T>
            <Hp
              x={80}
              y={15 + i * 23}
              w={76}
              h={6}
              share={mon.stats[i] / 160}
              c="yst"
            />
            <T r={10} y={8 + i * 23}>
              {mon.stats[i]}
            </T>
          </span>
        ))}
        <B x={10} y={150} w={180} h={1} c="rule" />
        <Name x={12} y={160} w={88}>
          {mon.abilities[0]?.name ?? 'No ability'}
        </Name>
        <T r={10} y={160}>
          {worst ? `${getDisplayName(worst.type)} ${worst.by}×` : 'No weakness'}
        </T>
      </B>
    </Upper>
  );
}

export function Entry({ mon }: { mon: Mon }) {
  const { game } = useWorld();
  const place = placeOf(game, mon);
  const from = game.mon.get(mon.from);
  const [worst] = weaknesses(game, mon);
  const pages = [
    [
      'Habitat',
      place?.name ?? (game.places.length ? 'Not in the wild' : 'Unrecorded'),
      place ? `/location/${place.slug}` : `/pokemon/${mon.slug}?tab=locations`,
    ],
    ['Moves', 'All it can learn', `/dex?kind=moves&learner=${mon.slug}`],
    [
      'Family',
      from
        ? `Evolves from ${from.name}`
        : mon.from
          ? 'Not in this game'
          : 'The first of its line',
      `/pokemon/${mon.slug}?tab=evolution`,
    ],
    [
      'Battle',
      worst ? `Weak to ${getDisplayName(worst.type)}` : 'No weakness',
      `/battle/${mon.slug}`,
    ],
  ];
  return (
    <div className="console-duo" data-family="3ds">
      <Data mon={mon} />
      <Lower>
        <Head w={320} left={mon.name} />
        {pages.map(([name, note, to], k) => (
          <K key={name} to={to} x={10} y={36 + k * 43} w={300} h={39} c="yrw">
            <span className="lg">{name}</span>
            <span className="cut sm">{note}</span>
          </K>
        ))}
        <Foot>
          <BackKey to="/dex" x={222} y={3} w={90} h={24} c="ybt">
            Back
          </BackKey>
        </Foot>
      </Lower>
    </div>
  );
}

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  return (
    <div className="console-duo" data-family="3ds">
      {mon ? (
        <Status mon={mon} />
      ) : (
        <Upper>
          <Head w={400} left="Pokémon" />
          <B x={60} y={90} w={280} h={60} c="ypn">
            <T x={0} y={20} w={280} c="mid-text">
              Nobody is with you yet.
            </T>
          </B>
        </Upper>
      )}
      <Lower>
        <Head
          w={320}
          left="Pokémon"
          right={mons.length ? warning(game, mons) : ''}
        />
        {Array.from({ length: 6 }, (_, k) => {
          const one = mons[k] as Mon | undefined;
          const spot = {
            x: 6 + (k % 2) * 156,
            y: 34 + (k >> 1) * 58,
            w: 152,
            h: 54,
          };
          if (!one) return <B key={k} {...spot} c="yps none" />;
          const { level, hp } = levelled(game, one);
          return (
            <K
              key={one.form}
              row={k}
              to={`/pokemon/${one.slug}`}
              onPoint={() => setAt(k)}
              {...spot}
              c={k === at ? 'yps on' : 'yps'}
            >
              <Sprite mon={one} view="icon" x={27} y={48} z={42} />
              <Name x={52} y={3} w={90}>
                {one.name}
              </Name>
              <T x={52} y={20}>
                Lv. {level}
              </T>
              <T r={10} y={20}>
                {hp}
              </T>
              <Hp x={52} y={42} w={90} h={6} />
            </K>
          );
        })}
        <Foot>
          <K to="/battle" x={8} y={3} w={120} h={24} c="ybt">
            Try a battle
          </K>
          <K to="/dex" x={222} y={3} w={90} h={24} c="ybt">
            The Dex
          </K>
        </Foot>
      </Lower>
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  const { game } = useWorld();
  const { foe, me, hits, at, left, says } = fight;
  const mine = me && levelled(game, me);
  return (
    <div className="console-duo" data-family="3ds">
      <Upper>
        <Backdrop
          type={foe.types[0]}
          w={400}
          h={240}
          horizon={108}
          stands={[
            { x: 296, y: 160, r: 74 },
            { x: 104, y: 214, r: 104 },
          ]}
        />
        <Sprite mon={foe} view="model" x={296} y={164} z={136} />
        {me && (
          <Sprite mon={me} view="model" x={104} y={222} z={150} c="flip" />
        )}
        <B x={10} y={10} w={156} h={36} c="yhp">
          <Name x={12} y={1} w={78}>
            {foe.name}
          </Name>
          <T r={12} y={1}>
            Lv. 50
          </T>
          <Hp x={12} y={24} w={132} h={6} share={left} />
        </B>
        {me && mine && (
          <B x={236} y={164} w={156} h={48} c="yhp">
            <Name x={12} y={1} w={78}>
              {me.name}
            </Name>
            <T r={12} y={1}>
              Lv. {mine.level}
            </T>
            <Hp x={12} y={22} w={132} h={6} />
            <T r={12} y={27}>
              {mine.hp}/{mine.hp}
            </T>
          </B>
        )}
        <B x={0} y={216} w={400} h={24} c="yft">
          <Name x={14} y={2} w={372} c="w">
            {says.join(' ')}
          </Name>
        </B>
      </Upper>
      <Lower c="xy yb">
        <T x={12} y={6} c="w">
          {foe.name} is{' '}
          {foe.types.map((type) => getDisplayName(type)).join(' and ')}
        </T>
        {hits.map(({ move, fixed, ...share }, k) => (
          <K
            key={move.id}
            row={k}
            pressed={k === at}
            onPress={() => fight.attack(k)}
            onPoint={() => fight.point(k)}
            x={10 + (k % 2) * 152}
            y={32 + (k >> 1) * 76}
            w={148}
            h={70}
            c={k === at ? 'ymv on' : 'ymv'}
            s={{ ['--c' as string]: colourOf(move.type) }}
          >
            <T x={4} y={5} w={140} c="w mid-text cut">
              {move.name}
            </T>
            <Chip type={move.type} c="chp ln" x={12} y={28} w={56} h={15} />
            <T r={12} y={25} c="w">
              {move.pp}/{move.pp}
            </T>
            <T x={0} y={47} w={148} c="w mid-text">
              {fixed
                ? fixed === 'set'
                  ? 'A set amount'
                  : 'It varies'
                : percentOf(share)}
            </T>
          </K>
        ))}
        {!hits.length && (
          <P x={14} y={40} w={290} c="w">
            {fight.none}
          </P>
        )}
        {fight.swap ? (
          <K onPress={fight.swap} x={10} y={192} w={190} h={38} c="ybt big">
            Send in another
          </K>
        ) : (
          <K to={fight.next.to} x={10} y={192} w={190} h={38} c="ybt big">
            {fight.next.label}
          </K>
        )}
        <BackKey to="/battle" x={208} y={192} w={102} h={38} c="ybt big">
          Back
        </BackKey>
      </Lower>
    </div>
  );
}
