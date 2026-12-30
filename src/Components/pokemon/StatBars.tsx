import {
  STAT_COLOURS,
  STAT_LABELS,
  baseStatTotal,
  statRange,
} from '../../Utils/stats';
import type { PokemonStat } from '../../types/pokeapi';

// the highest base stat in the games is 255
const MAX_BASE = 255;

export default function StatBars({
  stats,
  generation,
  ranges,
}: {
  stats: PokemonStat[];
  generation: number | null;
  /** Whether the usual stat formula holds in the selected game */
  ranges: boolean;
}) {
  const total = baseStatTotal(stats);
  // earlier games gave out base stats instead of EVs
  const evYield =
    generation && generation < 3 ? [] : stats.filter((s) => s.effort > 0);

  return (
    <div>
      <div className="grid grid-cols-[6rem_2.75rem_1fr] items-center gap-x-3 gap-y-2.5 sm:grid-cols-[6.5rem_3rem_1fr_7.5rem]">
        {/* column headings only exist once there is room for the range column */}
        <span className="hidden sm:block" />
        <span className="hidden sm:block" />
        <span className="hidden sm:block" />
        <span className="hidden text-right t-label text-pk-muted sm:block">
          {ranges && 'Lv.100 range'}
        </span>
        {stats.map(({ base_stat, stat }) => {
          const isHp = stat.name === 'hp';
          const [min, max] = statRange(base_stat, isHp, generation);
          return (
            <div key={stat.name} className="contents">
              <span className="t-small font-bold">
                {STAT_LABELS[stat.name] ?? stat.name}
              </span>
              <span className="text-right t-body">{base_stat}</span>
              <div className="relative h-4 overflow-hidden rounded-full border-[3px] border-pk-navy-deep bg-white shadow-[inset_0_2px_0_rgb(10_40_95/0.2)]">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${Math.min(100, (base_stat / MAX_BASE) * 100)}%`,
                    backgroundColor: STAT_COLOURS[stat.name] ?? '#a8a29e',
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/40" />
              </div>
              <span className="hidden text-right t-small text-pk-muted sm:block">
                {ranges && `${min}–${max}`}
              </span>
            </div>
          );
        })}
        <span className="t-small font-bold">Total</span>
        <span className="text-right t-body font-bold">{total}</span>
        <span />
        <span className="hidden sm:block" />
      </div>
      {evYield.length > 0 && (
        <p className="mt-4 t-small text-pk-muted">
          <span className="font-bold text-pk-ink">EV yield:</span>{' '}
          {evYield
            .map(
              (stat) =>
                `+${stat.effort} ${STAT_LABELS[stat.stat.name] ?? stat.stat.name}`
            )
            .join(', ')}
        </p>
      )}
    </div>
  );
}
