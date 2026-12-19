import React from 'react';
import { FatigueCurveResult } from '../../engine/analytics';

interface FatigueCurveChartProps {
  curve: FatigueCurveResult;
}

export const FatigueCurveChart: React.FC<FatigueCurveChartProps> = ({ curve }) => {
  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">Session Stamina & Fatigue Curve</h2>
        <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
          {curve.eligibleSessionCount} sessions (≥15 Qs)
        </span>
      </div>

      {curve.eligibleSessionCount === 0 ? (
        <p className="text-sm text-slate-500">
          Analyses accuracy across question blocks (1–5, 6–10, 11–15, 16+) once a session of 15+ questions is completed.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-3 pt-1">
            {curve.buckets.map((b) => {
              const pct = b.accuracy !== null ? Math.round(b.accuracy * 100) : null;
              return (
                <div
                  key={b.label}
                  className="rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 text-center space-y-1"
                >
                  <div className="text-xs font-extrabold text-neutral-500 dark:text-neutral-400">Qs {b.label}</div>
                  <div className="text-xl font-black text-neutral-900 dark:text-neutral-100">
                    {pct !== null ? `${pct}%` : '—'}
                  </div>
                  <div className="text-[11px] text-neutral-400">{b.total} attempts</div>
                </div>
              );
            })}
          </div>

          {curve.hasFatigueDrop && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-900">
              💡 Accuracy dipped by {curve.dropPercentagePoints} percentage points later in longer
              sessions. Shorter 8–10 question quests may feel fresher!
            </div>
          )}
        </>
      )}
    </div>
  );
};
