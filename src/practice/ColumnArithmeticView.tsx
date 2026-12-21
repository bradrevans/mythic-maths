import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

const PLACE_LABELS = ['O', 'T', 'H', 'Th', 'TTh', 'HTh'] as const;

export function getColumnCount(
  factorA: number,
  factorB: number,
  correctAnswer: number
): number {
  return Math.max(
    String(factorA).length,
    String(factorB).length,
    String(correctAnswer).length
  );
}

export function assembleColumnAnswer(columnDigits: string[]): {
  value: string;
  isContiguous: boolean;
} {
  let highestFilled = -1;
  for (let i = columnDigits.length - 1; i >= 0; i--) {
    if (columnDigits[i] !== '') {
      highestFilled = i;
      break;
    }
  }
  if (highestFilled === -1) {
    return { value: '', isContiguous: false };
  }

  let isContiguous = true;
  for (let i = 0; i <= highestFilled; i++) {
    if (columnDigits[i] === '') {
      isContiguous = false;
      break;
    }
  }

  const value = columnDigits
    .slice(0, highestFilled + 1)
    .reverse()
    .map((d) => d || '')
    .join('');

  return { value, isContiguous };
}

interface ColumnArithmeticViewProps {
  operation: 'addition' | 'subtraction';
  factorA: number;
  factorB: number;
  numCols: number;
  columnDigits: string[];
  activePlace: number;
  onSelectPlace: (placeIndex: number) => void;
  disabled?: boolean;
  compact?: boolean;
  onCarryToggle?: (placeIndex: number, newCarry: number) => void;
  onBorrowToggle?: (placeIndex: number, isBorrowed: boolean) => void;
  highlightCarryPlace?: number;
  highlightBorrowPlace?: number;
  onOpenGuide?: () => void;
}

function getDigitAtPlace(num: number, placeIndex: number): number | null {
  const str = String(num);
  const idxFromLeft = str.length - 1 - placeIndex;
  if (idxFromLeft < 0) return null;
  return Number(str[idxFromLeft]);
}

export const ColumnArithmeticView: React.FC<ColumnArithmeticViewProps> = ({
  operation,
  factorA,
  factorB,
  numCols,
  columnDigits,
  activePlace,
  onSelectPlace,
  disabled = false,
  compact = false,
  onCarryToggle,
  onBorrowToggle,
  highlightCarryPlace,
  highlightBorrowPlace,
  onOpenGuide,
}) => {
  // Carries for addition: keyed by placeIndex (1 = Tens, 2 = Hundreds, ...)
  const [carries, setCarries] = useState<Record<number, number>>({});
  // Borrows for subtraction: borrowedOut[placeIndex] = true means placeIndex lent 1 to (placeIndex - 1)
  const [borrowedOut, setBorrowedOut] = useState<Record<number, boolean>>({});

  // Render columns left-to-right: placeIndices = [numCols - 1, ..., 1, 0]
  const placeIndices = Array.from({ length: numCols }, (_, i) => numCols - 1 - i);
  const opSym = operation === 'addition' ? '+' : '−';

  const toggleCarry = (placeIndex: number) => {
    if (disabled || placeIndex === 0) return;
    soundEngine.playTap();
    const nextVal = carries[placeIndex] ? 0 : 1;
    setCarries((prev) => ({
      ...prev,
      [placeIndex]: nextVal,
    }));
    onCarryToggle?.(placeIndex, nextVal);
  };

  const toggleBorrow = (placeIndex: number) => {
    if (disabled || operation !== 'subtraction' || placeIndex === 0) return;
    const rawDigit = getDigitAtPlace(factorA, placeIndex);
    if (rawDigit === null) return;
    const hasBorrowIn = Boolean(borrowedOut[placeIndex + 1]);
    const effectiveBefore = rawDigit + (hasBorrowIn ? 10 : 0);
    if (!borrowedOut[placeIndex] && effectiveBefore <= 0) return;

    soundEngine.playTap();
    const nextVal = !borrowedOut[placeIndex];
    setBorrowedOut((prev) => ({
      ...prev,
      [placeIndex]: nextVal,
    }));
    onBorrowToggle?.(placeIndex, nextVal);
  };

  const colWidthClass = compact
    ? numCols >= 5
      ? 'w-8 sm:w-9'
      : 'w-9 sm:w-10'
    : numCols >= 5
    ? 'w-11 sm:w-13'
    : 'w-12 sm:w-14';
  const opWidthClass = compact ? 'w-6 sm:w-7' : 'w-8 sm:w-10';
  const digitRowHeight = compact ? 'h-9 sm:h-10' : 'h-11 sm:h-12';
  const digitTextClass = compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl';
  const carrySizeClass = compact ? 'h-5 w-5 text-[11px]' : 'h-6 w-6 text-xs';
  const answerBoxClass = compact
    ? 'w-8 h-10 sm:w-9 sm:h-11 text-xl sm:text-2xl rounded-lg'
    : 'w-10 h-12 sm:w-11 sm:h-14 text-2xl sm:text-3xl rounded-xl';

  return (
    <div className="py-2 flex flex-col items-center select-none">
      <div className="inline-flex flex-col items-end">
        {/* Place-value header row (Th | H | T | O) */}
        <div className="flex items-center">
          <div className={opWidthClass} />
          {placeIndices.map((placeIdx, i) => (
            <div
              key={`hdr-${placeIdx}`}
              className={`${colWidthClass} text-center text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 pb-1 ${
                i > 0 ? 'border-l border-neutral-200/70 dark:border-neutral-700/60' : ''
              }`}
            >
              {PLACE_LABELS[placeIdx] ?? ''}
            </div>
          ))}
        </div>

        {/* Addition tap-to-carry row */}
        {operation === 'addition' && numCols > 1 && (
          <div className="flex items-center mb-1">
            <div className={opWidthClass} />
            {placeIndices.map((placeIdx, i) => {
              const carryVal = carries[placeIdx] ?? 0;
              const canCarry = placeIdx > 0;
              return (
                <div
                  key={`carry-${placeIdx}`}
                  className={`${colWidthClass} flex justify-center py-0.5 ${
                    i > 0 ? 'border-l border-neutral-200/70 dark:border-neutral-700/60' : ''
                  }`}
                >
                  {canCarry ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleCarry(placeIdx)}
                      aria-label={`Carry to ${PLACE_LABELS[placeIdx] ?? placeIdx}`}
                      className={`${carrySizeClass} rounded-full font-black transition-all flex items-center justify-center ${
                        carryVal > 0
                          ? 'bg-amber-400 text-amber-950 shadow-sm scale-105'
                          : highlightCarryPlace === placeIdx
                          ? 'border-2 border-amber-400 bg-amber-400/20 text-amber-500 ring-4 ring-amber-400/40 animate-pulse'
                          : 'border border-dashed border-neutral-300 dark:border-neutral-600 text-neutral-300 dark:text-neutral-600 hover:border-amber-400 hover:text-amber-500'
                      }`}
                    >
                      {carryVal > 0 ? carryVal : '+'}
                    </button>
                  ) : (
                    <span className={carrySizeClass} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Top number (factorA) */}
        <div className={`flex items-center ${digitTextClass} font-black tabular-nums text-neutral-900 dark:text-neutral-100`}>
          <div className={opWidthClass} />
          {placeIndices.map((placeIdx, i) => {
            const digit = getDigitAtPlace(factorA, placeIdx);
            const isBorrowedOut = operation === 'subtraction' && Boolean(borrowedOut[placeIdx]);
            const hasBorrowIn = operation === 'subtraction' && Boolean(borrowedOut[placeIdx + 1]);
            const canBorrowFrom =
              operation === 'subtraction' &&
              placeIdx > 0 &&
              digit !== null &&
              (isBorrowedOut || digit + (hasBorrowIn ? 10 : 0) > 0);

            const reducedDigit =
              digit !== null ? digit + (hasBorrowIn ? 10 : 0) - 1 : null;

            return (
              <div
                key={`top-${placeIdx}`}
                className={`${colWidthClass} relative flex items-center justify-center ${digitRowHeight} ${
                  i > 0 ? 'border-l border-neutral-200/70 dark:border-neutral-700/60' : ''
                }`}
              >
                {digit !== null && (
                  <>
                    {/* Borrow-in '1' marker from the column to the left */}
                    {hasBorrowIn && !isBorrowedOut && (
                      <span className="absolute left-1 top-1 text-xs sm:text-sm font-black text-amber-600 dark:text-amber-400 leading-none">
                        1
                      </span>
                    )}

                    {canBorrowFrom ? (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleBorrow(placeIdx)}
                        title="Tap to borrow 1 to the next column"
                        aria-label={`Borrow from ${PLACE_LABELS[placeIdx] ?? placeIdx} digit ${digit}`}
                        className={`relative flex items-center justify-center w-full h-full rounded-lg transition-colors cursor-pointer ${
                          highlightBorrowPlace === placeIdx && !isBorrowedOut
                            ? 'bg-amber-400/20 ring-2 ring-amber-400 animate-pulse'
                            : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
                        }`}
                      >
                        {isBorrowedOut && reducedDigit !== null && (
                          <span className="absolute -top-1 right-1.5 text-xs sm:text-sm font-black text-amber-600 dark:text-amber-400 leading-none">
                            {reducedDigit}
                          </span>
                        )}
                        <span
                          className={
                            isBorrowedOut
                              ? 'line-through decoration-2 decoration-rose-500/80 opacity-40'
                              : ''
                          }
                        >
                          {digit}
                        </span>
                      </button>
                    ) : (
                      <span>{digit}</span>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom number (factorB) with operator */}
        <div className={`flex items-center ${digitTextClass} font-black tabular-nums text-neutral-900 dark:text-neutral-100`}>
          <div className={`${opWidthClass} text-center text-neutral-500 dark:text-neutral-400`}>
            {opSym}
          </div>
          {placeIndices.map((placeIdx, i) => {
            const digit = getDigitAtPlace(factorB, placeIdx);
            return (
              <div
                key={`bot-${placeIdx}`}
                className={`${colWidthClass} flex items-center justify-center ${digitRowHeight} ${
                  i > 0 ? 'border-l border-neutral-200/70 dark:border-neutral-700/60' : ''
                }`}
              >
                {digit !== null ? digit : ''}
              </div>
            );
          })}
        </div>

        {/* Horizontal equals bar */}
        <div className="w-full border-b-4 border-neutral-800 dark:border-neutral-200 my-1.5" />

        {/* Answer digit boxes (ones-first / column-by-column) */}
        <div className="flex items-center">
          <div className={opWidthClass} />
          {placeIndices.map((placeIdx, i) => {
            const val = columnDigits[placeIdx] ?? '';
            const isActive = !disabled && activePlace === placeIdx;
            return (
              <div
                key={`ans-${placeIdx}`}
                className={`${colWidthClass} flex justify-center py-0.5 ${
                  i > 0 ? 'border-l border-neutral-200/70 dark:border-neutral-700/60' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundEngine.playTap();
                    onSelectPlace(placeIdx);
                  }}
                  aria-label={`Answer ${PLACE_LABELS[placeIdx] ?? placeIdx} digit`}
                  className={`${answerBoxClass} border-2 font-black tabular-nums flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-amber-50 dark:bg-neutral-800 border-amber-500 dark:border-amber-400 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/35'
                      : val !== ''
                      ? 'bg-amber-50/70 dark:bg-neutral-800/80 border-amber-300 dark:border-amber-600 text-amber-900 dark:text-amber-200'
                      : 'bg-neutral-50 dark:bg-neutral-900/60 border-neutral-200 dark:border-neutral-700 text-neutral-300 dark:text-neutral-600'
                  }`}
                >
                  {val !== '' ? val : isActive ? '?' : ''}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subtle hint for kids */}
      {numCols > 1 && (
        <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
          <p className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500">
            {operation === 'addition'
              ? 'Start with Ones (O) • Tap + above to carry'
              : 'Start with Ones (O) • Tap a top digit to borrow'}
          </p>
          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onOpenGuide();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-2 py-0.5 text-[10px] font-bold text-neutral-600 dark:text-neutral-300 hover:border-amber-400 transition-colors"
            >
              ? How it works
            </button>
          )}
        </div>
      )}
    </div>
  );
};
