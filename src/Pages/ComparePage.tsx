import { Link as PlainLink, useLocation, useSearchParams } from 'react-router';
import type { GameIndex, Learnsets, Mon } from '../data/decode';
import { STATS } from '../data/filters';
import { currentTeam, saveTeam, useTeams } from '../data/teams';
import { useGameIndex, useLearnsets } from '../data/load';
import { speciesOf } from '../data/team';
import { alongside } from '../data/trail';
import { effectLabel } from '../data/battle';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { announce } from '../Utils/announce';
import { cn } from '../Utils/cn';
import { useSelection } from '../Utils/selection';
import { MAX_TEAM, parseTeam, serializeTeam } from '../Utils/teamPlan';
import { getDisplayName, versionGroupLabel } from '../Utils/text';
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
          key={mon.id}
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
  return (mons: { slug: string }[]) =>
    alongside(
      mons.length
        ? `/compare?with=${mons.map((mon) => mon.slug).join(',')}`
        : '/compare',
      pathname + search
    );
}

function Compare({ mons, game }: { mons: Mon[]; game: GameIndex }) {
  const { game: selected } = useSelection();
  const { learnsets } = useLearnsets(selected);
  const linkTo = useLinkTo();
  const members = parseTeam(useTeams()[selected ?? ''] ?? null);
  const columns = {
    gridTemplateColumns: `repeat(${mons.length}, minmax(0, 1fr))`,
  };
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
      <ul className="mt-6 grid gap-3 sm:gap-4" style={columns}>
        {mons.map((mon) => (
          <li
            key={mon.id}
            style={typeStyle(mon.types[0])}
            className="type-tile relative flex flex-col items-center rounded-frame px-2 pt-5 pb-5 text-center"
          >
            <PlainLink
              to={linkTo(mons.filter((other) => other !== mon))}
              replace
              aria-label={`Take ${mon.name} out`}
              className="absolute top-1 right-1 z-10 flex size-11 items-center justify-center rounded-full hover:bg-black/10"
            >
              <CloseIcon className="size-5" />
            </PlainLink>
            <Link
              to={`/pokemon/${mon.slug}`}
              className="flex w-full flex-col items-center"
            >
              <Art
                mon={mon}
                lazy={false}
                className="aspect-square w-full max-w-48"
              />
              <h2 className="mt-2 max-w-full t-small font-bold break-words sm:t-h2">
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
                    key={mons[index].id}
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
                <th scope="col" className="p-2 text-left t-small text-muted">
                  Attack
                </th>
                {mons.map((mon) => (
                  <th
                    key={mon.id}
                    scope="col"
                    className="px-1 py-2 t-small break-words"
                  >
                    {mon.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.types
                .filter((type) => mons.some((mon) => game.taken(type, mon) > 1))
                .map((type) => (
                  <tr key={type} className="border-t border-line">
                    <th scope="row" className="p-2 text-left">
                      <TypeBadge name={type} size="sm" />
                    </th>
                    {mons.map((mon) => (
                      <td key={mon.id} className="p-2 t-small">
                        <Effect value={game.taken(type, mon)} />
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {learnsets && mons.length > 1 && (
        <section className="mt-10 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
          <MoveFacts mons={mons} game={game} learnsets={learnsets} />
        </section>
      )}
      <div className="mt-8 flex flex-wrap gap-2">
        {selected &&
          members.length < MAX_TEAM &&
          mons
            .filter((mon) => !members.some((m) => m.name === mon.slug))
            .map((mon) => (
              <button
                key={mon.id}
                type="button"
                onClick={() => {
                  // read afresh: two may be added before this is drawn again
                  const now = parseTeam(currentTeam(selected));
                  saveTeam(
                    selected,
                    serializeTeam([...now, { name: mon.slug, moves: [] }])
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
  // two forms are one species, and stand here once
  const mons = [
    ...new Set(slugs.flatMap((slug) => speciesOf(game, slug) ?? [])),
  ];
  const absent = slugs.filter((slug) => !speciesOf(game, slug));
  useDocumentTitle('Compare');

  return (
    <Page>
      {absent.length > 0 && (
        <p className="mb-6 frame px-5 py-3 t-body">
          Not in {selected ? versionGroupLabel(selected) : 'any game'}:{' '}
          {absent.map((slug) => getDisplayName(slug)).join(', ')}.
        </p>
      )}
      {mons.length > 0 && <Compare mons={mons} game={game} />}
      {mons.length < MOST && (
        <section className={cn(mons.length > 0 && 'mt-10')}>
          <Heading
            as={mons.length ? 'h2' : 'h1'}
            title={mons.length ? 'Add another' : 'Compare Pokémon'}
            note={
              mons.length
                ? undefined
                : 'Pick up to four and see them side by side.'
            }
          />
          <PickOne
            mons={game.roster.filter((mon) => !mons.includes(mon))}
            all={game.mons.filter((mon) => !mons.includes(mon))}
            to={(mon) => linkTo([...mons, mon])}
            replace
          />
        </section>
      )}
    </Page>
  );
}
