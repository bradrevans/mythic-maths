import React from 'react';
import { TableSpeedTrend } from '../../engine/analytics';

interface SpeedTrendChartProps {
  trends: TableSpeedTrend[];
}

export const SpeedTrendChart: React.FC<SpeedTrendChartProps> = ({ trends }) => {
  const activeTrends = trends.filter((t) =>
    t.points.some((p) => p.medianLatencyMs !== null)
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3">
      <div>
        <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">8-Week Speed Trends</h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Weekly median timed response latency (lower is faster; capped at 12s).
        </p>
      </div>

      {activeTrends.length === 0 ? (
        <p className="text-sm text-slate-500">
          Complete timed sessions to see weekly speed sparklines per table.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeTrends.map((trend) => {
            const validPts = trend.points
              .map((p, idx) =>
                p.medianLatencyMs !== null
                  ? { x: (idx / 7) * 140 + 10, y: 44 - Math.min(12000, p.medianLatencyMs) / 300 }
                  : null
              )
              .filter((pt): pt is { x: number; y: number } => pt !== null);

            const latest = [...trend.points]
              .reverse()
              .find((p) => p.medianLatencyMs !== null);

            return (
              <div
                key={trend.table}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-black text-neutral-900 dark:text-neutral-100">{trend.table}× Table</div>
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {latest?.medianLatencyMs !== null && latest?.medianLatencyMs !== undefined
                      ? `${(latest.medianLatencyMs / 1000).toFixed(2)}s latest`
                      : '—'}
                  </div>
                </div>

                <svg width="160" height="50" viewBox="0 0 160 50" className="overflow-visible">
                  <line x1="8" y1="45" x2="152" y2="45" stroke="#E2E8F0" strokeWidth="1" />
                  {validPts.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke="#006B4E"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={validPts.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                    />
                  )}
                  {validPts.map((pt, i) => (
                    <circle key={i} cx={pt.x} cy={pt.y} r="3" fill="#009E73" />
                  ))}
                </svg>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
