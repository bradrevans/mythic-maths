import React from 'react';
import { ERROR_PATTERN_LABELS } from '../../data/constants';
import { ErrorAggregationResult } from '../../engine/analytics';

interface ErrorPatternSummaryProps {
  result: ErrorAggregationResult;
}

export const ErrorPatternSummary: React.FC<ErrorPatternSummaryProps> = ({ result }) => {
  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">Top Error Patterns (30 Days)</h2>
        <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">{result.totalErrors} total errors</span>
      </div>

      {!result.meetsThreshold ? (
        <p className="text-sm text-slate-500">
          Error pattern insights activate once at least 5 errors are recorded in the last 30 days.
        </p>
      ) : (
        <div className="space-y-3">
          {result.patterns.slice(0, 4).map((p) => {
            const info = ERROR_PATTERN_LABELS[p.pattern];
            return (
              <div
                key={p.pattern}
                className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-sm font-black text-slate-800">
                  <span>{info.title}</span>
                  <span className="text-amber-800">
                    {p.count} ({p.percentage}%)
                  </span>
                </div>
                <p className="text-xs text-slate-600">{info.tip}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
