import React, { useMemo, useState } from 'react';
import { makeFactKey } from '../../engine/mastery';
import { AttemptRecord, CORE_TABLES, FactState, FactStatsSummary } from '../../engine/types';
import {
  getTableTrophyTier,
  TrophyGraphic,
  TrophyTier,
} from '../../pen/MasteryRelicShelf';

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
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selectedStat = selectedKey ? factStats[selectedKey] : null;
  const relicSet = new Set(earnedRelics);

  const attemptCountsByFact = useMemo(() => {
    const map: Record<string, { total: number; correct: number }> = {};
    for (const a of attempts) {
      const key = makeFactKey(a.factorA, a.factorB);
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
    none: { label: '—', className: 'bg-amber-950/60 text-amber-200/70' },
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

  const selectedRaw = selectedKey ? attemptCountsByFact[selectedKey] : undefined;

  const resolveTier = (factKey: string): StarTierStyle => {
    const state = factStats[factKey]?.state ?? 'UNSEEN';
    const raw = attemptCountsByFact[factKey];
    if (state === 'UNSEEN' && raw && raw.total > 0) {
      return STAR_TIERS.STARTED;
    }
    return STAR_TIERS[state];
  };

  const TROPHY_GUIDE_ITEMS: Array<{
    label: string;
    hint: string;
    tier: TrophyTier;
  }> = [
    { label: 'Bronze', hint: 'Start a table', tier: 'bronze' },
    { label: 'Silver', hint: 'Try all facts', tier: 'silver' },
    { label: 'Gold', hint: 'All steady', tier: 'gold' },
    { label: 'Platinum', hint: 'Getting fast', tier: 'platinum' },
    { label: 'Diamond', hint: 'All mastered', tier: 'diamond' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
          Trophies
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          Every square in the grid earns 1★ to 5★ as you practice, and each table on your shelf levels up from Bronze to Diamond!
        </p>
      </div>

      {/* Trophy Shelf Showcase */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-900 via-amber-800 to-amber-900 p-4 sm:p-5 text-white shadow-md border border-amber-700">
        <div className="mb-1">
          <span className="text-sm font-black">Table Trophies (2×–12×)</span>
        </div>
        <p className="text-xs text-amber-100/90 mb-4">
          Practice any fact in a table for Bronze, try all facts for Silver, reach steady answers for Gold, build speed for Platinum, and master every fact at speed for Diamond.
        </p>

        {/* Responsive Trophy Shelf (6 + 5 centered on desktop) */}
        <div className="flex flex-wrap justify-center gap-3">
          {CORE_TABLES.map((t) => {
            const tier = getTableTrophyTier(t, relicSet, factStats, attemptedKeys);
            const pill = TROPHY_PILL_STYLES[tier];
            return (
              <div
                key={t}
                className="w-[88px] sm:w-[132px] flex flex-col items-center"
              >
                <div className="w-full flex flex-col items-center">
                  <div className="h-16 flex items-end justify-center">
                    {tier !== 'none' && (
                      <svg viewBox="-8 -6 38 42" className="w-14 h-16">
                        <TrophyGraphic tier={tier} />
                      </svg>
                    )}
                  </div>
                  {/* Shelf ledge segment */}
                  <div className="w-full h-2.5 rounded-full bg-amber-600 border-b-2 border-amber-950/60 shadow-sm mb-2" />
                </div>
                <span
                  style={pill.style}
                  className={`w-full rounded-full px-2 py-0.5 text-center text-[11px] truncate ${pill.className}`}
                >
                  {t}× {pill.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Built-in Trophy Guide */}
        <div className="mt-5 pt-3 border-t border-amber-700/70">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200/90 mb-2">
            Trophy Guide
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {TROPHY_GUIDE_ITEMS.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-amber-950/55 border border-amber-700/60 p-2 flex flex-col items-center text-center"
              >
                <svg viewBox="-8 -6 38 44" className="w-8 h-8">
                  <TrophyGraphic tier={item.tier} />
                </svg>
                <div className="text-[11px] font-black text-white leading-tight">
                  {item.label}
                </div>
                <div className="text-[10px] text-amber-200/80">{item.hint}</div>
              </div>
            ))}
          </div>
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

      {/* 12x12 Grid */}
      <div className="overflow-x-auto overflow-y-hidden rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-100 dark:border-neutral-700 p-5 shadow-sm">
        <div className="min-w-[540px] p-1">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: '32px repeat(12, minmax(0, 1fr))' }}
          >
            <div />
            {Array.from({ length: 12 }, (_, i) => i + 1).map((col) => (
              <div
                key={col}
                className="text-center text-xs font-black text-neutral-500 dark:text-neutral-400 pb-1"
              >
                ×{col}
              </div>
            ))}

            {Array.from({ length: 12 }, (_, r) => r + 1).map((row) => (
              <React.Fragment key={row}>
                <div className="flex items-center justify-center text-xs font-black text-neutral-500 dark:text-neutral-400">
                  {row}×
                </div>
                {Array.from({ length: 12 }, (_, c) => c + 1).map((col) => {
                  const key = makeFactKey(row, col);
                  const tier = resolveTier(key);
                  const isSelected = selectedKey === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedKey(isSelected ? null : key)}
                      title={`${row} × ${col} = ${row * col} (${tier.label})`}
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

      {selectedKey && (
        <div className="rounded-2xl bg-white dark:bg-neutral-900 border-2 border-amber-200 dark:border-neutral-700 p-4 flex items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-lg font-black text-neutral-900 dark:text-neutral-100">
              {selectedKey.replace('x', ' × ')} ={' '}
              {Number(selectedKey.split('x')[0]) * Number(selectedKey.split('x')[1])}
            </div>
            <div className="text-xs font-bold text-neutral-600 dark:text-neutral-300">
              Confidence: {resolveTier(selectedKey).label}
              {selectedRaw && selectedRaw.total > 0 && (
                <span>
                  {' '}
                  • {selectedRaw.correct}/{selectedRaw.total} correct
                </span>
              )}
              {selectedStat &&
                selectedStat.rollingMedianLatencyMs !== null &&
                selectedStat.rollingMedianLatencyMs !== undefined && (
                  <span> • {(selectedStat.rollingMedianLatencyMs / 1000).toFixed(1)}s speed</span>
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
    </div>
  );
};
