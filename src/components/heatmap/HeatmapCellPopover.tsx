import React, { useMemo } from 'react';
import { clampLatency } from '../../engine/mastery';
import { AttemptRecord, FactState, FactStatsSummary } from '../../engine/types';

const FACT_STATE_LABELS: Record<FactState, string> = {
  UNSEEN: 'Unseen',
  NEEDS_PRACTICE: 'Needs Practice',
  STEADY_UNTIMED: 'Steady (Untimed)',
  HESITANT: 'Hesitant',
  FLUENT: 'Fluent',
};

interface HeatmapCellPopoverProps {
  factKey: string;
  stat: FactStatsSummary | undefined;
  untimedMedianLatencyMs?: number | null;
  mirrorStat?: FactStatsSummary | undefined;
  factAttempts?: AttemptRecord[];
  onClose: () => void;
}

export const HeatmapCellPopover: React.FC<HeatmapCellPopoverProps> = ({
  factKey,
  stat,
  untimedMedianLatencyMs,
  mirrorStat,
  factAttempts = [],
  onClose,
}) => {
  const [a, b] = factKey.split('x').map(Number);

  const recentHistory = useMemo(() => {
    return [...factAttempts]
      .filter((att) => att.factorA === a && att.factorB === b && !att.wasInterrupted)
      .sort((x, y) => x.timestampMs - y.timestampMs)
      .slice(-14);
  }, [a, b, factAttempts]);

  const chartData = useMemo(() => {
    if (recentHistory.length === 0) {
      return { points: [], maxSec: 4, overallAvgSec: 0 };
    }

    const secs = recentHistory.map((att) => clampLatency(att.latencyMs) / 1000);
    const maxSec = Math.max(4, Math.ceil(Math.max(...secs)));
    const width = 240;
    const height = 74;
    const padLeft = 28;
    const padRight = 10;
    const padTop = 12;
    const padBottom = 16;

    let runningSum = 0;
    const points = recentHistory.map((att, idx) => {
      const sec = secs[idx];
      runningSum += sec;
      const avgSec = runningSum / (idx + 1);
      const x =
        recentHistory.length === 1
          ? (padLeft + width - padRight) / 2
          : padLeft + (idx / (recentHistory.length - 1)) * (width - padLeft - padRight);
      const y = height - padBottom - (sec / maxSec) * (height - padTop - padBottom);
      const avgY = height - padBottom - (avgSec / maxSec) * (height - padTop - padBottom);
      return {
        x,
        y,
        avgY,
        sec,
        avgSec,
        isCorrect: att.isCorrect,
        index: idx + 1,
      };
    });

    const overallAvgSec = runningSum / recentHistory.length;
    return { points, maxSec, overallAvgSec };
  }, [recentHistory]);

  const correctCount = recentHistory.filter((r) => r.isCorrect).length;
  const recentAccPct =
    recentHistory.length > 0 ? Math.round((correctCount / recentHistory.length) * 100) : 0;

  return (
    <div className="rounded-2xl border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 p-4 shadow-md space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-base font-black text-neutral-900 dark:text-neutral-100">
            {a} × {b} = {a * b}
          </div>
          <div className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            State:{' '}
            <span className="font-extrabold">
              {FACT_STATE_LABELS[stat?.state ?? 'UNSEEN']}
            </span>{' '}
            •{' '}
            Attempts in window: {stat?.totalAttemptsCount ?? 0} •{' '}
            Accuracy:{' '}
            {stat && stat.totalAttemptsCount > 0
              ? `${Math.round(stat.rollingAccuracy * 100)}%`
              : '—'}{' '}
            • Timed speed:{' '}
            {stat?.rollingMedianLatencyMs !== null &&
            stat?.rollingMedianLatencyMs !== undefined
              ? `${(stat.rollingMedianLatencyMs / 1000).toFixed(2)}s`
              : '—'}{' '}
            • Untimed speed:{' '}
            {untimedMedianLatencyMs !== null && untimedMedianLatencyMs !== undefined
              ? `${(untimedMedianLatencyMs / 1000).toFixed(2)}s`
              : '—'}
          </div>
          {mirrorStat && a !== b && (
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Reverse ({b} × {a}): {FACT_STATE_LABELS[mirrorStat.state]}
              {mirrorStat.rollingMedianLatencyMs !== null
                ? ` (${(mirrorStat.rollingMedianLatencyMs / 1000).toFixed(2)}s)`
                : ''}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-neutral-100 dark:bg-neutral-700 px-3 py-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-600"
        >
          Dismiss
        </button>
      </div>

      {/* Mini Trend Graphs with Numeric Labels & Running Average */}
      {recentHistory.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-700">
          {/* Speed over time + Running Average */}
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/70 p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-neutral-600 dark:text-neutral-300">
              <span>Speed (Last {recentHistory.length})</span>
              <span className="text-amber-600 dark:text-amber-400">
                Avg: {chartData.overallAvgSec.toFixed(2)}s
              </span>
            </div>

            <svg width="240" height="74" viewBox="0 0 240 74" className="w-full h-20 overflow-visible">
              {/* Y-axis gridlines & labels */}
              <text x="2" y="15" fontSize="9" fontWeight="700" fill="#9CA3AF">
                {chartData.maxSec}s
              </text>
              <line x1="28" y1="12" x2="230" y2="12" stroke="#9CA3AF" strokeOpacity="0.2" strokeWidth="1" />

              <text x="2" y="38" fontSize="9" fontWeight="700" fill="#9CA3AF">
                {(chartData.maxSec / 2).toFixed(1)}s
              </text>
              <line x1="28" y1="35" x2="230" y2="35" stroke="#9CA3AF" strokeOpacity="0.2" strokeWidth="1" />

              <text x="2" y="61" fontSize="9" fontWeight="700" fill="#9CA3AF">
                0s
              </text>
              <line x1="28" y1="58" x2="230" y2="58" stroke="#9CA3AF" strokeOpacity="0.4" strokeWidth="1" />

              {/* X-axis labels */}
              <text x="28" y="71" fontSize="8.5" fontWeight="700" fill="#9CA3AF">
                #1
              </text>
              {recentHistory.length > 1 && (
                <text x="218" y="71" fontSize="8.5" fontWeight="700" fill="#9CA3AF">
                  #{recentHistory.length}
                </text>
              )}

              {/* Per-attempt speed line */}
              {chartData.points.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chartData.points.map((p) => `${p.x},${p.y}`).join(' ')}
                />
              )}

              {/* Running average speed line */}
              {chartData.points.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chartData.points.map((p) => `${p.x},${p.avgY}`).join(' ')}
                />
              )}

              {/* Attempt dots + numeric value on latest */}
              {chartData.points.map((p, idx) => (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="3.5"
                    fill={p.isCorrect ? '#10B981' : '#F97316'}
                  >
                    <title>{`#${p.index}: ${p.sec.toFixed(2)}s (Avg: ${p.avgSec.toFixed(2)}s)`}</title>
                  </circle>
                  {idx === chartData.points.length - 1 && (
                    <text
                      x={Math.min(204, p.x + 5)}
                      y={Math.max(10, p.y - 4)}
                      fontSize="9"
                      fontWeight="800"
                      fill="#0EA5E9"
                    >
                      {p.sec.toFixed(1)}s
                    </text>
                  )}
                </g>
              ))}
            </svg>

            <div className="flex items-center gap-3 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-3 rounded-full bg-sky-500 inline-block" /> Attempt
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-3 bg-amber-500 inline-block" /> Running Avg
              </span>
            </div>
          </div>

          {/* Accuracy history bar strip */}
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/70 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-neutral-600 dark:text-neutral-300">
              <span>Accuracy (Last {recentHistory.length})</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {recentAccPct}% ({correctCount}/{recentHistory.length})
              </span>
            </div>
            <div className="flex items-end gap-1.5 h-12">
              {recentHistory.map((att, idx) => {
                const sec = clampLatency(att.latencyMs) / 1000;
                return (
                  <div
                    key={att.id ?? idx}
                    title={`#${idx + 1}: ${att.isCorrect ? 'Correct' : 'Missed'} • ${sec.toFixed(1)}s`}
                    className="flex-1 max-w-[24px] flex flex-col items-center gap-0.5 h-full justify-end"
                  >
                    <span className="text-[8px] font-bold text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {sec.toFixed(0)}s
                    </span>
                    <div
                      className={`w-full h-7 rounded-md flex items-center justify-center text-[10px] font-black text-white ${
                        att.isCorrect ? 'bg-emerald-500' : 'bg-orange-500'
                      }`}
                    >
                      {att.isCorrect ? '✓' : '✕'}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-bold text-neutral-400">
              <span>#1 (Oldest)</span>
              <span>#{recentHistory.length} (Latest)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
