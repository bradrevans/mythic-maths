import React from 'react';

interface VisualArrayHintProps {
  factorA: number;
  factorB: number;
  showAnswer?: boolean;
}

/**
 * Renders a dot array showing factorA groups of factorB dots.
 */
export const VisualArrayHint: React.FC<VisualArrayHintProps> = ({
  factorA,
  factorB,
  showAnswer = false,
}) => {
  const product = factorA * factorB;
  const isCompact = factorA > 8 || factorB > 8;

  return (
    <div
      className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3 flex flex-col items-center gap-2"
      aria-label={`${factorA} rows of ${factorB} dots`}
    >
      <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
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
        <div className="text-xs font-extrabold text-emerald-700">
          Total = {product}
        </div>
      )}
    </div>
  );
};
