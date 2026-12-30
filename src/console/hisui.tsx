import { useState } from 'react';
import { useCatch } from '../Components/kit';
import type { Mon } from '../data/decode';
import { useMyTeam } from '../data/team';
import { getDisplayName } from '../Utils/text';
import { Hp, K, Sprite, useCursor, useWorld } from './draw';
import { levelled, useEntry, warning, weaknesses, type Fight } from './facts';
import { Battle as SwitchBattle, Stats } from './switch';

/** Legends: Arceus: a surveyor's notebook, ink and brush on paper. */
function Page({ mon }: { mon: Mon }) {
  const entry = useEntry(mon);
  return (
    <div className="pgl">
      <p className="no">Hisui Pokédex, No. {mon.number || mon.id}</p>
      <h2>{mon.name}</h2>
      <p className="sub">{entry.kind && `${entry.kind} Pokémon`}</p>
      <div className="ink">
        <Sprite mon={mon} view="model" z={280} />
      </div>
      <p className="words">{entry.text}</p>
    </div>
  );
}

export function Dex({ mons }: { mons: Mon[] }) {
  const { caught } = useWorld();
  const cursor = useCursor(mons, 9);
  return (
    <div className="la book2" {...cursor.keys}>
      {cursor.item ? (
        <Page mon={cursor.item} />
      ) : (
        <div className="pgl">
          <h2>Nothing by that name</h2>
        </div>
      )}
      <div className="pgr">
        <h3>Survey</h3>
        <ul>
          {cursor.rows.map(({ item, index }) => (
            <li key={item.id}>
              <K
                row={index}
                to={`/pokemon/${item.slug}`}
                onPoint={() => cursor.point(index)}
                c={index === cursor.at ? 'line on' : 'line'}
              >
                <span>{item.number || item.id}</span>
                <b>{item.name}</b>
                <i>{caught.has(item.id) ? 'Caught' : ''}</i>
              </K>
            </li>
          ))}
        </ul>
        <div className="turn">
          <K label="Earlier in the Pokédex" onPress={() => cursor.step(-9)}>
            ◀
          </K>
          <K label="Later in the Pokédex" onPress={() => cursor.step(9)}>
            ▶
          </K>
        </div>
      </div>
    </div>
  );
}

export function Entry({ mon }: { mon: Mon }) {
  const { game, caught } = useWorld();
  const mark = useCatch();
  const entry = useEntry(mon);
  const team = useMyTeam(game);
  const has = caught.has(mon.id);
  const from = game.mon.get(mon.from);
  const [worst] = weaknesses(game, mon);
  const facts = [
    ['Type', mon.types.map((type) => getDisplayName(type)).join(' and ')],
    ['Height', entry.height],
    ['Weight', entry.weight],
    ['Weak to', worst ? getDisplayName(worst.type) : 'Nothing'],
    ['Evolves from', from?.name ?? 'Nothing'],
  ];
  return (
    <div className="la book2">
      <Page mon={mon} />
      <div className="pgr">
        <h3>What we know</h3>
        <ul>
          {facts.map(([name, value]) => (
            <li key={name}>
              <span>{name}</span>
              <b>{value}</b>
            </li>
          ))}
        </ul>
        <h3>Your notes</h3>
        <ul className="chk">
          <li className={has ? 'd' : ''}>
            <K pressed={has} onPress={() => mark([mon], !has)} c="line">
              Caught
            </K>
          </li>
          <li className={team.some((t) => t.mon.slug === mon.slug) ? 'd' : ''}>
            <K to="/team" c="line">
              On the team
            </K>
          </li>
          <li>
            <K to={`/battle/${mon.slug}`} c="line">
              Plan a battle
            </K>
          </li>
        </ul>
        {has && <p className="stamp">Caught</p>}
      </div>
    </div>
  );
}

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  return (
    <div className="la sat">
      <div className="scroll">
        {mons.map((one, k) => (
          <K
            key={one.id}
            row={k}
            to={`/pokemon/${one.slug}`}
            onPoint={() => setAt(k)}
            c={k === at ? 'strip on' : 'strip'}
          >
            <Sprite mon={one} z={72} />
            <span className="g">
              <b>{one.name}</b>
              <Hp />
            </span>
            <span>Lv. {levelled(game, one).level}</span>
          </K>
        ))}
        {!mons.length && (
          <K to="/dex" c="strip">
            <span className="g">
              <b>The satchel is empty</b>
            </span>
          </K>
        )}
      </div>
      {mon && (
        <div className="pgr">
          <div className="ink">
            <Sprite mon={mon} view="model" z={230} />
          </div>
          <h2>{mon.name}</h2>
          <Stats mon={mon} />
          <p>{warning(game, mons)}</p>
        </div>
      )}
    </div>
  );
}

export function Battle({ fight }: { fight: Fight }) {
  // whoever is quicker goes first
  const { foe, me } = fight;
  const order = me
    ? me.stats[5] > foe.stats[5]
      ? [me, foe, me]
      : [foe, me, foe]
    : [foe];
  return (
    <SwitchBattle fight={fight} className="la lab">
      <div className="ord">
        <span>Order</span>
        {order.map((mon, i) => (
          <b key={i}>{mon.name}</b>
        ))}
      </div>
    </SwitchBattle>
  );
}
