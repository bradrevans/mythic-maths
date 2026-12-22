import React from 'react';
import { MathOperation, MissingSlot } from '../engine/types';

interface VisualArrayHintProps {
  factorA: number;
  factorB: number;
  operation?: MathOperation;
  missingSlot?: MissingSlot;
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
  missingSlot = 'result',
  showAnswer = false,
}) => {
  const isMissingOperand =
    !showAnswer && (missingSlot === 'first' || missingSlot === 'second');

  if (isMissingOperand) {
    if (operation === 'addition') {
      const sum = factorA + factorB;
      const known = missingSlot === 'first' ? factorB : factorA;
      if (sum <= 20) {
        return (
          <div
            className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
            aria-label={`Make ${sum} with ${known} shown`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Make {sum} ({known} shown)
            </div>
            <div className="grid grid-cols-5 gap-1.5 rounded-xl border border-amber-300/70 dark:border-neutral-600 bg-white/75 dark:bg-neutral-900/60 p-2">
              {Array.from({ length: sum }).map((_, i) => {
                const isKnown = i < known;
                return (
                  <span
                    key={i}
                    className={`inline-block h-3 w-3 rounded-full ${
                      isKnown
                        ? 'bg-amber-500 shadow-xs'
                        : 'bg-transparent border-2 border-amber-500/80 dark:border-amber-400/80'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        );
      }

      const knownPct = Math.max(22, Math.min(78, Math.round((known / Math.max(1, sum)) * 100)));
      const missingFirst = missingSlot === 'first';
      return (
        <div
          className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-1.5 w-full max-w-[280px] mx-auto"
          aria-label={`Part-whole bar for total ${sum}`}
        >
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            Part-Whole Bar
          </div>
          <div className="w-full space-y-1 text-xs font-black">
            <div className="w-full rounded-lg bg-amber-200/80 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 py-1 text-center text-amber-950 dark:text-amber-100">
              {sum.toLocaleString()}
            </div>
            <div className="flex gap-1 w-full">
              {missingFirst ? (
                <>
                  <div className="flex-1 rounded-lg border-2 border-dashed border-sky-400 dark:border-sky-500 bg-white/70 dark:bg-neutral-900/60 py-1 text-center text-sky-700 dark:text-sky-300">
                    ?
                  </div>
                  <div
                    style={{ width: `${knownPct}%` }}
                    className="rounded-lg bg-amber-500 text-white py-1 text-center shrink-0"
                  >
                    {known.toLocaleString()}
                  </div>
                </>
              ) : (
                <>
                  <div
                    style={{ width: `${knownPct}%` }}
                    className="rounded-lg bg-amber-500 text-white py-1 text-center shrink-0"
                  >
                    {known.toLocaleString()}
                  </div>
                  <div className="flex-1 rounded-lg border-2 border-dashed border-sky-400 dark:border-sky-500 bg-white/70 dark:bg-neutral-900/60 py-1 text-center text-sky-700 dark:text-sky-300">
                    ?
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (operation === 'subtraction') {
      const diff = factorA - factorB;
      if (factorA <= 20) {
        if (missingSlot === 'second') {
          return (
            <div
              className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
              aria-label={`Start with ${factorA}, leave ${diff}`}
            >
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Start with {factorA}, leave {diff}
              </div>
              <div className="grid grid-cols-5 gap-1.5 rounded-xl border border-amber-300/70 dark:border-neutral-600 bg-white/75 dark:bg-neutral-900/60 p-2">
                {Array.from({ length: factorA }).map((_, i) => {
                  const keep = i < diff;
                  return (
                    <span
                      key={i}
                      className={`inline-block h-3 w-3 rounded-full ${
                        keep
                          ? 'bg-amber-500 shadow-xs'
                          : 'bg-transparent border-2 border-amber-500/80 dark:border-amber-400/80'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          );
        }
        return (
          <div
            className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-2"
            aria-label={`Combine ${diff} and ${factorB}`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Combine {diff} and {factorB}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="flex flex-wrap gap-1 max-w-[140px] justify-center">
                {Array.from({ length: diff }).map((_, i) => (
                  <span key={`d-${i}`} className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 shadow-xs" />
                ))}
              </div>
              <span className="text-sm font-black text-neutral-500 dark:text-neutral-400">+</span>
              <div className="flex flex-wrap gap-1 max-w-[140px] justify-center">
                {Array.from({ length: factorB }).map((_, i) => (
                  <span key={`b-${i}`} className="inline-block h-2.5 w-2.5 rounded-full bg-sky-500 shadow-xs" />
                ))}
              </div>
            </div>
          </div>
        );
      }

      return (
        <div
          className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-1.5 w-full max-w-[280px] mx-auto"
          aria-label="Part-whole bar for subtraction"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            Part-Whole Bar
          </div>
          <div className="w-full space-y-1 text-xs font-black">
            <div className="w-full rounded-lg bg-amber-200/80 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 py-1 text-center text-amber-950 dark:text-amber-100">
              {missingSlot === 'first' ? '?' : factorA.toLocaleString()}
            </div>
            <div className="flex gap-1 w-full">
              <div className="flex-1 rounded-lg bg-amber-500 text-white py-1 text-center">
                {diff.toLocaleString()}
              </div>
              <div className="flex-1 rounded-lg border-2 border-dashed border-sky-400 dark:border-sky-500 bg-white/70 dark:bg-neutral-900/60 py-1 text-center text-sky-700 dark:text-sky-300">
                {missingSlot === 'second' ? '?' : factorB.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      );
    }

    const total = operation === 'division' ? factorA : factorA * factorB;
    const knownPart =
      operation === 'division'
        ? missingSlot === 'first'
          ? factorB
          : Math.floor(factorA / Math.max(1, factorB))
        : missingSlot === 'first'
        ? factorB
        : factorA;
    return (
      <div
        className="rounded-2xl bg-amber-50/90 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 p-3 flex flex-col items-center gap-1.5 w-full max-w-[280px] mx-auto"
        aria-label="Equal groups helper"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          Equal Groups
        </div>
        <div className="w-full space-y-1 text-xs font-black">
          <div className="w-full rounded-lg bg-amber-200/80 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 py-1 text-center text-amber-950 dark:text-amber-100">
            {operation === 'division' && missingSlot === 'first'
              ? '?'
              : `Total: ${total.toLocaleString()}`}
          </div>
          <div className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300 text-center">
            ? groups of {knownPart.toLocaleString()}
          </div>
        </div>
      </div>
    );
  }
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
                      ? 'bg-transparent border-2 border-amber-500/80 dark:border-amber-400/80'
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
