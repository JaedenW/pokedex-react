import type { Mon } from '../data/decode';
import { getDisplayName } from '../Utils/text';
import { Backdrop } from '../Components/Backdrop';
import {
  BackKey,
  B,
  Ball,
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
  Says,
} from './draw';
import {
  levelled,
  placeOf,
  useEntry,
  useLevelMoves,
  warning,
  weaknesses,
  type Fight,
} from './facts';

/** Diamond to SoulSilver: two 256 by 192 screens, the lower one for touch. */
const W = 256;
const H = 192;

export function Dex({ mons }: { mons: Mon[] }) {
  const { game, label } = useWorld();
  const cursor = useCursor(mons, 7);
  const mon = cursor.item;
  return (
    <div className="console-duo" {...cursor.keys}>
      <Glass w={W} h={H} c="dsx dxbg">
        <B x={0} y={0} w={W} h={20} c="dxt" />
        <T x={8} y={3} c="w">
          POKéDEX
        </T>
        <T r={8} y={3} c="w">
          {label.toUpperCase()}
        </T>
        <B x={6} y={28} w={104} h={104} c="dxc" />
        {mon && <Sprite mon={mon} x={58} y={120} />}
        <B x={6} y={138} w={104} h={46} c="dwin">
          <T x={8} y={5}>
            LISTED
          </T>
          <T r={8} y={5}>
            {game.roster.length}
          </T>
          <T x={8} y={22}>
            SHOWN
          </T>
          <T r={8} y={22}>
            {mons.length}
          </T>
        </B>
        <B x={116} y={26} w={136} h={160} c="dwin">
          {cursor.rows.map(({ item, index }, k) => (
            <K
              key={item.id}
              row={index}
              to={`/pokemon/${item.slug}`}
              onPoint={() => cursor.point(index)}
              x={2}
              y={2 + k * 22}
              w={128}
              h={22}
              c={index === cursor.at ? 'dlr on' : 'dlr'}
            >
              <span>{number(item)}</span>
              <span className="cut">{item.name}</span>
            </K>
          ))}
          {!mons.length && (
            <P x={8} y={8} w={112}>
              Nothing is listed under that.
            </P>
          )}
        </B>
      </Glass>
      <Glass w={W} h={H} c="dsx dxbg">
        <B
          x={48}
          y={16}
          w={160}
          h={160}
          c="whl"
          s={{ transform: `rotate(${cursor.at * 12}deg)` }}
        />
        <B x={82} y={50} w={92} h={92} c="whc" />
        <T x={82} y={83} w={92} c="big mid-text">
          {mon ? number(mon) : '–'}
        </T>
        <K
          x={104}
          y={20}
          w={48}
          h={28}
          c="wb"
          label="Up the list"
          onPress={() => cursor.step(-1)}
        >
          ▲
        </K>
        <K
          x={104}
          y={144}
          w={48}
          h={28}
          c="wb"
          label="Down the list"
          onPress={() => cursor.step(1)}
        >
          ▼
        </K>
        <K to="/ask" x={4} y={4} w={60} h={30} c="dbt g">
          SEARCH
        </K>
        <K to="/dex?kind=moves" x={192} y={4} w={60} h={30} c="dbt y">
          MOVES
        </K>
        {mon && (
          <K
            to={`/pokemon/${mon.slug}`}
            x={4}
            y={158}
            w={60}
            h={30}
            c="dbt r"
            label={`OK, open ${mon.name}`}
          >
            OK
          </K>
        )}
        <BackKey to="/games" x={192} y={158} w={60} h={30} c="dbt b">
          BACK
        </BackKey>
      </Glass>
    </div>
  );
}

const STATS = ['HP', 'ATK', 'DEF', 'SP.A', 'SP.D', 'SPE'];

export function Entry({ mon }: { mon: Mon }) {
  const { game } = useWorld();
  const entry = useEntry(mon);
  const moves = useLevelMoves(mon);
  const place = placeOf(game, mon);
  const [worst] = weaknesses(game, mon);
  const from = game.mon.get(mon.from);
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="dsx dxbg">
        <B x={0} y={0} w={W} h={20} c="dxt" />
        <T x={8} y={3} c="w">
          POKéDEX
        </T>
        <T r={8} y={3} c="w">
          INFO
        </T>
        <B x={8} y={26} w={92} h={92} c="dxc" />
        <Sprite mon={mon} x={54} y={113} />
        <B x={106} y={26} w={144} h={92} c="dwin">
          <Name x={8} y={5} w={124}>
            {`${number(mon)} ${mon.name}`}
          </Name>
          <Name x={8} y={22} w={124}>
            {entry.kind && `${entry.kind} Pokémon`}
          </Name>
          {mon.types.map((type, i) => (
            <Chip
              key={type}
              type={type}
              c="dtag"
              x={8 + i * 40}
              y={41}
              w={36}
              h={12}
            />
          ))}
          <T x={8} y={57}>
            HT
          </T>
          <T r={8} y={57}>
            {entry.height}
          </T>
          <T x={8} y={73}>
            WT
          </T>
          <T r={8} y={73}>
            {entry.weight}
          </T>
        </B>
        <B x={8} y={124} w={242} h={62} c="dwin">
          <P x={10} y={4} w={222} lines={3}>
            {entry.text}
          </P>
        </B>
      </Glass>
      <Glass w={W} h={H} c="dsx dxbg">
        <K
          to={
            place
              ? `/location/${place.slug}`
              : `/pokemon/${mon.slug}?tab=locations`
          }
          x={8}
          y={12}
          w={116}
          h={46}
          c="dbt g two"
        >
          <b>AREA</b>
          <span className="cut">{place?.name ?? 'Not in the wild'}</span>
        </K>
        <K
          to={`/dex?kind=moves&learner=${mon.slug}`}
          x={132}
          y={12}
          w={116}
          h={46}
          c="dbt y two"
        >
          <b>MOVES</b>
          <span>
            {moves.length ? `${moves.length} by level` : 'Unrecorded'}
          </span>
        </K>
        <K
          to={`/pokemon/${mon.slug}?tab=evolution`}
          x={8}
          y={66}
          w={116}
          h={46}
          c="dbt b two"
        >
          <b>FAMILY</b>
          <span className="cut">
            {from
              ? `From ${from.name}`
              : mon.from
                ? 'Not in this game'
                : 'The first of it'}
          </span>
        </K>
        <K
          to={`/battle/${mon.slug}`}
          x={132}
          y={66}
          w={116}
          h={46}
          c="dbt r two"
        >
          <b>BATTLE</b>
          <span className="cut">
            {worst
              ? `${worst.by}× from ${getDisplayName(worst.type)}`
              : 'No weakness'}
          </span>
        </K>
        <B x={8} y={120} w={152} h={64} c="dwin">
          {STATS.map((name, i) => (
            <span key={name}>
              <T x={8 + (i > 2 ? 74 : 0)} y={6 + (i % 3) * 17}>
                {name}
              </T>
              <T r={i > 2 ? 8 : 80} y={6 + (i % 3) * 17}>
                {mon.stats[i]}
              </T>
            </span>
          ))}
        </B>
        <K
          to={`/compare?with=${mon.slug}`}
          x={168}
          y={120}
          w={80}
          h={28}
          c="dbt o"
        >
          COMPARE
        </K>
        <BackKey to="/dex" x={168} y={156} w={80} h={28} c="dbt b">
          BACK
        </BackKey>
      </Glass>
    </div>
  );
}

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const slots = Array.from({ length: 6 }, (_, i) => mons[i] as Mon | undefined);
  return (
    <div className="console-duo">
      <Glass w={W} h={H} c="dsx ptybg">
        {slots.map((mon, k) => {
          const spot = {
            x: 4 + (k % 2) * 126,
            y: 4 + (k >> 1) * 47 + (k % 2) * 5,
            w: 122,
            h: 43,
          };
          if (!mon) return <B key={k} {...spot} c="pty none" />;
          const { level, hp } = levelled(game, mon);
          return (
            <K
              key={mon.form}
              to={`/pokemon/${mon.slug}`}
              {...spot}
              c={k ? 'pty' : 'pty on'}
            >
              <Ball x={5} y={8} w={14} h={14} />
              <Sprite mon={mon} view="icon" x={40} y={35} z={36} />
              <Name x={54} y={2} w={60}>
                {mon.name.toUpperCase()}
              </Name>
              <Hp x={54} y={18} w={60} h={5} />
              <T x={6} y={24}>
                Lv{level}
              </T>
              <T r={6} y={24}>
                {hp}/{hp}
              </T>
            </K>
          );
        })}
        <B x={2} y={152} w={252} h={38} c="dmsg">
          <T x={12} y={10}>
            {mons.length ? warning(game, mons) : 'Nobody is on your team yet.'}
          </T>
        </B>
      </Glass>
      <Glass w={W} h={H} c="dsx ptybg">
        {slots.map((mon, k) => {
          const spot = {
            x: 24 + (k % 2) * 116,
            y: 8 + (k >> 1) * 46,
            w: 92,
            h: 40,
          };
          return mon ? (
            <K
              key={mon.form}
              to={`/pokemon/${mon.slug}`}
              {...spot}
              label={mon.name}
              c={k ? 'pbtn' : 'pbtn on'}
            >
              <Sprite mon={mon} view="icon" x={46} y={40} z={40} />
            </K>
          ) : (
            <B key={k} {...spot} c="pbtn none" />
          );
        })}
        <K to="/dex" x={4} y={152} w={120} h={34} c="dbt g">
          OPEN THE DEX
        </K>
        <K to="/battle" x={132} y={152} w={120} h={34} c="dbt r">
          TRY A BATTLE
        </K>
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
      <Glass w={W} h={H} c="dsx">
        <Backdrop
          type={foe.types[0]}
          w={W}
          h={146}
          horizon={56}
          stands={[
            { x: 194, y: 80, r: 56 },
            { x: 58, y: 142, r: 80 },
          ]}
          shades={16}
        />
        <Sprite mon={foe} x={194} y={86} />
        {me && <Sprite mon={me} view="back" x={62} y={146} />}
        <B x={0} y={22} w={118} h={34} c="hbx foe">
          <Name x={8} y={3} w={66}>
            {foe.name.toUpperCase()}
          </Name>
          <T r={14} y={3}>
            Lv50
          </T>
          <T x={30} y={18} c="hpl">
            HP
          </T>
          <Hp x={46} y={21} w={56} h={6} share={left} />
        </B>
        {me && mine && (
          <B x={134} y={94} w={122} h={46} c="hbx">
            <Name x={16} y={3} w={66}>
              {me.name.toUpperCase()}
            </Name>
            <T r={6} y={3}>
              Lv{mine.level}
            </T>
            <T x={42} y={18} c="hpl">
              HP
            </T>
            <Hp x={58} y={21} w={56} h={6} />
            <T r={8} y={27}>
              {mine.hp}/ {mine.hp}
            </T>
          </B>
        )}
        <B x={2} y={146} w={252} h={44} c="dmsg">
          <B x={12} y={4} w={226}>
            <Says lines={says} w={226} />
          </B>
        </B>
      </Glass>
      <Glass w={W} h={H} c="dsx tchbg">
        <T x={8} y={4} c="w">
          {hits.length ? 'Best move first. Tap one to use it.' : fight.none}
        </T>
        {hits.map(({ move }, k) => (
          <K
            key={move.id}
            row={k}
            pressed={k === at}
            onPress={() => fight.attack(k)}
            onPoint={() => fight.point(k)}
            x={6 + (k % 2) * 125}
            y={22 + (k >> 1) * 62}
            w={119}
            h={56}
            c={k === at ? 'mvb on' : 'mvb'}
            s={{ ['--c' as string]: colourOf(move.type) }}
          >
            <T x={0} y={8} w={111} c="mid-text cut">
              {move.name}
            </T>
            <Chip type={move.type} c="dtag" x={6} y={31} w={40} h={13} />
            <T r={5} y={30}>
              PP {move.pp}/{move.pp}
            </T>
          </K>
        ))}
        {fight.swap ? (
          <K onPress={fight.swap} x={12} y={150} w={232} h={36} c="dbt b lg">
            SWITCH POKéMON
          </K>
        ) : (
          <K to={fight.next.to} x={12} y={150} w={232} h={36} c="dbt b lg">
            {fight.next.label.toUpperCase()}
          </K>
        )}
      </Glass>
    </div>
  );
}
