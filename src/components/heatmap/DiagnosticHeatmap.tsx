import React, { useMemo, useState } from 'react';
import { computeSymmetryGaps } from '../../engine/analytics';
import {
  clampLatency,
  computeMedian,
  getBandFluencyThresholdMs,
  makeFactKey,
} from '../../engine/mastery';
import {
  AttemptRecord,
  FactState,
  FactStatsSummary,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
} from '../../engine/types';
import { HeatmapCellPopover } from './HeatmapCellPopover';

export type DiagnosticModeFilter = 'all' | 'timed' | 'untimed' | 'guided';

interface DiagnosticHeatmapProps {
  factStats: Record<string, FactStatsSummary>;
  attempts?: AttemptRecord[];
  modeFilter: DiagnosticModeFilter;
}

// Okabe-Ito colour-blind safe palette
export const FACT_STATE_PALETTE: Record<
  FactState,
  {
    bg: string;
    text: string;
    symbol: string;
    label: string;
    description: string;
    hatched?: boolean;
  }
> = {
  UNSEEN: {
    bg: '#E5E7EB',
    text: '#4B5563',
    symbol: '—',
    label: 'Unseen (<3)',
    description: 'Fewer than 3 attempts',
  },
  NEEDS_PRACTICE: {
    bg: '#E69F00',
    text: '#111827',
    symbol: '●',
    label: 'Needs Practice',
    description: 'Under 75% accuracy or timeouts',
  },
  HESITANT: {
    bg: '#56B4E9',
    text: '#0F172A',
    symbol: '⏱',
    label: 'Hesitant',
    description: 'Accurate, building speed',
  },
  STEADY_UNTIMED: {
    bg: '#009E73',
    text: '#FFFFFF',
    symbol: '✓',
    label: 'Steady Untimed',
    description: 'Accurate, untimed only',
    hatched: true,
  },
  FLUENT: {
    bg: '#006B4E',
    text: '#FFFFFF',
    symbol: '★',
    label: 'Fluent',
    description: '85%+ accuracy at speed',
  },
};

export const FactStateLegend: React.FC<{
  fluencyThresholdMs?: number;
  bandFluencyMs?: Partial<Record<NumberRangeBand, number>>;
  mode?: 'grid' | 'range';
}> = ({ fluencyThresholdMs = 6000, bandFluencyMs, mode = 'grid' }) => {
  const fmtSec = (ms: number) => `${Number((ms / 1000).toFixed(1))}s`;
  const secLabel = fmtSec(fluencyThresholdMs);
  const isRange = mode === 'range';

  const bandSec = (band: NumberRangeBand) =>
    fmtSec(getBandFluencyThresholdMs(band, fluencyThresholdMs, bandFluencyMs));

  const rows: Array<{ state: FactState; rule: string; times: string[] }> = [
    {
      state: 'UNSEEN',
      rule: '< 3 attempts',
      times: isRange ? NUMBER_RANGE_BANDS.map(() => '—') : ['—'],
    },
    {
      state: 'NEEDS_PRACTICE',
      rule: '0 right, < 75% acc, or > 34% timeouts',
      times: isRange ? NUMBER_RANGE_BANDS.map(() => '—') : ['—'],
    },
    {
      state: 'STEADY_UNTIMED',
      rule: '3+ attempts, ≥ 75% acc (untimed)',
      times: isRange ? NUMBER_RANGE_BANDS.map(() => 'Untimed') : ['Untimed'],
    },
    {
      state: 'HESITANT',
      rule: '≥ 75% acc (timed), slower or < 85% acc',
      times: isRange
        ? NUMBER_RANGE_BANDS.map((b) => `> ${bandSec(b)}`)
        : [`> ${secLabel}`],
    },
    {
      state: 'FLUENT',
      rule: '4+ attempts, ≥ 85% acc & within target',
      times: isRange
        ? NUMBER_RANGE_BANDS.map((b) => `≤ ${bandSec(b)}`)
        : [`≤ ${secLabel}`],
    },
  ];

  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-800/40">
      <table
        className={`w-full text-left text-xs ${
          isRange ? 'min-w-[600px]' : 'min-w-[420px]'
        }`}
      >
        <thead>
          <tr className="border-b border-neutral-200 dark:border-neutral-700 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Criteria</th>
            {isRange ? (
              <>
                <th className="px-3 py-2 text-center">≤10</th>
                <th className="px-3 py-2 text-center">≤20</th>
                <th className="px-3 py-2 text-center">≤100</th>
                <th className="px-3 py-2 text-center">≤1,000</th>
                <th className="px-3 py-2 text-center">≤10,000</th>
              </>
            ) : (
              <th className="px-3 py-2 text-center">Speed Target</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200/70 dark:divide-neutral-700/70 font-semibold text-neutral-700 dark:text-neutral-200">
          {rows.map((row) => {
            const cfg = FACT_STATE_PALETTE[row.state];
            return (
              <tr key={row.state}>
                <td className="px-3 py-2 whitespace-nowrap">
                  <span
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: cfg.bg,
                      color: cfg.text,
                      backgroundImage: cfg.hatched
                        ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.22) 4px, rgba(255,255,255,0.22) 8px)'
                        : undefined,
                    }}
                  >
                    <span>{cfg.symbol}</span>
                    <span>{cfg.label}</span>
                  </span>
                </td>
                <td className="px-3 py-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                  {row.rule}
                </td>
                {row.times.map((t, idx) => (
                  <td
                    key={idx}
                    className="px-3 py-2 text-center font-black text-neutral-900 dark:text-neutral-100 whitespace-nowrap"
                  >
                    {t}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export const DiagnosticHeatmap: React.FC<DiagnosticHeatmapProps> = ({
  factStats,
  attempts = [],
  modeFilter,
}) => {
  const [symmetryCollapsed, setSymmetryCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const palette = FACT_STATE_PALETTE;

  const selectedUntimedMedianMs = useMemo(() => {
    if (!selectedKey) return null;
    const [a, b] = selectedKey.split('x').map(Number);
    const includeGuided = modeFilter === 'all' || modeFilter === 'guided';
    const vals = attempts
      .filter(
        (att) =>
          att.factorA === a &&
          att.factorB === b &&
          !att.isTimed &&
          att.isCorrect &&
          !att.wasInterrupted &&
          (includeGuided || (!att.usedScaffolding && !att.isSequential))
      )
      .map((att) => clampLatency(att.latencyMs));
    return computeMedian(vals);
  }, [attempts, modeFilter, selectedKey]);

  const symmetryGaps = useMemo(() => computeSymmetryGaps(factStats, 1500), [factStats]);
  const gapPairSet = useMemo(() => {
    const s = new Set<string>();
    for (const g of symmetryGaps) {
      s.add(g.factA);
      s.add(g.factB);
    }
    return s;
  }, [symmetryGaps]);

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">
            × Multiplication Heatmap (1×–12×)
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Tap any cell to inspect accuracy, speed, and progress graphs over time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSymmetryCollapsed((v) => !v)}
          className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 py-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700"
        >
          {symmetryCollapsed ? 'Expanded 144 View' : 'Symmetry Gap View'}
        </button>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto overflow-y-hidden p-1.5 -m-1.5">
        <div className="min-w-[600px] p-1">
          <div className="grid gap-1" style={{ gridTemplateColumns: '32px repeat(12, minmax(0, 1fr))' }}>
            <div />
            {Array.from({ length: 12 }, (_, i) => i + 1).map((c) => (
              <div key={c} className="text-center text-xs font-black text-neutral-500 dark:text-neutral-400 pb-1">
                ×{c}
              </div>
            ))}

            {Array.from({ length: 12 }, (_, r) => r + 1).map((row) => (
              <React.Fragment key={row}>
                <div className="flex items-center justify-center text-xs font-black text-neutral-500 dark:text-neutral-400">
                  {row}×
                </div>
                {Array.from({ length: 12 }, (_, c) => c + 1).map((col) => {
                  const key = makeFactKey(row, col);
                  const stat = factStats[key];
                  const state = stat?.state ?? 'UNSEEN';
                  const cfg = palette[state];
                  const isHiddenMirror = symmetryCollapsed && row > col;
                  const hasSymGap = gapPairSet.has(key);

                  if (isHiddenMirror) {
                    return <div key={key} className="h-10 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700" />;
                  }

                  const label =
                    state === 'FLUENT' && stat?.rollingMedianLatencyMs !== null && stat?.rollingMedianLatencyMs !== undefined
                      ? `${(stat.rollingMedianLatencyMs / 1000).toFixed(1)}s`
                      : cfg.symbol;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedKey(key)}
                      title={`${row}×${col}: ${cfg.label}`}
                      className={`h-10 rounded-lg text-[11px] font-black transition-transform hover:scale-105 ${
                        hasSymGap && symmetryCollapsed ? 'ring-2 ring-rose-500' : ''
                      } ${selectedKey === key ? 'ring-2 ring-neutral-900 dark:ring-white' : ''}`}
                      style={{
                        backgroundColor: cfg.bg,
                        color: cfg.text,
                        backgroundImage: cfg.hatched
                          ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.22) 4px, rgba(255,255,255,0.22) 8px)'
                          : undefined,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {symmetryCollapsed && symmetryGaps.length > 0 && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900">
          <span className="font-black">Asymmetric pairs detected (≥ 1.5s gap): </span>
          {symmetryGaps
            .slice(0, 4)
            .map(
              (g) =>
                `${g.factA} (${(g.latencyAMs / 1000).toFixed(1)}s) vs ${g.factB} (${(
                  g.latencyBMs / 1000
                ).toFixed(1)}s)`
            )
            .join(' • ')}
        </div>
      )}

      {selectedKey && (
        <HeatmapCellPopover
          factKey={selectedKey}
          stat={factStats[selectedKey]}
          untimedMedianLatencyMs={selectedUntimedMedianMs}
          factAttempts={attempts}
          mirrorStat={
            factStats[
              makeFactKey(
                Number(selectedKey.split('x')[1]),
                Number(selectedKey.split('x')[0])
              )
            ]
          }
          onClose={() => setSelectedKey(null)}
        />
      )}
    </div>
  );
};
