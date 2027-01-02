import { Link as PlainLink, useLocation, useSearchParams } from 'react-router';
import type { GameIndex, Learnsets, Mon } from '../data/decode';
import { STATS } from '../data/filters';
import { currentTeam, saveTeam, useTeams } from '../data/teams';
import { useGameIndex, useLearnsets } from '../data/load';
import { matesIn, pageOf, speciesOf, useTeammates } from '../data/team';
import { alongside } from '../data/trail';
import { effectLabel } from '../data/battle';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useFocusAfter } from '../Hooks/useFocusAfter';
import { announce } from '../Utils/announce';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { MAX_TEAM, parseTeam, serializeTeam } from '../Utils/teamPlan';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
import PokemonSprite from '../Components/PokemonSprite';
import { Art, Heading, Meter, typeStyle } from '../Components/kit';
import { CloseIcon } from '../Components/Icons';
import Link from '../Components/Link';
import PickOne from '../Components/PickOne';
import TypeBadge from '../Components/TypeBadge';
import { Page, buttonClass } from '../Components/ui';
import Screen from '../console/Screen';

const BEST: Record<string, string> = {
  hp: 'has the most health',
  attack: 'hits hardest',
  defense: 'is the sturdiest',
  'sp-attack': 'has the strongest special moves',
  'sp-defense': 'takes special moves best',
  speed: 'is the quickest',
};

/** What sets one of them apart, by the stat it leads with most. */
function headline(mons: Mon[]) {
  if (mons.length < 2) return mons[0].name;
  const leads = STATS.flatMap(({ id }, k) => {
    const [first, second] = mons.toSorted((a, b) => b.stats[k] - a.stats[k]);
    const lead = first.stats[k] - second.stats[k];
    return lead ? [{ id, first, lead }] : [];
  }).sort((a, b) => b.lead - a.lead);
  if (!leads.length) return 'Nothing between them';
  return `${leads[0].first.name} ${BEST[leads[0].id]}`;
}

function MoveFacts({
  mons,
  game,
  learnsets,
}: {
  mons: Mon[];
  game: GameIndex;
  learnsets: Learnsets;
}) {
  const sets = mons.map((mon) => learnsets.get(mon.id)?.all ?? new Set());
  const known = (ids: Iterable<unknown>) =>
    [...ids].filter((id) => game.move.has(id as number)).length;
  const shared = known(
    [...sets[0]].filter((id) => sets.every((set) => set.has(id)))
  );
  return (
    <>
      <p className="row p-5">
        <span className="block t-h1">{shared}</span>
        <span className="t-body text-muted">
          moves {mons.length === 2 ? 'both' : `all ${mons.length}`} learn
        </span>
      </p>
      {mons.map((mon, index) => (
        <Link
          key={mon.form}
          to={`/dex?kind=moves&learner=${mon.slug}`}
          className="block row row-hover p-5 transition"
        >
          <span className="block t-h1">
            {known(
              [...sets[index]].filter((id) =>
                sets.every((set, other) => other === index || !set.has(id))
              )
            )}
          </span>
          <span className="t-body text-muted">only {mon.name} learns</span>
          <span className="mt-2 block t-small font-bold text-link">
            See all its moves
          </span>
        </Link>
      ))}
    </>
  );
}

const MOST = 4;
/** The address with other Pokémon in it, still led to by the same pages. */
function useLinkTo() {
  const { pathname, search } = useLocation();
  return (names: string[]) =>
    alongside(
      names.length ? `/compare?with=${names.join(',')}` : '/compare',
      pathname + search
    );
}

function Compare({
  mons,
  names,
  game,
  focusAfter,
  more,
}: {
  mons: Mon[];
  /** What each is called in the address, which says which form it is */
  names: string[];
  game: GameIndex;
  /** Where to go when what was pressed has gone */
  focusAfter: (...ids: string[]) => void;
  /** What comes straight after them */
  more?: React.ReactNode;
}) {
  const { game: selected } = useSelection();
  const { learnsets } = useLearnsets(selected);
  const linkTo = useLinkTo();
  const members = parseTeam(useTeams()[selected ?? ''] ?? null);
  const focusAfterKeeping = useFocusAfter(members.length);
  const columns = {
    gridTemplateColumns: `repeat(${mons.length}, minmax(0, 1fr))`,
  };
  const many = mons.length > 2;
  const worst = game.types
    .map((type) => ({ type, takes: mons.map((mon) => game.taken(type, mon)) }))
    .sort((a, b) => Math.min(...b.takes) - Math.min(...a.takes))[0];

  return (
    <>
      <Screen name="compare" mons={mons} />
      <Heading
        as="h1"
        title={headline(mons)}
        note={
          mons.length < 2
            ? 'Add another to see them side by side.'
            : Math.min(...worst.takes) > 1
              ? `${getDisplayName(worst.type)} moves trouble every one of them.`
              : 'There is no one type that troubles them all.'
        }
      />
      {/* more than two are too narrow for their names side by side on a phone */}
      <ul
        className={cn(
          'mt-6 grid gap-3 sm:gap-4',
          many && 'max-sm:grid-cols-2!'
        )}
        style={columns}
      >
        {mons.map((mon, index) => (
          <li
            key={mon.form}
            style={typeStyle(mon.types[0])}
            className="type-tile relative flex flex-col items-center rounded-frame px-2 pt-5 pb-5 text-center"
          >
            <PlainLink
              to={linkTo(names.filter((_, other) => other !== index))}
              replace
              onClick={() => {
                const next = names[index + 1] ?? names[index - 1];
                focusAfter(next ? `column-${next}` : '', 'add-another');
                announce(`${mon.name} taken out`);
              }}
              aria-label={`Take ${mon.name} out`}
              className="absolute top-1 right-1 z-10 flex size-11 items-center justify-center rounded-full hover:bg-black/10"
            >
              <CloseIcon className="size-5" />
            </PlainLink>
            <Link
              id={`column-${names[index]}`}
              to={pageOf({ member: { name: names[index], moves: [] }, mon })}
              className="flex w-full flex-col items-center"
            >
              <Art
                mon={mon}
                lazy={false}
                className="aspect-square w-full max-w-48"
              />
              <h2 className="mt-2 max-w-full t-small font-bold break-words sm:t-h3 lg:t-h2">
                {mon.name}
              </h2>
            </Link>
            <span className="mt-2 flex flex-wrap justify-center gap-1.5">
              {mon.types.map((type) => (
                <TypeBadge key={type} name={type} size="sm" />
              ))}
            </span>
          </li>
        ))}
      </ul>
      {more}
      {/* whose column is whose, once they no longer stand in one row */}
      {many && (
        <div
          aria-hidden="true"
          className="mt-8 -mb-6 grid gap-2 sm:hidden"
          style={columns}
        >
          {mons.map((mon) => (
            <PokemonSprite
              key={mon.form}
              id={mon.form}
              className="mx-auto size-14"
            />
          ))}
        </div>
      )}
      <dl className="mt-8 grid gap-1">
        {[...STATS, { id: 'total', label: 'Total' }].map(({ id, label }, k) => {
          const values = mons.map((mon) => mon.stats[k] ?? mon.total);
          const most = Math.max(...values);
          return (
            <div key={id} className="border-b border-line py-3">
              <dt className="mb-2 text-center t-small text-muted">{label}</dt>
              {/* in a grid of their own, so the label is centred over all */}
              <dd className="grid gap-2 sm:gap-4" style={columns}>
                {values.map((value, index) => (
                  <span
                    key={mons[index].form}
                    className="grid gap-1.5 text-center"
                  >
                    <span className="sr-only">{mons[index].name}: </span>
                    <span
                      className={cn(
                        't-h3',
                        value !== most && 'font-normal text-muted'
                      )}
                    >
                      {value}
                      {value === most && mons.length > 1 && (
                        <span className="sr-only">, the best</span>
                      )}
                    </span>
                    <Meter
                      share={value / (id === 'total' ? 720 : 160)}
                      fill={value === most ? 'bg-accent-text' : 'bg-muted'}
                    />
                  </span>
                ))}
              </dd>
            </div>
          );
        })}
      </dl>
      <section className="mt-10">
        <Heading
          title="What hits them"
          note="Types that do more than usual to at least one"
        />
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-center">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="w-20 px-1 py-2 text-left t-small text-muted sm:w-28"
                >
                  Attack
                </th>
                {mons.map((mon) => (
                  <th
                    key={mon.form}
                    scope="col"
                    className="px-1 py-2 t-small break-words"
                  >
                    <PokemonSprite
                      id={mon.form}
                      className="mx-auto mb-1 size-14"
                    />
                    <span className={cn(many && 'max-sm:sr-only')}>
                      {mon.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.types
                .filter((type) => mons.some((mon) => game.taken(type, mon) > 1))
                .map((type) => (
                  <tr key={type} className="border-t border-line">
                    <th scope="row" className="px-1 py-2 text-left">
                      <TypeBadge name={type} size="sm" />
                    </th>
                    {mons.map((mon) => (
                      <td key={mon.form} className="p-2 t-small">
                        <Effect value={game.taken(type, mon)} />
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* what a form of its own learns isn't in the index */}
      {learnsets &&
        mons.length > 1 &&
        mons.every((mon) => game.mon.get(mon.id) === mon) && (
          <section className="mt-10 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
            <MoveFacts mons={mons} game={game} learnsets={learnsets} />
          </section>
        )}
      <div
        id="keep-them"
        tabIndex={-1}
        className="mt-8 flex flex-wrap gap-2 outline-none"
      >
        {selected &&
          members.length < MAX_TEAM &&
          mons
            .map((mon, index) => ({ mon, name: names[index] }))
            .filter(({ name }) => !members.some((m) => m.name === name))
            .map(({ mon, name }) => (
              <button
                key={mon.form}
                type="button"
                onClick={() => {
                  focusAfterKeeping('keep-them');
                  // read afresh: two may be added before this is drawn again
                  const now = parseTeam(currentTeam(selected));
                  saveTeam(
                    selected,
                    serializeTeam([...now, { name, moves: [] }])
                  );
                  announce(`${mon.name} is on your team`);
                }}
                className={buttonClass('primary', 'md')}
              >
                Put {mon.name} on the team
              </button>
            ))}
      </div>
    </>
  );
}

export const Effect = ({ value }: { value: number }) => (
  <span
    className={cn(
      value > 1
        ? 'font-bold text-danger'
        : value < 1
          ? 'font-bold text-good'
          : 'text-muted'
    )}
  >
    <span aria-hidden="true">
      {value > 1
        ? `${value}×`
        : ({ 0: '0', 0.25: '¼', 0.5: '½' }[value] ?? '·')}
    </span>
    <span className="sr-only">{effectLabel(value)}</span>
  </span>
);

export default function ComparePage() {
  const { game: selected } = useSelection();
  const game = useGameIndex(selected);
  const [params] = useSearchParams();
  const linkTo = useLinkTo();
  const slugs = [
    ...new Set(params.get('with')?.split(',').filter(Boolean)),
  ].slice(0, MOST);
  const found = matesIn(
    game,
    useTeammates(
      game,
      slugs.map((name) => ({ name, moves: [] }))
    )
  );
  const mons = found.map(({ mon }) => mon);
  const names = found.map(({ member }) => member.name);
  const absent = slugs.filter(
    (slug) =>
      !names.includes(slug) &&
      !mons.some((mon) => mon === speciesOf(game, slug))
  );
  useDocumentTitle('Compare');
  const focusAfter = useFocusAfter(names.join());
  const picker = mons.length < MOST && (
    <section
      id="add-another"
      tabIndex={-1}
      className={cn('outline-none', mons.length > 0 && 'mt-10')}
    >
      <Heading
        as={mons.length ? 'h2' : 'h1'}
        title={mons.length ? 'Add another' : 'Compare Pokémon'}
        note={
          mons.length ? undefined : 'Pick up to four and see them side by side.'
        }
      />
      <PickOne
        mons={game.roster.filter((mon) => !mons.includes(mon))}
        all={game.mons.filter((mon) => !mons.includes(mon))}
        to={(mon) => linkTo([...names, mon.slug])}
        replace
        onPick={(mon) => {
          focusAfter(`column-${mon.slug}`);
          announce(`${mon.name} added`);
          document.querySelector('[data-scroll-root]')?.scrollTo({ top: 0 });
        }}
      />
    </section>
  );

  return (
    <Page>
      {absent.length > 0 && (
        <p className="mb-6 frame px-5 py-3 t-body">
          Not in {selected ? versionGroupLabel(selected) : 'any game'}:{' '}
          {absent.map((slug) => getDisplayName(slug)).join(', ')}.
        </p>
      )}
      {mons.length > 0 && (
        <Compare
          mons={mons}
          names={names}
          game={game}
          focusAfter={focusAfter}
          // one alone is waiting for another
          more={mons.length === 1 && picker}
        />
      )}
      {mons.length !== 1 && picker}
    </Page>
  );
}
