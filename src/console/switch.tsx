import type React from 'react';
import { useState, useSyncExternalStore } from 'react';
import { percentOf } from '../data/battle';
import type { Mon } from '../data/decode';
import { getDisplayName } from '../Utils/text';
import { Backdrop } from '../Components/Backdrop';
import { Chip, Hp, K, Sprite, colourOf, useCursor, useWorld } from './draw';
import {
  AMOUNT,
  levelled,
  useEntry,
  warning,
  weaknesses,
  type Fight,
} from './facts';

/** Let's Go to Champions: one wide picture that reflows on a phone. */
const Types = ({ mon }: { mon: Mon }) => (
  <div className="tr">
    {mon.types.map((type) => (
      <Chip key={type} type={type} />
    ))}
  </div>
);

const STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
export const Stats = ({ mon }: { mon: Mon }) => (
  <div>
    {STATS.map((name, i) => (
      <div key={name} className="srow">
        <span>{name}</span>
        <Hp share={mon.stats[i] / 160} c="st" />
        <b>{mon.stats[i]}</b>
      </div>
    ))}
  </div>
);

/** Two rows of books on a phone, three of four where there is room. */
const wide = () => matchMedia('(min-width: 1024px)');
const booksThatFit = () => (wide().matches ? 12 : 6);
const watchWidth = (onChange: () => void) => {
  const query = wide();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export function Dex({ mons }: { mons: Mon[] }) {
  const { label, empty } = useWorld();
  const fits = useSyncExternalStore(watchWidth, booksThatFit);
  const cursor = useCursor(mons, fits);
  return (
    <div className="sv ph" {...cursor.keys}>
      <div className="phb">
        <b>Pokédex</b>
        <span>
          {label}, {mons.length} Pokémon
        </span>
        <span className="turn">
          <K label="Earlier in the Pokédex" onPress={() => cursor.step(-fits)}>
            ◀
          </K>
          <K label="Later in the Pokédex" onPress={() => cursor.step(fits)}>
            ▶
          </K>
        </span>
      </div>
      <div className="svd">
        <div className="books">
          {cursor.rows.map(({ item, index }) => (
            <K
              key={item.id}
              row={index}
              to={`/pokemon/${item.slug}`}
              onPoint={() => cursor.point(index)}
              c={`book ${index === cursor.at ? 'on' : ''}`}
            >
              <span className="n">{item.number || item.id}</span>
              <Sprite mon={item} z={92} c="f-bk" />
              <span className="nm">{item.name}</span>
            </K>
          ))}
          {!mons.length && <p>{empty}</p>}
        </div>
        {cursor.item && <Cover mon={cursor.item} />}
      </div>
    </div>
  );
}

function Cover({ mon }: { mon: Mon }) {
  const entry = useEntry(mon);
  return (
    <article className="cover">
      <div className="art">
        <Sprite mon={mon} view="model" z={260} />
      </div>
      <h2>{mon.name}</h2>
      <p className="sub">
        {entry.kind && `${entry.kind} Pokémon, `}No. {mon.number || mon.id}
      </p>
      <p className="words">{entry.text}</p>
      <Types mon={mon} />
    </article>
  );
}

export function Entry({ mon }: { mon: Mon }) {
  const { game } = useWorld();
  const entry = useEntry(mon);
  const [worst] = weaknesses(game, mon);
  return (
    <div className="sv ph">
      <div className="phb">
        <b>Pokédex</b>
        <span>{entry.height && `${entry.height}, ${entry.weight}`}</span>
      </div>
      <div className="svd even">
        <Cover mon={mon} />
        <div className="side">
          <h2>In battle</h2>
          <Stats mon={mon} />
          <p>
            {worst
              ? `${getDisplayName(worst.type)} moves hit it ${worst.by === 4 ? 'four times' : 'twice'} as hard.`
              : 'No type has the better of it.'}
          </p>
          <K to={`/battle/${mon.slug}`} c="big">
            Try a battle
          </K>
          <K to={`/dex?kind=moves&learner=${mon.slug}`} c="big plain">
            All its moves
          </K>
        </div>
      </div>
    </div>
  );
}

export function Team({ mons }: { mons: Mon[] }) {
  const { game } = useWorld();
  const [at, setAt] = useState(0);
  const mon = mons[Math.min(at, mons.length - 1)] as Mon | undefined;
  return (
    <div className="sv svt">
      <div className="col">
        {mons.map((one, k) => (
          <K
            key={one.form}
            row={k}
            to={`/pokemon/${one.slug}`}
            onPoint={() => setAt(k)}
            c={k === at ? 'pill on' : 'pill'}
          >
            <Sprite mon={one} z={60} />
            <span className="g">
              <b>{one.name}</b>
              <Hp />
            </span>
            <span>Lv. {levelled(game, one).level}</span>
          </K>
        ))}
        {!mons.length && (
          <K to="/dex" c="pill">
            <span className="g">
              <b>Nobody is with you yet</b>
            </span>
          </K>
        )}
      </div>
      <div className="stand">
        {mon && <Sprite mon={mon} view="model" z={380} />}
      </div>
      {mon && (
        <div className="side">
          <h2>{mon.name}</h2>
          <Types mon={mon} />
          <Stats mon={mon} />
          <p>{warning(game, mons)}</p>
          <K to="/battle" c="big">
            Try a battle
          </K>
        </div>
      )}
    </div>
  );
}

const EFFECT: Record<number, string> = {
  0: 'No effect',
  0.25: 'Not very effective',
  0.5: 'Not very effective',
  1: 'Effective',
  2: 'Super effective',
  4: 'Extremely effective',
};

export function Battle({
  fight,
  className = 'sv svb',
  children,
}: {
  fight: Fight;
  className?: string;
  children?: React.ReactNode;
}) {
  const { game } = useWorld();
  const { foe, me, hits, at, left, says } = fight;
  return (
    <div className={className}>
      <Backdrop type={foe.types[0]} w={1200} h={820} horizon={300} c="all" />
      <div className="foe">
        <b>{foe.name}</b>
        <span>Lv. 50</span>
        <Hp share={left} />
      </div>
      <div className="arena">
        <span className="f1">
          <Sprite mon={foe} view="model" z={280} />
        </span>
        {me && (
          <span className="f2">
            <Sprite mon={me} view="model" z={310} c="flip" />
          </span>
        )}
      </div>
      {children}
      <p className="says" aria-live="polite">
        {says.join(' ')}
      </p>
      <div className="mvs">
        {hits.map(({ move, effect, fixed, ...share }, k) => (
          <K
            key={move.id}
            row={k}
            pressed={k === at}
            onPress={() => fight.attack(k)}
            onPoint={() => fight.point(k)}
            c={k === at ? 'mv on' : 'mv'}
          >
            <i style={{ background: colourOf(move.type) }} />
            <span className="g">
              <b>{move.name}</b>
              <small>
                {fixed
                  ? `Takes ${AMOUNT[fixed]}`
                  : `${EFFECT[effect]}, ${percentOf(share)}`}
              </small>
            </span>
            <span>
              {move.pp}/{move.pp}
            </span>
          </K>
        ))}
        {me && !hits.length && <p>{fight.none}</p>}
        {fight.swap ? (
          <K onPress={fight.swap} c="mv alt">
            <b>Send in another</b>
          </K>
        ) : (
          <K to="/team" c="mv alt">
            <b>Your team</b>
          </K>
        )}
      </div>
      {me && (
        <div className="me">
          <b>{me.name}</b>
          <span>Lv. {levelled(game, me).level}</span>
          <Hp />
        </div>
      )}
    </div>
  );
}
