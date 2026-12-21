import React from 'react';
import { CoverageSummary } from '../../engine/analytics';

interface CoverageSummaryCardProps {
  summary: CoverageSummary;
  operation?: 'multiplication' | 'division';
}

export const CoverageSummaryCard: React.FC<CoverageSummaryCardProps> = ({
  summary,
  operation = 'multiplication',
}) => {
  const isDivision = operation === 'division';

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">
            {isDivision
              ? '÷ Division Coverage Summary (÷2–÷12)'
              : '× Multiplication Coverage Summary (2×–12×)'}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {summary.totalPracticedCoreFacts} / {summary.totalCoreFacts} core facts practiced •{' '}
            {summary.totalFluentCoreFacts} Fluent
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {summary.tables.map((row) => {
          const total = row.totalCoreFacts;
          const pct = (n: number) => `${(n / total) * 100}%`;

          return (
            <div key={row.table} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-black text-neutral-500 dark:text-neutral-400">
                  <span className="w-8">{isDivision ? `÷${row.table}` : `${row.table}×`}</span>
                  {row.hasGoldRelic ? (
                    <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                      🥇 Gold
                    </span>
                  ) : row.hasSilverRelic ? (
                    <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-neutral-700 dark:text-neutral-200">
                      🥈 Silver
                    </span>
                  ) : null}
                </div>
                <span className="font-semibold text-neutral-500 dark:text-neutral-400">
                  {row.practicedCount}/{total} practiced
                  {row.attentionFacts.length > 0 && (
                    <span className="ml-2 text-amber-700 dark:text-amber-300">
                      • Focus: {row.attentionFacts.slice(0, 3).map((f) => f.replace('x', '×')).join(', ')}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div style={{ width: pct(row.counts.FLUENT), backgroundColor: '#006B4E' }} title="Fluent" />
                <div style={{ width: pct(row.counts.STEADY_UNTIMED), backgroundColor: '#009E73' }} title="Steady Untimed" />
                <div style={{ width: pct(row.counts.HESITANT), backgroundColor: '#56B4E9' }} title="Hesitant" />
                <div style={{ width: pct(row.counts.NEEDS_PRACTICE), backgroundColor: '#E69F00' }} title="Needs Practice" />
                <div style={{ width: pct(row.counts.UNSEEN), backgroundColor: '#E5E7EB' }} title="Unseen" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
