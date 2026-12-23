import React, { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { Modal } from '../components/common/Modal';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import {
  computeAllDivisionStats,
  computeOperationBandStats,
  CROWN_144_RELIC_ID,
  getAttemptFactKey,
  goldRelicId,
  makeFactKey,
  makeOperationFactKey,
  silverRelicId,
} from '../engine/mastery';
import {
  getQuestionsForBondLevel,
  getUnlockedPetVariants,
  MAX_BOND_QUESTIONS,
  MAX_TROPHY_POINTS,
  PET_VARIANTS,
} from '../engine/petVariants';
import {
  AttemptRecord,
  CORE_TABLES,
  FactStatsSummary,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
  OwnedPet,
  SpeciesId,
} from '../engine/types';

export const ElementalStylesHelpModal: React.FC<{
  open: boolean;
  onClose: () => void;
  speciesId?: SpeciesId;
}> = ({ open, onClose, speciesId = 'dragon' }) => (
  <Modal open={open} onClose={onClose} title="Elemental Styles">
    <div className="space-y-4 text-center">
      {(() => {
        const elementalVariants = PET_VARIANTS.filter((v) => v.id !== 'base');
        const topRow = elementalVariants.slice(0, 3);
        const bottomRow = elementalVariants.slice(3);
        return (
          <div className="space-y-2 py-1">
            <div className="flex items-end justify-center gap-4">
              {topRow.map((v) => (
                <div key={v.id} className="flex flex-col items-center gap-1">
                  <PetActorSvg speciesId={speciesId} variant={v.id} size={80} />
                  <span className="text-xs font-extrabold text-neutral-700 dark:text-neutral-200">
                    {v.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-end justify-center gap-4">
              {bottomRow.map((v) => (
                <div key={v.id} className="flex flex-col items-center gap-1">
                  <PetActorSvg speciesId={speciesId} variant={v.id} size={80} />
                  <span className="text-xs font-extrabold text-neutral-700 dark:text-neutral-200">
                    {v.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Unlock all 5 elemental looks (<strong className="font-black text-neutral-900 dark:text-neutral-100">Frost, Solar, Storm, Celestial,</strong> and <strong className="font-black text-neutral-900 dark:text-neutral-100">Prismatic</strong>) for your hatched companions!
      </p>
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <strong className="font-black text-neutral-900 dark:text-neutral-100">Trophy Points:</strong> Earn and upgrade trophies on the <strong className="font-black text-neutral-900 dark:text-neutral-100">Trophies</strong> page (Bronze = 1 pt up to Diamond = 5 pts).
      </p>
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <strong className="font-black text-neutral-900 dark:text-neutral-100">Bond Level:</strong> Answer questions in maths quests with your companion selected to grow their Bond Level.
      </p>
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Once both targets for a style are met, tap <strong className="font-black text-neutral-900 dark:text-neutral-100">Styles</strong> on the Sanctuary to switch your companion&apos;s look anytime!
      </p>
      <Button variant="primary" className="w-full" onClick={onClose}>
        Got It!
      </Button>
    </div>
  </Modal>
);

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
  _band: NumberRangeBand = 20
): TrophyTier {
  if (!stat || stat.state === 'UNSEEN') {
    return rawTotal > 0 ? 'bronze' : 'none';
  }
  if (stat.state === 'FLUENT') return 'diamond';
  if (stat.state === 'HESITANT') return 'platinum';
  if (stat.state === 'STEADY_UNTIMED') return 'gold';
  if (stat.state === 'NEEDS_PRACTICE') return 'silver';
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

const TIER_SPARKLES: Record<
  Exclude<TrophyTier, 'none'>,
  Array<{ cx: number; cy: number; r: number; fill: string; delay: string }>
> = {
  bronze: [{ cx: 22, cy: 4, r: 2.2, fill: '#FDE68A', delay: '0.2s' }],
  silver: [
    { cx: 0, cy: 5, r: 2.4, fill: '#FFFFFF', delay: '0s' },
    { cx: 23, cy: 10, r: 2.2, fill: '#E2E8F0', delay: '0.8s' },
  ],
  gold: [
    { cx: -1, cy: 6, r: 2.6, fill: '#FEF08A', delay: '0s' },
    { cx: 23, cy: 3, r: 2.8, fill: '#FFFFFF', delay: '0.5s' },
    { cx: 21, cy: 24, r: 2.2, fill: '#FDE047', delay: '1.1s' },
  ],
  platinum: [
    { cx: -2, cy: 4, r: 2.8, fill: '#FFFFFF', delay: '0s' },
    { cx: 24, cy: 4, r: 2.8, fill: '#E0E7FF', delay: '0.4s' },
    { cx: 1, cy: 24, r: 2.4, fill: '#C7D2FE', delay: '0.9s' },
    { cx: 22, cy: 22, r: 2.6, fill: '#FFFFFF', delay: '1.3s' },
  ],
  diamond: [
    { cx: -2, cy: 3, r: 3.2, fill: '#FFFFFF', delay: '0s' },
    { cx: 24, cy: 2, r: 3.0, fill: '#BAE6FD', delay: '0.3s' },
    { cx: 11, cy: -3, r: 2.8, fill: '#DDD6FE', delay: '0.6s' },
    { cx: -1, cy: 22, r: 2.6, fill: '#7DD3FC', delay: '0.9s' },
    { cx: 23, cy: 24, r: 2.8, fill: '#FFFFFF', delay: '1.2s' },
    { cx: 19, cy: 13, r: 2.2, fill: '#FFFFFF', delay: '1.5s' },
  ],
};

export const TrophyGraphic: React.FC<{ tier: TrophyTier }> = ({ tier }) => {
  if (tier === 'none') return null;
  const sparkles = TIER_SPARKLES[tier];
  return (
    <g>
      <image
        href={`/assets/trophies/trophy_${tier}.png`}
        x="-8"
        y="-6"
        width="38"
        height="42"
        preserveAspectRatio="xMidYMid meet"
      />
      {sparkles.map((s, idx) => (
        <Sparkle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} delay={s.delay} />
      ))}
    </g>
  );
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

export const TrophyPointsProgressBar: React.FC<{
  trophyPoints: number;
  nextVariant: { label: string; requiredPoints: number } | null;
  showMilestones?: boolean;
}> = ({ trophyPoints, nextVariant, showMilestones = true }) => {
  const ladderMax = MAX_TROPHY_POINTS;
  const ladderPct = Math.min(100, Math.round((trophyPoints / ladderMax) * 100));
  const milestones = PET_VARIANTS.filter((v) => v.requiredPoints > 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-3 py-1 text-xs font-black text-amber-900 dark:text-amber-200">
          {trophyPoints} / {ladderMax} Trophy Points
        </span>
        <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
          {nextVariant
            ? `Next Points Target: ${nextVariant.label} (${nextVariant.requiredPoints} pts)`
            : 'All Trophy Point Targets Reached!'}
        </span>
      </div>

      {/* Progress Bar with Color-Matched Milestone Ticks */}
      <div className="relative h-4 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 overflow-hidden shadow-inner">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 transition-all duration-300"
          style={{ width: `${ladderPct}%` }}
        />
        {milestones.map((m) => {
          const pct = (m.requiredPoints / ladderMax) * 100;
          const reached = trophyPoints >= m.requiredPoints;
          return (
            <div
              key={m.id}
              title={`${m.label}: ${m.requiredPoints} pts`}
              style={{
                left: `${pct}%`,
                backgroundColor: reached ? 'rgba(255,255,255,0.9)' : m.dotColor,
              }}
              className={`absolute top-0 bottom-0 w-0.5 -translate-x-1/2 ${
                reached ? 'opacity-90' : 'opacity-60'
              }`}
            />
          );
        })}
      </div>

      {showMilestones && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {milestones.map((m) => {
              const reached = trophyPoints >= m.requiredPoints;
              const isNext = nextVariant?.label === m.label;
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                    reached
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/80'
                      : isNext
                      ? 'bg-white dark:bg-neutral-800/80 border-neutral-300 dark:border-neutral-600'
                      : 'bg-neutral-50 dark:bg-neutral-900/60 border-neutral-200 dark:border-neutral-800 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.dotColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-neutral-900 dark:text-neutral-100 truncate">
                        {m.label}
                      </div>
                      <div className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                        {m.requiredPoints} pts · Lv.{m.requiredBondLevel}
                      </div>
                    </div>
                  </div>
                  {reached && (
                    <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 shrink-0">
                      Pts ✓
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Trophy Points are one half of unlocking Elemental Styles. Each companion also needs its Bond Level from practicing together.
          </p>
        </div>
      )}
    </div>
  );
};

export const BondProgressBar: React.FC<{
  pet: OwnedPet;
}> = ({ pet }) => {
  const bondLevel = pet.bondLevel ?? 1;
  const questions = pet.totalQuestionsWithPet ?? 0;
  const maxQuestions = MAX_BOND_QUESTIONS;
  const pct = Math.min(100, Math.round((questions / maxQuestions) * 100));
  const milestones = PET_VARIANTS.filter((v) => v.requiredPoints > 0);
  const nextBondVariant =
    milestones.find((v) => bondLevel < v.requiredBondLevel) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-3 py-1 text-xs font-black text-emerald-900 dark:text-emerald-200">
          <GameIcon name="bond" className="w-4 h-4" />
          <span>{pet.customName}&apos;s Bond: Lv.{bondLevel} ({questions} / {maxQuestions} Qs)</span>
        </span>
        <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
          {nextBondVariant
            ? `Next: ${nextBondVariant.label} (Lv.${nextBondVariant.requiredBondLevel})`
            : 'All Bond Levels Reached!'}
        </span>
      </div>

      {/* Progress Bar with Bond Milestone Ticks */}
      <div className="relative h-4 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 overflow-hidden shadow-inner">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
        {milestones.map((m) => {
          const reqQs = getQuestionsForBondLevel(m.requiredBondLevel);
          const mPct = (reqQs / maxQuestions) * 100;
          const reached = bondLevel >= m.requiredBondLevel;
          if (reqQs >= maxQuestions) return null;
          return (
            <div
              key={m.id}
              title={`${m.label}: Bond Lv.${m.requiredBondLevel} (${reqQs} questions)`}
              style={{
                left: `${mPct}%`,
                backgroundColor: reached ? 'rgba(255,255,255,0.9)' : m.dotColor,
              }}
              className={`absolute top-0 bottom-0 w-0.5 -translate-x-1/2 ${
                reached ? 'opacity-90' : 'opacity-60'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};

export const TrophyStandCard: React.FC<
  MasteryRelicShelfProps & {
    activePet?: OwnedPet | null;
    onOpenTrophies?: () => void;
    onOpenStyles?: () => void;
  }
> = ({
  earnedRelics,
  factStats = {},
  attempts = [],
  activePet,
  onOpenTrophies,
  onOpenStyles,
}) => {
  const [stylesHelpOpen, setStylesHelpOpen] = useState(false);
  const relicSet = useMemo(() => new Set(earnedRelics), [earnedRelics]);
  const hasCrown = relicSet.has(CROWN_144_RELIC_ID);
  const { unlocked, trophyPoints, nextVariant } = useMemo(
    () =>
      getUnlockedPetVariants({
        factStats,
        attempts,
        earnedRelics,
        pet: activePet,
      }),
    [activePet, attempts, earnedRelics, factStats]
  );

  const milestones = PET_VARIANTS.filter((v) => v.requiredPoints > 0);
  const unlockedCount = milestones.filter((m) => unlocked[m.id]).length;
  const bondLevel = activePet?.bondLevel ?? 1;
  const questions = activePet?.totalQuestionsWithPet ?? 0;

  const targetPts = nextVariant ? nextVariant.requiredPoints : MAX_TROPHY_POINTS;
  const ptsMet = trophyPoints >= targetPts;
  const ptsPct = Math.min(100, Math.round((trophyPoints / targetPts) * 100));

  const targetBondLevel = nextVariant ? nextVariant.requiredBondLevel : 6;
  const targetQs = nextVariant
    ? getQuestionsForBondLevel(nextVariant.requiredBondLevel)
    : MAX_BOND_QUESTIONS;
  const bondMet = bondLevel >= targetBondLevel;
  const bondPct = Math.min(100, Math.round((questions / Math.max(1, targetQs)) * 100));

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-200/80 dark:border-neutral-800 p-4 shadow-sm space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                Elemental Styles
              </h2>
              {nextVariant ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-2.5 py-0.5 text-[11px] font-extrabold text-neutral-700 dark:text-neutral-200">
                  <span>Next:</span>
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: nextVariant.dotColor }}
                  />
                  <span>{nextVariant.label}</span>
                  <span className="text-neutral-400 dark:text-neutral-500">
                    ({unlockedCount}/{milestones.length})
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-200">
                  All {milestones.length} Unlocked
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Reach both targets below to unlock {nextVariant ? nextVariant.label : 'every style'}
              {activePet ? ` for ${activePet.customName}` : ''}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasCrown && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-600 px-3 py-1 text-xs font-black text-amber-800 dark:text-amber-200">
                👑 Crown of 144
              </span>
            )}
            {onOpenStyles && (
              <button
                type="button"
                onClick={onOpenStyles}
                className="inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-sm font-black text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 border-b-4 border-purple-700 active:border-b-2 active:translate-y-[1px] hover:brightness-110 shadow-md transition-all"
              >
                Styles
              </button>
            )}
            {onOpenTrophies && (
              <Button variant="primary" onClick={onOpenTrophies}>
                Trophies
              </Button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setStylesHelpOpen(true)}
          aria-label="How Elemental Styles work"
          title="How Elemental Styles work"
          className="h-8 w-8 shrink-0 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-600 dark:text-neutral-300 hover:border-amber-400 flex items-center justify-center transition-colors"
        >
          ?
        </button>
      </div>

      {/* Focused Dual Progress Bars */}
      <div className={`grid grid-cols-1 ${activePet ? 'sm:grid-cols-2' : ''} gap-3.5`}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-neutral-700 dark:text-neutral-200">
              Trophy Points
            </span>
            <span
              className={`font-black ${
                ptsMet
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {trophyPoints} / {targetPts} {ptsMet ? '✓' : 'pts'}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 overflow-hidden shadow-inner">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                ptsMet
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500'
              }`}
              style={{ width: `${ptsPct}%` }}
            />
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Earned from trophies across maths bands &amp; tables.
          </p>
        </div>

        {activePet && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-neutral-700 dark:text-neutral-200">
                {activePet.customName}&apos;s Bond
              </span>
              <span
                className={`font-black ${
                  bondMet
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                Lv.{bondLevel}
                {nextVariant ? ` / Lv.${targetBondLevel}` : ''} ({questions} / {targetQs} Qs)
                {bondMet ? ' ✓' : ''}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 overflow-hidden shadow-inner">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  bondMet
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500'
                }`}
                style={{ width: `${bondPct}%` }}
              />
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Grows as you answer practice questions with {activePet.customName} selected.
            </p>
          </div>
        )}
      </div>

      <ElementalStylesHelpModal
        open={stylesHelpOpen}
        onClose={() => setStylesHelpOpen(false)}
        speciesId={activePet?.speciesId ?? 'dragon'}
      />
    </div>
  );
};
