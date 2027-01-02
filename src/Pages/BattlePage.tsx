import React from 'react';
import { useParams } from 'react-router';
import { bestAnswer, countersTo, effectLabel, type Hit } from '../data/battle';
import type { GameIndex, Learnsets, Mon } from '../data/decode';
import { useGameIndex, useLearnsets } from '../data/load';
import { isHere, useMyTeam, useTeammates } from '../data/team';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useSelection } from '../Utils/selection';
import { getDisplayName, versionGroupLabel, gameInWords } from '../Utils/text';
import { bestAt } from '../Components/pokemon/PokemonHero';
import Arena, { shareOf } from '../Components/Arena';
import { Art, Heading, Meter, TypeDot, typeStyle } from '../Components/kit';
import Link from '../Components/Link';
import PickOne from '../Components/PickOne';
import PokemonSprite from '../Components/PokemonSprite';
import { Matchups } from '../Components/TypeChart';
import TypeBadge from '../Components/TypeBadge';
import { EmptyState, Page, buttonClass } from '../Components/ui';
import Screen, { useDrawn } from '../console/Screen';

interface Fighter {
  mon: Mon;
  hit: Hit | undefined;
  /** The moves it was given */
  moves?: string[];
}

const FighterRow = ({
  mon,
  hit,
  waiting = false,
}: Fighter & { waiting?: boolean }) => (
  <li>
    <Link
      to={hit ? `/move/${hit.move.slug}` : `/pokemon/${mon.slug}`}
      className="flex min-h-20 items-center gap-4 row row-hover px-4 py-3 transition"
    >
      <PokemonSprite id={mon.form} className="size-16 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="t-h3">{mon.name}</span>
          <span className="flex items-center gap-2 t-small">
            {hit ? (
              <>
                <TypeDot type={hit.move.type} />
                {hit.move.name}
                {hit.fixed !== 'set' && `, ${effectLabel(hit.effect)}`}
              </>
            ) : waiting ? (
              'Working out its moves…'
            ) : (
              'No attack to use'
            )}
          </span>
        </span>
        {hit && (
          <span className="mt-2 flex items-center gap-4">
            <span className="flex-1">
              <Meter share={hit.high / 100} className="h-3" />
            </span>
            <span className="min-w-28 text-right t-body font-bold whitespace-nowrap">
              {shareOf(hit)}
            </span>
          </span>
        )}
      </span>
    </Link>
  </li>
);

/** What the opponent's best attack does to each of the team. */
function Back({
  game,
  foe,
  team,
  learnsets,
}: {
  game: GameIndex;
  foe: Mon;
  team: Mon[];
  learnsets: Learnsets | undefined;
}) {
  const learnset = learnsets?.get(foe.id);
  if (!learnset || !team.length) return null;
  const hits = team.map((mon) => ({
    mon,
    hit: bestAnswer(game, foe, mon, { learnset }),
  }));
  return (
    <section className="mt-10">
      <Heading
        title={`What ${foe.name} does back`}
        note="With the strongest move it could know"
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {hits.map(({ mon, hit }) => (
          <li key={mon.form} className="flex items-center gap-3 row px-4 py-2">
            <PokemonSprite id={mon.form} className="size-12 shrink-0" />
            <span className="min-w-0">
              <span className="block t-body font-bold">{mon.name}</span>
              <span className="t-small text-muted">
                {hit
                  ? `${hit.move.name} takes ${shareOf(hit)}`
                  : 'Nothing it knows can hurt'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Against({ game, foe }: { game: GameIndex; foe: Mon }) {
  const { game: selected } = useSelection();
  const { learnsets, missing } = useLearnsets(selected);
  const team = useMyTeam(game);
  const label = gameInWords(selected);
  const fighters: Fighter[] = team
    .map(({ member, mon }) => ({
      mon,
      moves: member.moves,
      hit: bestAnswer(game, mon, foe, {
        moves: member.moves,
        learnset: learnsets?.get(speciesId(game, mon)),
      }),
    }))
    .sort((a, b) => (b.hit?.likely ?? -1) - (a.hit?.likely ?? -1));
  const counters = React.useMemo(
    () => (learnsets ? countersTo(game, learnsets, foe) : []),
    [game, learnsets, foe]
  );
  const mine = fighters.find(({ hit }) => hit);
  const best = mine ?? counters[0];
  const praise = bestAt(game, foe);
  const drawn = useDrawn();
  // whoever can answer it: the team, or those who could stand in for it
  const sides: Fighter[] = mine || !counters.length ? fighters : counters;
  const lead = mine
    ? 'Send in'
    : !fighters.length
      ? 'Nothing does it better than'
      : counters.length
        ? 'Nothing on your team can hurt it, but this can'
        : 'On your team';

  return (
    <>
      <Screen
        name="battle"
        mon={foe}
        fighters={fighters.length ? fighters : counters}
      />
      {!drawn && sides.length > 0 ? (
        <Arena
          key={sides === counters ? 'others' : 'team'}
          game={game}
          foe={foe}
          fighters={sides}
          lead={lead}
          waiting={!learnsets && !missing}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <section
            style={typeStyle(foe.types[0])}
            className="on-colour flex items-end justify-between gap-2 overflow-hidden rounded-frame bg-(--type-deep) p-6 pr-0 text-white sm:p-8 sm:pr-2"
          >
            <div className="min-w-0 self-start">
              <p className="t-body">You are facing</p>
              <h1 className="mt-1 t-h1 text-balance break-words lg:max-xl:t-h2">
                {foe.name}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                {foe.types.map((type) => (
                  <TypeBadge key={type} name={type} />
                ))}
              </div>
              {praise && <p className="mt-4 max-w-56 t-small">{praise}</p>}
              <Link
                to="/battle"
                className={buttonClass('secondary', 'md', 'mt-5')}
              >
                Change opponent
              </Link>
            </div>
            {!drawn && (
              <Art
                mon={foe}
                lazy={false}
                className="-mr-2 -mb-6 size-36 shrink-0 sm:-mb-8 sm:size-56 lg:size-48 xl:size-56"
              />
            )}
          </section>
          <section
            style={typeStyle(best?.mon.types[0] ?? 'normal')}
            className="type-tile flex items-end justify-between overflow-hidden rounded-frame p-6 pr-0 sm:p-8 sm:pr-2"
          >
            <div className="min-w-0 self-start" aria-live="polite">
              {best?.hit ? (
                <>
                  <p className="t-body">{lead}</p>
                  <h2 className="mt-1 t-h1 break-words">{best.mon.name}</h2>
                  <p className="mt-3 max-w-60 t-h3">
                    {best.hit.move.name} takes {shareOf(best.hit)} of its health
                  </p>
                </>
              ) : (
                <p className="max-w-72 t-h3">
                  {missing
                    ? selected
                      ? `Nobody has recorded what anything learns in ${label}, so give your team its moves to see how they do.`
                      : 'Choose a game to see what beats it: moves differ from one to the next.'
                    : learnsets
                      ? 'Nothing on your team can hurt it.'
                      : 'Working it out…'}
                </p>
              )}
              {!selected && (
                <Link
                  to="/games"
                  className={buttonClass('primary', 'md', 'mt-5')}
                >
                  Choose a game
                </Link>
              )}
            </div>
            {best && !drawn && (
              <Art
                mon={best.mon}
                lazy={false}
                className="-mr-2 -mb-6 size-36 shrink-0 sm:-mb-8 sm:size-56 lg:size-48 xl:size-56"
              />
            )}
          </section>
        </div>
      )}

      {fighters.length > 0 && (
        <section className="mt-10">
          <Heading
            title="Your team, best answer first"
            note="At level 50 with average stats and nothing held"
          />
          <ul className="grid gap-3">
            {fighters.map((fighter) => (
              <FighterRow
                key={fighter.mon.form}
                {...fighter}
                waiting={!learnsets && !missing}
              />
            ))}
          </ul>
        </section>
      )}
      <Back
        game={game}
        foe={foe}
        team={team.map((t) => t.mon)}
        learnsets={learnsets}
      />
      {counters.length > 0 && (
        <section className="mt-10">
          <Heading
            title={`What beats it in ${label}`}
            note="Those that win fastest and last longest, at level 50"
          />
          <ul className="grid gap-3 lg:grid-cols-2">
            {counters.map((fighter) => (
              <FighterRow key={fighter.mon.id} {...fighter} />
            ))}
          </ul>
        </section>
      )}
      <section className="mt-10">
        <Heading title="What each type does to it" />
        <Matchups game={game} types={foe.types} />
      </section>
      {!fighters.length && selected && (
        <p className="mt-8 t-body text-muted">
          <Link to="/team" className="font-bold text-link underline">
            Start a team
          </Link>{' '}
          and it is lined up against {foe.name} here.
        </p>
      )}
    </>
  );
}

/** A form learns what its species does. */
const speciesId = (game: GameIndex, mon: Mon) =>
  game.monBySlug.get(mon.slug)?.id ?? mon.id;

export default function BattlePage() {
  const { foe: name } = useParams();
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  // a name, a number, or a form by its own name
  const usual = name
    ? (game.monBySlug.get(name) ?? game.mon.get(Number(name)))
    : undefined;
  const [form] = useTeammates(
    game,
    name && !usual ? [{ name, moves: [] }] : []
  );
  const foe = usual ?? (form && isHere(game, form.mon) ? form.mon : undefined);
  useDocumentTitle(foe ? `What beats ${foe.name}` : 'Battle');

  return (
    <Page>
      {foe ? (
        <Against key={foe.form} game={game} foe={foe} />
      ) : (
        <>
          <Heading
            as="h1"
            title="Who are you up against?"
            note="Pick one to see who to send in, and with which move."
          />
          {name && (
            <div className="mb-6">
              <EmptyState
                title={`${getDisplayName(name)} is not in ${selected ? versionGroupLabel(selected) : 'any game'}`}
              />
            </div>
          )}
          <PickOne
            mons={game.roster}
            all={game.mons}
            to={(mon) => `/battle/${mon.slug}`}
          />
        </>
      )}
    </Page>
  );
}
