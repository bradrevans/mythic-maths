import React from 'react';
import { MathOperation } from '../engine/types';

interface VisualArrayHintProps {
  factorA: number;
  factorB: number;
  operation?: MathOperation;
  showAnswer?: boolean;
}

/**
 * Renders operation-appropriate visual scaffolding:
 * - Multiplication: factorA rows of factorB dots
 * - Division: dividend shared into divisor equal groups
 * - Addition: two dot groups (<=20) or place-value helper (>20)
 * - Subtraction: take-away dot groups (<=20) or jump helper (>20)
 */
export const VisualArrayHint: React.FC<VisualArrayHintProps> = ({
  factorA,
  factorB,
  operation = 'multiplication',
  showAnswer = false,
}) => {
  if (operation === 'division') {
    const quotient = factorB > 0 ? Math.floor(factorA / factorB) : 0;
    const isCompact = factorB > 6 || quotient > 8;
    return (
      <div
        className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
        aria-label={`${factorA} shared into ${factorB} equal groups`}
      >
        <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          {factorA} shared into {factorB} equal groups
        </div>
        <div className="flex flex-wrap justify-center gap-2 max-w-full">
          {Array.from({ length: Math.min(factorB, 12) }).map((_, groupIdx) => (
            <div
              key={groupIdx}
              className="rounded-xl border border-amber-300/80 dark:border-amber-600/50 bg-white/70 dark:bg-neutral-900/60 px-2 py-1.5 flex flex-wrap gap-1 justify-center max-w-[90px]"
            >
              {Array.from({ length: Math.min(quotient, 12) }).map((__, dotIdx) => (
                <span
                  key={dotIdx}
                  className={`inline-block rounded-full bg-amber-500 shadow-xs ${
                    isCompact ? 'h-2 w-2' : 'h-2.5 w-2.5'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
        {showAnswer && (
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            {quotient} in each group
          </div>
        )}
      </div>
    );
  }

  if (operation === 'addition') {
    const sum = factorA + factorB;
    if (factorA <= 20 && factorB <= 20) {
      return (
        <div
          className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
          aria-label={`${factorA} dots plus ${factorB} dots`}
        >
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            {factorA} + {factorB} together
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="flex flex-wrap gap-1 max-w-[140px] justify-center">
              {Array.from({ length: factorA }).map((_, i) => (
                <span
                  key={`a-${i}`}
                  className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 shadow-xs"
                />
              ))}
            </div>
            <span className="text-sm font-black text-neutral-500 dark:text-neutral-400">+</span>
            <div className="flex flex-wrap gap-1 max-w-[140px] justify-center">
              {Array.from({ length: factorB }).map((_, i) => (
                <span
                  key={`b-${i}`}
                  className="inline-block h-2.5 w-2.5 rounded-full bg-sky-500 shadow-xs"
                />
              ))}
            </div>
          </div>
          {showAnswer && (
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              Total = {sum}
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-1.5"
        aria-label={`${factorA} plus ${factorB}`}
      >
        <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          Add by Place Value
        </div>
        <div className="text-sm font-black text-neutral-800 dark:text-neutral-100">
          {factorA.toLocaleString()} + {factorB.toLocaleString()}
        </div>
        {showAnswer && (
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            Total = {sum.toLocaleString()}
          </div>
        )}
      </div>
    );
  }

  if (operation === 'subtraction') {
    const diff = factorA - factorB;
    if (factorA <= 20) {
      return (
        <div
          className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
          aria-label={`${factorA} take away ${factorB}`}
        >
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            Start with {factorA}, take away {factorB}
          </div>
          <div className="flex flex-wrap gap-1.5 max-w-[240px] justify-center">
            {Array.from({ length: factorA }).map((_, i) => {
              const removed = i >= diff;
              return (
                <span
                  key={i}
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-opacity ${
                    removed
                      ? 'bg-neutral-300 dark:bg-neutral-600 opacity-40 ring-1 ring-neutral-400'
                      : 'bg-amber-500 shadow-xs'
                  }`}
                />
              );
            })}
          </div>
          {showAnswer && (
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              Left = {diff}
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-1.5"
        aria-label={`${factorA} minus ${factorB}`}
      >
        <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          Count Back / Place Value
        </div>
        <div className="text-sm font-black text-neutral-800 dark:text-neutral-100">
          {factorA.toLocaleString()} − {factorB.toLocaleString()}
        </div>
        {showAnswer && (
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            Left = {diff.toLocaleString()}
          </div>
        )}
      </div>
    );
  }

  const product = factorA * factorB;
  const isCompact = factorA > 8 || factorB > 8;

  return (
    <div
      className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
      aria-label={`${factorA} rows of ${factorB} dots`}
    >
      <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
        {factorA} groups of {factorB}
      </div>
      <div className={`flex flex-col ${isCompact ? 'gap-1' : 'gap-1.5'}`}>
        {Array.from({ length: factorA }).map((_, rowIdx) => (
          <div key={rowIdx} className={`flex items-center ${isCompact ? 'gap-1' : 'gap-1.5'}`}>
            {Array.from({ length: factorB }).map((__, colIdx) => (
              <span
                key={colIdx}
                className={`inline-block rounded-full bg-amber-500 shadow-xs ${
                  isCompact ? 'h-2 w-2' : 'h-2.5 w-2.5'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      {showAnswer && (
        <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
          Total = {product}
        </div>
      )}
    </div>
  );
};
