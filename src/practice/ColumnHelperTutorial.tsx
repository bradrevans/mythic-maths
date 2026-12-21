import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { ColumnArithmeticView } from './ColumnArithmeticView';

interface ColumnHelperTutorialProps {
  operation: 'addition' | 'subtraction';
  onComplete: () => void;
}

export const ColumnHelperTutorial: React.FC<ColumnHelperTutorialProps> = ({
  operation,
  onComplete,
}) => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [digits, setDigits] = useState<string[]>(['', '']);
  const [activePlace, setActivePlace] = useState(0);

  const isAdd = operation === 'addition';
  const factorA = isAdd ? 27 : 42;
  const factorB = isAdd ? 15 : 17;

  const handleDigitTap = (expectedDigit: string, targetPlace: number, nextStep: 1 | 2 | 3) => {
    soundEngine.playTap();
    setDigits((prev) => {
      const next = [...prev];
      next[targetPlace] = expectedDigit;
      return next;
    });
    setActivePlace(targetPlace === 0 ? 1 : 1);
    if (nextStep === 3) {
      soundEngine.playCorrect();
    }
    setStep(nextStep);
  };

  const handleCarryToggle = (placeIndex: number, newCarry: number) => {
    if (isAdd && step === 1 && placeIndex === 1 && newCarry === 1) {
      setStep(2);
    }
  };

  const handleBorrowToggle = (placeIndex: number, isBorrowed: boolean) => {
    if (!isAdd && step === 0 && placeIndex === 1 && isBorrowed) {
      setStep(1);
    }
  };

  const stepMeta = isAdd
    ? [
        {
          badge: 'Step 1 of 3 • Ones First',
          text: 'Always start on the right in the Ones (O) column. 7 + 5 = 12, so put 2 in the Ones box.',
          actionLabel: 'Tap 2 for Ones',
          actionDigit: '2',
          targetPlace: 0,
          nextStep: 1 as const,
        },
        {
          badge: 'Step 2 of 3 • Tap to Carry',
          text: 'Now carry the 1 ten! Tap the glowing + circle above the Tens (T) column.',
          actionLabel: null,
          actionDigit: null,
          targetPlace: 1,
          nextStep: 2 as const,
        },
        {
          badge: 'Step 3 of 3 • Finish Tens',
          text: 'Add the Tens column including your carry: 1 + 2 + 1 = 4.',
          actionLabel: 'Tap 4 for Tens',
          actionDigit: '4',
          targetPlace: 1,
          nextStep: 3 as const,
        },
        {
          badge: 'Ready!',
          text: 'Nice! 27 + 15 = 42. You can always start on the right and tap + above any column to carry.',
          actionLabel: null,
          actionDigit: null,
          targetPlace: 1,
          nextStep: 3 as const,
        },
      ][step]
    : [
        {
          badge: 'Step 1 of 3 • Tap to Borrow',
          text: 'Start in Ones (O): 2 is smaller than 7! Tap the glowing 4 in the Tens (T) column to borrow 1 ten.',
          actionLabel: null,
          actionDigit: null,
          targetPlace: 0,
          nextStep: 1 as const,
        },
        {
          badge: 'Step 2 of 3 • Subtract Ones',
          text: 'Great! Now you have 12 − 7 = 5 in the Ones (O) column.',
          actionLabel: 'Tap 5 for Ones',
          actionDigit: '5',
          targetPlace: 0,
          nextStep: 2 as const,
        },
        {
          badge: 'Step 3 of 3 • Subtract Tens',
          text: 'Finish the Tens (T) column: 3 − 1 = 2.',
          actionLabel: 'Tap 2 for Tens',
          actionDigit: '2',
          targetPlace: 1,
          nextStep: 3 as const,
        },
        {
          badge: 'Ready!',
          text: 'Awesome! 42 − 17 = 25. Tap any top digit to borrow, or tap it again to undo.',
          actionLabel: null,
          actionDigit: null,
          targetPlace: 1,
          nextStep: 3 as const,
        },
      ][step];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="column-helper-guide-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-amber-100 dark:bg-amber-900/50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-200">
              {stepMeta.badge}
            </span>
            <h2
              id="column-helper-guide-title"
              className="mt-1 text-lg sm:text-xl font-black text-neutral-900 dark:text-neutral-100"
            >
              {isAdd ? 'How Column Addition Works' : 'How Column Subtraction Works'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onComplete();
            }}
            aria-label="Close guide"
            className="h-9 w-9 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 font-black text-sm flex items-center justify-center shrink-0"
          >
            ✕
          </button>
        </div>

        <p className="min-h-[3.75rem] flex items-center text-sm font-medium text-neutral-700 dark:text-neutral-300 leading-snug">
          {stepMeta.text}
        </p>

        <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 py-2">
          <ColumnArithmeticView
            operation={operation}
            factorA={factorA}
            factorB={factorB}
            numCols={2}
            columnDigits={digits}
            activePlace={activePlace}
            onSelectPlace={() => {}}
            highlightCarryPlace={isAdd && step === 1 ? 1 : undefined}
            highlightBorrowPlace={!isAdd && step === 0 ? 1 : undefined}
            onCarryToggle={handleCarryToggle}
            onBorrowToggle={handleBorrowToggle}
            disabled={step === 3}
          />
        </div>

        <div className="h-12 flex items-center justify-center">
          {stepMeta.actionDigit ? (
            <Button
              size="lg"
              onClick={() =>
                handleDigitTap(
                  stepMeta.actionDigit!,
                  stepMeta.targetPlace,
                  stepMeta.nextStep
                )
              }
              className="w-full"
            >
              {stepMeta.actionLabel}
            </Button>
          ) : step === 3 ? (
            <Button
              size="lg"
              onClick={() => {
                soundEngine.playTap();
                onComplete();
              }}
              className="w-full"
            >
              Start Practising →
            </Button>
          ) : (
            <div className="text-xs font-bold text-amber-600 dark:text-amber-400 animate-pulse py-2">
              {isAdd ? '↑ Tap the glowing + circle above' : '↑ Tap the glowing 4 above'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
