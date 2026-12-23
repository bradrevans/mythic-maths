import React, { useMemo, useState } from 'react';
import { RANGE_BAND_META } from '../../engine/analytics';
import {
  computeAllDivisionStats,
  computeOperationBandStats,
  getAttemptFactKey,
  makeOperationFactKey,
} from '../../engine/mastery';
import {
  AttemptRecord,
  CORE_TABLES,
  FactState,
  FactStatsSummary,
  NUMBER_RANGE_BANDS,
} from '../../engine/types';
import { getUnlockedPetVariants } from '../../engine/petVariants';
import {
  ElementalStylesHelpModal,
  getBandTrophyTier,
  getDivisionTableTier,
  getTableTrophyTier,
  TrophyGraphic,
  TrophyPointsProgressBar,
  TrophyTier,
} from '../../pen/MasteryRelicShelf';
import { useSanctuary } from '../../state/SanctuaryContext';

interface StickerAtlasProps {
  factStats: Record<string, FactStatsSummary>;
  earnedRelics: string[];
  attempts?: AttemptRecord[];
}

interface StarTierStyle {
  stars: number;
  bg: string;
  backgroundImage?: string;
  boxShadow?: string;
  border: string;
  text: string;
  tileLabel: string;
  label: string;
}

const STAR_TIERS: Record<FactState | 'STARTED', StarTierStyle> = {
  UNSEEN: {
    stars: 0,
    bg: '#F3F4F6',
    border: 'border-dashed border-neutral-300 dark:border-neutral-600',
    text: '#6B7280',
    tileLabel: '—',
    label: '0★ Not Started',
  },
  STARTED: {
    stars: 1,
    bg: '#FDE6C4',
    border: 'border-solid border-amber-700',
    text: '#7C2D12',
    tileLabel: '1★',
    label: '1★ Bronze',
  },
  NEEDS_PRACTICE: {
    stars: 2,
    bg: '#E5E7EB',
    backgroundImage: 'linear-gradient(135deg, #F3F4F6 0%, #D1D5DB 100%)',
    border: 'border-solid border-slate-400',
    text: '#1E293B',
    tileLabel: '2★',
    label: '2★ Silver',
  },
  STEADY_UNTIMED: {
    stars: 3,
    bg: '#FEF08A',
    backgroundImage: 'linear-gradient(135deg, #FEF9C3 0%, #FDE047 100%)',
    boxShadow: '0 0 8px rgba(250, 204, 21, 0.35)',
    border: 'border-solid border-amber-500',
    text: '#78350F',
    tileLabel: '3★',
    label: '3★ Gold',
  },
  HESITANT: {
    stars: 4,
    bg: '#EEF2FF',
    backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #E0E7FF 50%, #C7D2FE 100%)',
    boxShadow: '0 0 10px rgba(129, 140, 248, 0.45)',
    border: 'border-solid border-indigo-400',
    text: '#312E81',
    tileLabel: '4★',
    label: '4★ Platinum',
  },
  FLUENT: {
    stars: 5,
    bg: '#E0F2FE',
    backgroundImage: 'linear-gradient(135deg, #ECFEFF 0%, #BAE6FD 45%, #DDD6FE 100%)',
    boxShadow: '0 0 12px rgba(56, 189, 248, 0.55)',
    border: 'border-solid border-sky-400',
    text: '#0C4A6E',
    tileLabel: '5★ ✦',
    label: '5★ Diamond',
  },
};

const LEGEND_ORDER: Array<FactState | 'STARTED'> = [
  'UNSEEN',
  'STARTED',
  'NEEDS_PRACTICE',
  'STEADY_UNTIMED',
  'HESITANT',
  'FLUENT',
];

export const StickerAtlas: React.FC<StickerAtlasProps> = ({
  factStats,
  earnedRelics,
  attempts = [],
}) => {
  const { state } = useSanctuary();
  const [stylesHelpOpen, setStylesHelpOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const relicSet = new Set(earnedRelics);

  const divisionStats = useMemo(() => computeAllDivisionStats(attempts), [attempts]);
  const additionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'addition'),
    [attempts]
  );
  const subtractionBandStats = useMemo(
    () => computeOperationBandStats(attempts, 'subtraction'),
    [attempts]
  );

  const attemptCountsByFact = useMemo(() => {
    const map: Record<string, { total: number; correct: number }> = {};
    for (const a of attempts) {
      const key = getAttemptFactKey(a);
      if (!map[key]) map[key] = { total: 0, correct: 0 };
      map[key].total += 1;
      if (a.isCorrect) map[key].correct += 1;
    }
    return map;
  }, [attempts]);

  const attemptedKeys = useMemo(
    () => new Set(Object.keys(attemptCountsByFact)),
    [attemptCountsByFact]
  );

  const TROPHY_PILL_STYLES: Record<
    TrophyTier,
    { label: string; style?: React.CSSProperties; className: string }
  > = {
    none: { label: '—', className: 'bg-neutral-900/90 text-neutral-400 border border-neutral-700' },
    bronze: {
      label: 'Bronze',
      style: { backgroundColor: '#FDE6C4', color: '#7C2D12' },
      className: 'font-black shadow-xs',
    },
    silver: {
      label: 'Silver',
      style: {
        backgroundImage: 'linear-gradient(135deg, #F3F4F6 0%, #D1D5DB 100%)',
        color: '#1E293B',
      },
      className: 'font-black shadow-xs',
    },
    gold: {
      label: 'Gold',
      style: {
        backgroundImage: 'linear-gradient(135deg, #FEF9C3 0%, #FDE047 100%)',
        color: '#78350F',
      },
      className: 'font-black shadow-xs',
    },
    platinum: {
      label: 'Platinum',
      style: {
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #E0E7FF 50%, #C7D2FE 100%)',
        boxShadow: '0 0 8px rgba(129, 140, 248, 0.45)',
        color: '#312E81',
      },
      className: 'font-black',
    },
    diamond: {
      label: 'Diamond ✦',
      style: {
        backgroundImage: 'linear-gradient(135deg, #ECFEFF 0%, #BAE6FD 45%, #DDD6FE 100%)',
        boxShadow: '0 0 10px rgba(56, 189, 248, 0.55)',
        color: '#0C4A6E',
      },
      className: 'font-black',
    },
  };

  const resolveTier = (op: 'multiplication' | 'division', factKey: string): StarTierStyle => {
    const stats = op === 'division' ? divisionStats : factStats;
    const state = stats[factKey]?.state ?? 'UNSEEN';
    const raw = attemptCountsByFact[factKey];
    if (state === 'UNSEEN' && raw && raw.total > 0) {
      return STAR_TIERS.STARTED;
    }
    return STAR_TIERS[state];
  };

  const TROPHY_GUIDE_ITEMS: Array<{
    label: string;
    hint: string;
    points: number;
    tier: TrophyTier;
  }> = [
    { label: 'Bronze', hint: 'Start a table', points: 1, tier: 'bronze' },
    { label: 'Silver', hint: 'Try all facts', points: 2, tier: 'silver' },
    { label: 'Gold', hint: 'All steady', points: 3, tier: 'gold' },
    { label: 'Platinum', hint: 'Getting fast', points: 4, tier: 'platinum' },
    { label: 'Diamond', hint: 'All mastered', points: 5, tier: 'diamond' },
  ];

  const renderSectionHeader = (symbol: string, title: string, subtitle: string) => (
    <div className="flex items-center gap-3 pb-1 border-b border-neutral-200/80 dark:border-neutral-800">
      <span
        style={{ backgroundColor: 'var(--accent-500)' }}
        className="h-10 w-10 rounded-xl text-white font-black text-xl flex items-center justify-center shadow-xs shrink-0"
      >
        {symbol}
      </span>
      <div>
        <h2 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-neutral-100 leading-tight">
          {title}
        </h2>
        <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">{subtitle}</p>
      </div>
    </div>
  );

  const renderRangeSection = (op: 'addition' | 'subtraction') => {
    const isAddition = op === 'addition';
    const bandStats = isAddition ? additionBandStats : subtractionBandStats;
    const prefix = isAddition ? 'add' : 'sub';

    return (
      <section
        key={op}
        className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 space-y-4 shadow-sm"
      >
        {renderSectionHeader(
          isAddition ? '+' : '−',
          isAddition ? 'Addition' : 'Subtraction',
          'Range Trophies · Up to 10,000'
        )}
        <div className="rounded-3xl bg-neutral-900 p-4 sm:p-5 text-white shadow-lg border border-neutral-700/90">
          <div className="mb-1">
            <span className="text-sm font-black">
              {isAddition
                ? '+ Addition Range Trophies (Up to 10,000)'
                : '− Subtraction Range Trophies (Up to 10,000)'}
            </span>
          </div>
          <p className="text-xs text-neutral-300 mb-4">
            Practice any band for Bronze, build steady accuracy for Gold, get fast for Platinum, and master the band at speed for Diamond.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {NUMBER_RANGE_BANDS.map((bandMax) => {
              const bandKey = `${prefix}:${bandMax}`;
              const bandMeta = RANGE_BAND_META[bandMax];
              const tier = getBandTrophyTier(
                bandStats[bandKey],
                attemptCountsByFact[bandKey]?.total ?? 0,
                bandMax
              );
              const pill = TROPHY_PILL_STYLES[tier];
              return (
                <div key={bandMax} className="flex flex-col items-center">
                  <div className="w-full h-36 rounded-2xl bg-neutral-950/60 border border-neutral-700/60 flex items-center justify-center p-1 mb-2">
                    {tier !== 'none' ? (
                      <svg viewBox="-8 -6 38 42" className="w-32 h-32 drop-shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
                        <TrophyGraphic tier={tier} />
                      </svg>
                    ) : (
                      <div className="w-14 h-20 rounded-t-full border-2 border-dashed border-neutral-700/70" />
                    )}
                  </div>
                  <span
                    style={pill.style}
                    className={`w-full rounded-full px-2 py-0.5 text-center text-[11px] truncate ${pill.className}`}
                  >
                    {bandMeta.label.replace('Within ', '≤')} · {pill.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NUMBER_RANGE_BANDS.map((bandMax) => {
            const bandKey = `${prefix}:${bandMax}`;
            const bandMeta = RANGE_BAND_META[bandMax];
            const stat = bandStats[bandKey];
            const raw = attemptCountsByFact[bandKey];
            const state: FactState = stat?.state ?? 'UNSEEN';
            const tier =
              state === 'UNSEEN' && raw && raw.total > 0
                ? STAR_TIERS.STARTED
                : STAR_TIERS[state];
            const total = raw?.total ?? 0;
            const correct = raw?.correct ?? 0;
            const acc = total > 0 ? Math.round((correct / total) * 100) : null;

            return (
              <div
                key={bandMax}
                className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-black text-neutral-900 dark:text-neutral-100">
                      {bandMeta.label}
                    </div>
                    <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      {bandMeta.yearLabel}
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-black ${tier.border}`}
                    style={{
                      backgroundColor: tier.bg,
                      backgroundImage: tier.backgroundImage,
                      boxShadow: tier.boxShadow,
                      color: tier.text,
                    }}
                  >
                    {tier.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  <span>{total} attempts</span>
                  <span>{acc !== null ? `${acc}% accuracy` : 'Not started yet'}</span>
                </div>

                {stat?.rollingMedianLatencyMs !== null &&
                  stat?.rollingMedianLatencyMs !== undefined && (
                    <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      Median speed: {(stat.rollingMedianLatencyMs / 1000).toFixed(1)}s
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const renderGridSection = (op: 'multiplication' | 'division') => {
    const isDivision = op === 'division';
    const opSelectedKey =
      selectedKey && (isDivision ? selectedKey.startsWith('div:') : !selectedKey.startsWith('div:'))
        ? selectedKey
        : null;
    const opSelectedRaw = opSelectedKey ? attemptCountsByFact[opSelectedKey] : undefined;
    const opSelectedStat = opSelectedKey
      ? (isDivision ? divisionStats : factStats)[opSelectedKey]
      : null;

    return (
      <section
        key={op}
        className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 space-y-4 shadow-sm"
      >
        {renderSectionHeader(
          isDivision ? '÷' : '×',
          isDivision ? 'Division' : 'Multiplication',
          isDivision ? 'Division Facts · ÷2–÷12' : 'Times Tables · 2×–12×'
        )}
        <div className="rounded-3xl bg-neutral-900 p-4 sm:p-5 text-white shadow-lg border border-neutral-700/90">
          <div className="mb-1">
            <span className="text-sm font-black">
              {isDivision ? '÷ Division Trophies (÷2–÷12)' : '× Table Trophies (2×–12×)'}
            </span>
          </div>
          <p className="text-xs text-neutral-300 mb-4">
            Practice any fact in a table for Bronze, try all facts for Silver, reach steady answers for Gold, build speed for Platinum, and master every fact at speed for Diamond.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {CORE_TABLES.map((t) => {
              const tier = isDivision
                ? getDivisionTableTier(t, divisionStats, attemptedKeys)
                : getTableTrophyTier(t, relicSet, factStats, attemptedKeys);
              const pill = TROPHY_PILL_STYLES[tier];
              return (
                <div key={t} className="w-[128px] sm:w-[152px] flex flex-col items-center">
                  <div className="w-full h-36 rounded-2xl bg-neutral-950/60 border border-neutral-700/60 flex items-center justify-center p-1 mb-2">
                    {tier !== 'none' ? (
                      <svg viewBox="-8 -6 38 42" className="w-32 h-32 drop-shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
                        <TrophyGraphic tier={tier} />
                      </svg>
                    ) : (
                      <div className="w-14 h-20 rounded-t-full border-2 border-dashed border-neutral-700/70" />
                    )}
                  </div>
                  <span
                    style={pill.style}
                    className={`w-full rounded-full px-2 py-0.5 text-center text-[11px] truncate ${pill.className}`}
                  >
                    {isDivision ? `÷${t}` : `${t}×`} {pill.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-hidden rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-100 dark:border-neutral-700 p-5 shadow-sm">
          <div className="min-w-[540px] p-1">
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: '36px repeat(12, minmax(0, 1fr))' }}
            >
              <div />
              {Array.from({ length: 12 }, (_, i) => i + 1).map((col) => (
                <div
                  key={col}
                  className="text-center text-xs font-black text-neutral-500 dark:text-neutral-400 pb-1"
                >
                  {isDivision ? `=${col}` : `×${col}`}
                </div>
              ))}

              {Array.from({ length: 12 }, (_, r) => r + 1).map((row) => (
                <React.Fragment key={row}>
                  <div className="flex items-center justify-center text-xs font-black text-neutral-500 dark:text-neutral-400">
                    {isDivision ? `÷${row}` : `${row}×`}
                  </div>
                  {Array.from({ length: 12 }, (_, c) => c + 1).map((col) => {
                    const key = makeOperationFactKey(op, row, col);
                    const tier = resolveTier(op, key);
                    const isSelected = opSelectedKey === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedKey(isSelected ? null : key)}
                        title={
                          isDivision
                            ? `${row * col} ÷ ${row} = ${col} (${tier.label})`
                            : `${row} × ${col} = ${row * col} (${tier.label})`
                        }
                        className={`h-9 rounded-lg border text-xs font-black transition-transform hover:scale-105 ${tier.border} ${
                          isSelected ? 'ring-2 ring-neutral-900 dark:ring-white scale-105' : ''
                        }`}
                        style={{
                          backgroundColor: tier.bg,
                          backgroundImage: tier.backgroundImage,
                          boxShadow: tier.boxShadow,
                          color: tier.text,
                        }}
                      >
                        {tier.tileLabel}
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {opSelectedKey && (
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border-2 border-amber-200 dark:border-neutral-700 p-4 flex items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                {(() => {
                  if (isDivision) {
                    const raw = opSelectedKey.replace('div:', '');
                    const [divisorStr, quotientStr] = raw.split('x');
                    const divisor = Number(divisorStr);
                    const quotient = Number(quotientStr);
                    return `${divisor * quotient} ÷ ${divisor} = ${quotient}`;
                  }
                  const [a, b] = opSelectedKey.split('x').map(Number);
                  return `${a} × ${b} = ${a * b}`;
                })()}
              </div>
              <div className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
                Confidence: {resolveTier(op, opSelectedKey).label}
                {opSelectedRaw && opSelectedRaw.total > 0 && (
                  <span>
                    {' '}
                    • {opSelectedRaw.correct}/{opSelectedRaw.total} correct
                  </span>
                )}
                {opSelectedStat &&
                  opSelectedStat.rollingMedianLatencyMs !== null &&
                  opSelectedStat.rollingMedianLatencyMs !== undefined && (
                    <span> • {(opSelectedStat.rollingMedianLatencyMs / 1000).toFixed(1)}s speed</span>
                  )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="text-xs font-bold text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
            >
              Close
            </button>
          </div>
        )}
      </section>
    );
  };

  const { trophyPoints, nextVariant } = useMemo(
    () =>
      getUnlockedPetVariants({
        factStats,
        attempts,
        earnedRelics,
      }),
    [attempts, earnedRelics, factStats]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
          Trophies
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          Earn Bronze to Diamond trophies across Addition, Subtraction, Multiplication, and Division!
        </p>
      </div>

      {/* Unified Trophy Guide & Trophy Points */}
      <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-200/80 dark:border-neutral-800 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
              Trophy Guide &amp; Trophy Points
            </div>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Each trophy is worth <strong className="text-amber-600 dark:text-amber-300">1 to 5 Trophy Points</strong> depending on its tier. Upgrade trophies from Bronze to Diamond to earn more points, and combine them with Bond Levels to unlock Elemental Styles!
            </p>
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

        <ElementalStylesHelpModal
          open={stylesHelpOpen}
          onClose={() => setStylesHelpOpen(false)}
          speciesId={state.profile?.activePetId ?? 'dragon'}
        />

        <div className="rounded-2xl bg-neutral-900 p-3 sm:p-4 text-white border border-neutral-700/90">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {TROPHY_GUIDE_ITEMS.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-neutral-950/60 border border-neutral-700/70 p-2.5 flex flex-col items-center text-center"
              >
                <svg viewBox="-8 -6 38 44" className="w-24 h-24 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                  <TrophyGraphic tier={item.tier} />
                </svg>
                <div className="text-xs font-black text-white leading-tight mt-1">
                  {item.label}
                </div>
                <div className="text-[10px] font-extrabold text-amber-300 mt-0.5">
                  {item.points} {item.points === 1 ? 'pt' : 'pts'}
                </div>
                <div className="text-[10px] text-neutral-300 mt-0.5">{item.hint}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-200/80 dark:border-neutral-800">
          <TrophyPointsProgressBar trophyPoints={trophyPoints} nextVariant={nextVariant} />
        </div>
      </div>

      {/* Coloured 1-5 Star Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {LEGEND_ORDER.map((tierKey) => {
          const tier = STAR_TIERS[tierKey];
          return (
            <div
              key={tierKey}
              className={`flex items-center justify-center rounded-full border px-3 py-1.5 text-xs font-extrabold shadow-xs text-center ${tier.border}`}
              style={{
                backgroundColor: tier.bg,
                backgroundImage: tier.backgroundImage,
                boxShadow: tier.boxShadow,
                color: tier.text,
              }}
            >
              <span>{tier.label}</span>
            </div>
          );
        })}
      </div>

      {renderRangeSection('addition')}
      {renderRangeSection('subtraction')}
      {renderGridSection('multiplication')}
      {renderGridSection('division')}
    </div>
  );
};
