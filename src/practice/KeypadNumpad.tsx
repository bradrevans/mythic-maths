import React from 'react';
import { soundEngine } from '../audio/soundEngine';

interface KeypadNumpadProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  disabled?: boolean;
  digitsDisabled?: boolean;
  canSubmit?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export const KeypadNumpad: React.FC<KeypadNumpadProps> = ({
  onDigit,
  onBackspace,
  onSubmit,
  disabled = false,
  digitsDisabled = false,
  canSubmit = true,
}) => {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full max-w-[300px] mx-auto select-none">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled || digitsDisabled}
          onClick={() => {
            soundEngine.playTap();
            onDigit(k);
          }}
          className="min-h-[46px] sm:min-h-[56px] min-w-[56px] rounded-2xl bg-white dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100 shadow-sm hover:bg-amber-50 dark:hover:bg-neutral-700 hover:border-amber-300 active:scale-95 transition-all disabled:opacity-50"
        >
          {k}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled || digitsDisabled}
        onClick={() => {
          soundEngine.playTap();
          onDigit('0');
        }}
        className="min-h-[46px] sm:min-h-[56px] min-w-[56px] rounded-2xl bg-white dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100 shadow-sm hover:bg-amber-50 dark:hover:bg-neutral-700 hover:border-amber-300 active:scale-95 transition-all disabled:opacity-50"
      >
        0
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          soundEngine.playTap();
          onBackspace();
        }}
        aria-label="Backspace"
        className="col-span-2 min-h-[46px] sm:min-h-[56px] rounded-2xl bg-neutral-100 dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 text-lg font-extrabold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 active:scale-95 transition-all disabled:opacity-50"
      >
        ⌫
      </button>
      <button
        type="button"
        disabled={disabled || !canSubmit}
        onClick={onSubmit}
        aria-label="Submit answer"
        style={{
          backgroundColor: 'var(--accent-500)',
          borderColor: 'var(--accent-700)',
        }}
        className="col-span-3 mt-1 sm:mt-1.5 min-h-[50px] sm:min-h-[60px] rounded-2xl border-2 border-b-4 active:border-b-2 text-lg sm:text-xl font-black text-white shadow-sm hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-45"
      >
        Go
      </button>
    </div>
  );
};
