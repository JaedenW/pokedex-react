import { useParams } from 'react-router';
import Link from '../Components/Link';
import { useVersionGroup } from '../api/pokeapi';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { useGameIndex } from '../data/load';
import { CheckIcon } from '../Components/Icons';
import DetailBanner from '../Components/DetailBanner';
import LinkChips from '../Components/LinkChips';
import { Page, Panel, StatTile, buttonClass } from '../Components/ui';
import { baseGame, generationNumber } from '../Utils/games';
import { useSelection } from '../Utils/selection';
import {
  formatGeneration,
  getDisplayName,
  versionGroupLabel,
  versionLabel,
} from '../Utils/text';
import { typesInGeneration } from '../Utils/teamPlan';

export default function GamePage() {
  const { name: param = '' } = useParams();
  const group = useVersionGroup(param);
  const { name } = group; // the address may hold an id
  // DLC leaves out what it shares with its base game
  const base = useVersionGroup(baseGame(name));
  const regions = group.regions.length ? group.regions : base.regions;
  const methods = group.move_learn_methods.length
    ? group.move_learn_methods
    : base.move_learn_methods;
  const { shownGame: game, chooseGame } = useSelection();
  const index = useGameIndex(name);
  const label = versionGroupLabel(name);
  const generation = generationNumber(group.generation.name);
  useDocumentTitle(label);

  const selected = game === name;

  return (
    <Page>
      <DetailBanner
        eyebrow={
          <Link
            to={`/generation/${group.generation.name}`}
            className="underline underline-offset-2"
          >
            {formatGeneration(group.generation.name)}
          </Link>
        }
        title={label}
        // a single version only repeats the title
        subtitle={
          group.versions.length > 1 &&
          group.versions.map((v) => versionLabel(v.name)).join(', ')
        }
        badges={
          selected ? (
            <p className="inline-flex h-12 items-center gap-2 t-body font-bold">
              <CheckIcon className="size-5 text-good" />
              This is the game you are reading as
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void chooseGame(name)}
              className={buttonClass('primary', 'md')}
            >
              Use this game
            </button>
          )
        }
      />

      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Regional dex"
          value={index.dexes.length ? index.roster.length : '—'}
        />
        <StatTile label="Types" value={typesInGeneration(generation).length} />
        <StatTile label="Pokédexes" value={group.pokedexes.length} />
        <StatTile label="Regions" value={regions.length} />
      </dl>

      <div className="pairs">
        <Panel title="Pokédexes">
          <LinkChips
            emptyTitle="This game has no Pokédex of its own"
            items={group.pokedexes.map((p) => ({
              to: `/dex/${p.name}`,
              label: getDisplayName(p.name),
            }))}
          />
        </Panel>
        <Panel title="Regions">
          <LinkChips
            emptyTitle="No region is recorded for this game"
            items={regions.map((r) => ({
              to: `/region/${r.name}`,
              label: getDisplayName(r.name),
            }))}
          />
        </Panel>
        <Panel title="Ways to learn moves">
          <LinkChips
            emptyTitle="None are recorded for this game"
            items={methods.map((m) => ({
              to: `/guide/move-learn-method/${m.name}`,
              label: getDisplayName(m.name),
            }))}
          />
        </Panel>
        <Panel title="In this game">
          <div className="flex flex-wrap gap-2">
            {/* the Dex lists those of the game being read as */}
            {selected && index.moves.some((move) => move.tm) && (
              <Link
                to="/dex?kind=moves&by=tm"
                className={buttonClass('secondary', 'sm')}
              >
                TMs &amp; HMs
              </Link>
            )}
            <Link
              to={`/team?game=${name}`}
              className={buttonClass('secondary', 'sm')}
            >
              Plan a team
            </Link>
          </div>
        </Panel>
      </div>
    </Page>
  );
}
