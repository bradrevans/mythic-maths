import React, { useMemo } from 'react';
import { Button } from '../components/common/Button';
import {
  computeAllDivisionStats,
  computeOperationBandStats,
  CROWN_144_RELIC_ID,
  getAttemptFactKey,
  getBandFluencyThresholdMs,
  goldRelicId,
  makeFactKey,
  makeOperationFactKey,
  silverRelicId,
} from '../engine/mastery';
import { getUnlockedPetVariants } from '../engine/petVariants';
import {
  AttemptRecord,
  CORE_TABLES,
  FactStatsSummary,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
} from '../engine/types';

export type TrophyTier = 'none' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

const TROPHY_TIER_RANK: Record<TrophyTier, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
  diamond: 5,
};

/**
 * Computes the aggregate trophy tier across a list of child tiers:
 * - 'none' if nothing has been started
 * - 'bronze' if at least one item is started, until every item is at least 'silver'
 * - otherwise the minimum tier across all items (so Diamond requires Diamond on all).
 */
export function aggregateTrophyTiers(tiers: TrophyTier[]): TrophyTier {
  if (tiers.length === 0 || tiers.every((t) => t === 'none')) return 'none';
  if (tiers.some((t) => TROPHY_TIER_RANK[t] < TROPHY_TIER_RANK.silver)) return 'bronze';

  let minRank = TROPHY_TIER_RANK.diamond;
  let minTier: TrophyTier = 'diamond';
  for (const tier of tiers) {
    const rank = TROPHY_TIER_RANK[tier];
    if (rank < minRank) {
      minRank = rank;
      minTier = tier;
    }
  }
  return minTier;
}

export function getDivisionTableTier(
  table: number,
  divisionStats: Record<string, FactStatsSummary> = {},
  attemptedKeys: Set<string> = new Set()
): TrophyTier {
  const tableStats = CORE_TABLES.map(
    (b) => divisionStats[makeOperationFactKey('division', table, b)]
  );
  const states = tableStats.map((s) => s?.state ?? 'UNSEEN');
  const anyAttempted = CORE_TABLES.some((b) =>
    attemptedKeys.has(makeOperationFactKey('division', table, b))
  );
  if (
    tableStats.every(
      (s) => s?.state === 'FLUENT' && (s.rollingMedianLatencyMs ?? Infinity) <= 2500
    )
  ) {
    return 'diamond';
  }
  if (states.every((s) => s === 'FLUENT')) return 'platinum';
  if (states.every((s) => s === 'STEADY_UNTIMED' || s === 'FLUENT')) return 'gold';
  if (states.every((s) => s !== 'UNSEEN')) return 'silver';
  if (anyAttempted || states.some((s) => s !== 'UNSEEN')) return 'bronze';
  return 'none';
}

export function getBandTrophyTier(
  stat?: FactStatsSummary,
  rawTotal = 0,
  band: NumberRangeBand = 20
): TrophyTier {
  if (!stat || stat.state === 'UNSEEN') {
    return rawTotal > 0 ? 'bronze' : 'none';
  }
  const diamondMs = getBandFluencyThresholdMs(band, 3500);
  if (stat.state === 'FLUENT' && (stat.rollingMedianLatencyMs ?? Infinity) <= diamondMs) {
    return 'diamond';
  }
  if (stat.state === 'FLUENT') return 'platinum';
  if (stat.state === 'STEADY_UNTIMED') return 'gold';
  if (stat.totalAttemptsCount >= 10 && stat.rollingAccuracy >= 0.7) return 'silver';
  return 'bronze';
}

export function getTableTrophyTier(
  table: number,
  relicSet: Set<string>,
  factStats: Record<string, FactStatsSummary> = {},
  attemptedKeys: Set<string> = new Set()
): TrophyTier {
  if (relicSet.has(goldRelicId(table))) return 'diamond';

  const coreKeys = CORE_TABLES.map((b) => makeFactKey(table, b));
  const states = coreKeys.map((k) => factStats[k]?.state ?? 'UNSEEN');

  if (states.every((s) => s === 'FLUENT')) return 'diamond';
  if (
    states.every((s) => s === 'FLUENT' || s === 'HESITANT' || s === 'STEADY_UNTIMED') &&
    states.some((s) => s === 'FLUENT' || s === 'HESITANT')
  ) {
    return 'platinum';
  }
  if (
    relicSet.has(silverRelicId(table)) ||
    states.every((s) => s === 'FLUENT' || s === 'HESITANT' || s === 'STEADY_UNTIMED')
  ) {
    return 'gold';
  }
  if (coreKeys.every((k, i) => states[i] !== 'UNSEEN' || attemptedKeys.has(k))) {
    return 'silver';
  }
  if (coreKeys.some((k, i) => states[i] !== 'UNSEEN' || attemptedKeys.has(k))) {
    return 'bronze';
  }
  return 'none';
}

const Sparkle: React.FC<{
  cx: number;
  cy: number;
  r: number;
  fill: string;
  delay?: string;
}> = ({ cx, cy, r, fill, delay = '0s' }) => (
  <path
    d={`M ${cx} ${cy - r} L ${cx + r * 0.28} ${cy - r * 0.28} L ${cx + r} ${cy} L ${cx + r * 0.28} ${cy + r * 0.28} L ${cx} ${cy + r} L ${cx - r * 0.28} ${cy + r * 0.28} L ${cx - r} ${cy} L ${cx - r * 0.28} ${cy - r * 0.28} Z`}
    fill={fill}
    className="animate-trophySparkle"
    style={{ animationDelay: delay }}
  />
);

export const TrophyGraphic: React.FC<{ tier: TrophyTier }> = ({ tier }) => {
  if (tier === 'diamond') {
    return (
      <g>
        <circle cx="11" cy="16" r="16" fill="#38BDF8" opacity="0.22" />
        <polygon
          points="11,-2 23,11 17,32 5,32 -1,11"
          fill="#38BDF8"
          stroke="#0284C7"
          strokeWidth="1.5"
        />
        <polygon points="11,1 18,11 11,27 4,11" fill="#E0F2FE" opacity="0.85" />
        <polygon points="11,1 23,11 18,11" fill="#DDD6FE" opacity="0.75" />
        <Sparkle cx={-1} cy={2} r={3.5} fill="#FFFFFF" delay="0s" />
        <Sparkle cx={22} cy={4} r={3} fill="#BAE6FD" delay="0.6s" />
        <Sparkle cx={19} cy={25} r={2.5} fill="#FFFFFF" delay="1.2s" />
      </g>
    );
  }
  if (tier === 'platinum') {
    return (
      <g>
        <circle cx="11" cy="16" r="14" fill="#A5B4FC" opacity="0.2" />
        <polygon
          points="11,0 22,12 17,32 5,32 0,12"
          fill="#E0E7FF"
          stroke="#6366F1"
          strokeWidth="1.5"
        />
        <polygon points="11,3 17,12 11,26 5,12" fill="#FFFFFF" opacity="0.88" />
        <Sparkle cx={0} cy={3} r={3} fill="#FFFFFF" delay="0.2s" />
        <Sparkle cx={21} cy={7} r={2.6} fill="#E0E7FF" delay="1.0s" />
      </g>
    );
  }
  if (tier === 'gold') {
    return (
      <g>
        <circle cx="11" cy="16" r="13" fill="#FBBF24" opacity="0.18" />
        <polygon
          points="11,0 22,12 17,32 5,32 0,12"
          fill="#FBBF24"
          stroke="#B45309"
          strokeWidth="1.5"
        />
        <polygon points="11,3 17,12 11,26 5,12" fill="#FEF08A" opacity="0.75" />
        <Sparkle cx={20} cy={4} r={2.8} fill="#FEF9C3" />
      </g>
    );
  }
  if (tier === 'silver') {
    return (
      <g>
        <polygon
          points="11,2 21,13 16,32 6,32 1,13"
          fill="#E2E8F0"
          stroke="#64748B"
          strokeWidth="1.5"
        />
        <polygon points="11,5 16,13 11,26 6,13" fill="#FFFFFF" opacity="0.75" />
      </g>
    );
  }
  if (tier === 'bronze') {
    return (
      <g>
        <polygon
          points="11,3 20,14 16,32 6,32 2,14"
          fill="#D97706"
          stroke="#7C2D12"
          strokeWidth="1.5"
        />
        <polygon points="11,6 15,14 11,26 7,14" fill="#FDBA74" opacity="0.7" />
      </g>
    );
  }
  return null;
};

export const CrownGraphic: React.FC = () => (
  <g>
    {/* Radiant multi-layered aura */}
    <circle cx="16" cy="14" r="22" fill="#FDE68A" opacity="0.25" />
    <circle cx="16" cy="14" r="16" fill="#38BDF8" opacity="0.2" />
    {/* Crown base & 5 ornate spires */}
    <path
      d="M 4 22 L 1 7 L 8.5 14 L 12 4 L 16 12 L 20 4 L 23.5 14 L 31 7 L 28 22 Z"
      fill="#FBBF24"
      stroke="#92400E"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Inner golden sheen */}
    <path
      d="M 6 20 L 4 11 L 9.5 15.5 L 12.5 8 L 16 14 L 19.5 8 L 22.5 15.5 L 28 11 L 26 20 Z"
      fill="#FEF08A"
      opacity="0.55"
    />
    {/* Royal band */}
    <rect
      x="4"
      y="20"
      width="24"
      height="5"
      rx="2"
      fill="#D97706"
      stroke="#92400E"
      strokeWidth="1.2"
    />
    {/* Jewels on band & spires */}
    <circle cx="16" cy="22.5" r="2" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.7" />
    <circle cx="9.5" cy="22.5" r="1.4" fill="#F43F5E" />
    <circle cx="22.5" cy="22.5" r="1.4" fill="#10B981" />
    <circle cx="12" cy="4" r="1.6" fill="#E0F2FE" />
    <circle cx="20" cy="4" r="1.6" fill="#E0F2FE" />
    <circle cx="1" cy="7" r="1.4" fill="#FEF08A" />
    <circle cx="31" cy="7" r="1.4" fill="#FEF08A" />
    {/* Animated sparkles */}
    <Sparkle cx={16} cy={-2} r={3.6} fill="#FFFFFF" delay="0s" />
    <Sparkle cx={2} cy={1} r={2.8} fill="#BAE6FD" delay="0.5s" />
    <Sparkle cx={30} cy={1} r={2.8} fill="#FEF08A" delay="1.0s" />
    <Sparkle cx={27} cy={24} r={2.4} fill="#FFFFFF" delay="1.4s" />
  </g>
);

interface MasteryRelicShelfProps {
  earnedRelics: string[];
  factStats?: Record<string, FactStatsSummary>;
  attempts?: AttemptRecord[];
  compact?: boolean;
}

export const MasteryRelicShelf: React.FC<MasteryRelicShelfProps> = ({
  earnedRelics,
  factStats = {},
  attempts = [],
  compact = false,
}) => {
  const relicSet = useMemo(() => new Set(earnedRelics), [earnedRelics]);
  const attemptCountsByFact = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of attempts) {
      const key = getAttemptFactKey(a);
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [attempts]);
  const attemptedKeys = useMemo(
    () => new Set(Object.keys(attemptCountsByFact)),
    [attemptCountsByFact]
  );

  const divisionStats = useMemo(() => computeAllDivisionStats(attempts), [attempts]);
  const additionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'addition'),
    [attempts]
  );
  const subtractionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'subtraction'),
    [attempts]
  );

  const shelfTrophies = useMemo(() => {
    const addTier = aggregateTrophyTiers(
      NUMBER_RANGE_BANDS.map((bandMax) => {
        const key = `add:${bandMax}`;
        return getBandTrophyTier(additionBandStats[key], attemptCountsByFact[key] ?? 0, bandMax);
      })
    );
    const subTier = aggregateTrophyTiers(
      NUMBER_RANGE_BANDS.map((bandMax) => {
        const key = `sub:${bandMax}`;
        return getBandTrophyTier(subtractionBandStats[key], attemptCountsByFact[key] ?? 0, bandMax);
      })
    );
    const multTier = aggregateTrophyTiers(
      CORE_TABLES.map((t) => getTableTrophyTier(t, relicSet, factStats, attemptedKeys))
    );
    const divTier = aggregateTrophyTiers(
      CORE_TABLES.map((t) => getDivisionTableTier(t, divisionStats, attemptedKeys))
    );
    return [
      { id: 'addition', label: '+', tier: addTier },
      { id: 'subtraction', label: '−', tier: subTier },
      { id: 'multiplication', label: '×', tier: multTier },
      { id: 'division', label: '÷', tier: divTier },
    ] as const;
  }, [
    additionBandStats,
    attemptCountsByFact,
    attemptedKeys,
    divisionStats,
    factStats,
    relicSet,
    subtractionBandStats,
  ]);

  const hasCrown = relicSet.has(CROWN_144_RELIC_ID);

  return (
    <g transform="translate(80, 210)">
      {/* Floating Plinth Shelf */}
      <rect
        x="0"
        y="46"
        width="370"
        height="22"
        rx="8"
        fill="#78350F"
        opacity="0.92"
      />
      <rect x="12" y="42" width="346" height="6" rx="3" fill="#B45309" />

      {shelfTrophies.map((item, idx) => {
        const x = 46 + idx * 78;

        return (
          <g key={item.id} transform={`translate(${x}, 8)`}>
            <g transform="scale(1.08)">
              <TrophyGraphic tier={item.tier} />
            </g>
            {!compact && (
              <g>
                <rect
                  x="-8"
                  y="39"
                  width="40"
                  height="19"
                  rx="6"
                  fill="#451A03"
                  stroke="#FBBF24"
                  strokeWidth="1.4"
                />
                <text
                  x="12"
                  y="52.5"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="900"
                  fill="#FEF3C7"
                >
                  {item.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {hasCrown && (
        <g transform="translate(335, -18)">
          <CrownGraphic />
        </g>
      )}
    </g>
  );
};

const TIER_BADGE_STYLES: Record<
  TrophyTier,
  { label: string; badgeClass: string }
> = {
  none: {
    label: 'Unclaimed',
    badgeClass:
      'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700',
  },
  bronze: {
    label: 'Bronze',
    badgeClass:
      'bg-amber-100/80 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700',
  },
  silver: {
    label: 'Silver',
    badgeClass:
      'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600',
  },
  gold: {
    label: 'Gold',
    badgeClass:
      'bg-yellow-100 dark:bg-yellow-950/50 text-yellow-800 dark:text-yellow-300 border-yellow-400 dark:border-yellow-600',
  },
  platinum: {
    label: 'Platinum',
    badgeClass:
      'bg-cyan-100 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-700',
  },
  diamond: {
    label: 'Diamond',
    badgeClass:
      'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-200 border-sky-400 dark:border-sky-500',
  },
};

export const TrophyStandCard: React.FC<
  MasteryRelicShelfProps & {
    onOpenTrophies?: () => void;
    onOpenStyles?: () => void;
  }
> = ({
  earnedRelics,
  factStats = {},
  attempts = [],
  onOpenTrophies,
  onOpenStyles,
}) => {
  const relicSet = useMemo(() => new Set(earnedRelics), [earnedRelics]);
  const attemptedKeys = useMemo(
    () => new Set(attempts.map((a) => getAttemptFactKey(a))),
    [attempts]
  );
  const additionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'addition'),
    [attempts]
  );
  const subtractionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'subtraction'),
    [attempts]
  );
  const divisionStats = useMemo(() => computeAllDivisionStats(attempts), [attempts]);

  const attemptCountsByFact = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of attempts) {
      const k = getAttemptFactKey(a);
      counts[k] = (counts[k] ?? 0) + 1;
    }
    return counts;
  }, [attempts]);

  const trophies = useMemo(() => {
    const addTier = aggregateTrophyTiers(
      NUMBER_RANGE_BANDS.map((bandMax) => {
        const key = `add:${bandMax}`;
        return getBandTrophyTier(additionBandStats[key], attemptCountsByFact[key] ?? 0, bandMax);
      })
    );
    const subTier = aggregateTrophyTiers(
      NUMBER_RANGE_BANDS.map((bandMax) => {
        const key = `sub:${bandMax}`;
        return getBandTrophyTier(subtractionBandStats[key], attemptCountsByFact[key] ?? 0, bandMax);
      })
    );
    const multTier = aggregateTrophyTiers(
      CORE_TABLES.map((t) => getTableTrophyTier(t, relicSet, factStats, attemptedKeys))
    );
    const divTier = aggregateTrophyTiers(
      CORE_TABLES.map((t) => getDivisionTableTier(t, divisionStats, attemptedKeys))
    );
    return [
      { id: 'addition', name: 'Addition', symbol: '+', tier: addTier },
      { id: 'subtraction', name: 'Subtraction', symbol: '−', tier: subTier },
      { id: 'multiplication', name: 'Multiplication', symbol: '×', tier: multTier },
      { id: 'division', name: 'Division', symbol: '÷', tier: divTier },
    ] as const;
  }, [
    additionBandStats,
    attemptCountsByFact,
    attemptedKeys,
    divisionStats,
    factStats,
    relicSet,
    subtractionBandStats,
  ]);

  const hasCrown = relicSet.has(CROWN_144_RELIC_ID);
  const { trophyPoints, nextVariant } = useMemo(
    () =>
      getUnlockedPetVariants({
        factStats,
        attempts,
        earnedRelics,
      }),
    [attempts, earnedRelics, factStats]
  );
  const ladderMax = 150;
  const ladderPct = Math.min(100, Math.round((trophyPoints / ladderMax) * 100));

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-200/80 dark:border-neutral-800 p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
            Trophy Stand
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Earn Trophy Points across bands &amp; tables to unlock Elemental Styles
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasCrown && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-600 px-3 py-1 text-xs font-black text-amber-800 dark:text-amber-200">
              👑 Crown of 144
            </span>
          )}
          {onOpenStyles && (
            <Button variant="secondary" onClick={onOpenStyles}>
              Styles
            </Button>
          )}
          {onOpenTrophies && (
            <Button variant="primary" onClick={onOpenTrophies}>
              Trophies
            </Button>
          )}
        </div>
      </div>

      {/* Compact Style Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-neutral-700 dark:text-neutral-200">
            ⭐ {trophyPoints} / {ladderMax} Trophy Points
          </span>
          <span className="font-bold text-neutral-500 dark:text-neutral-400">
            {nextVariant
              ? `Next Style: ${nextVariant.label} (${nextVariant.requiredPoints} pts)`
              : 'All Elemental Styles Unlocked!'}
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-300"
            style={{ width: `${ladderPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {trophies.map((item) => {
          const style = TIER_BADGE_STYLES[item.tier];
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 p-3 flex flex-col items-center text-center gap-1.5"
            >
              <svg
                width="44"
                height="44"
                viewBox="-6 -4 36 46"
                aria-hidden="true"
                className="shrink-0"
              >
                <TrophyGraphic tier={item.tier} />
              </svg>
              <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                {item.name} ({item.symbol})
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${style.badgeClass}`}
              >
                {style.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
