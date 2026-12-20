import React, { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { KeypadNumpad } from '../practice/KeypadNumpad';
import { AppScreen, useSanctuary } from '../state/SanctuaryContext';

interface ParentPinScreenProps {
  targetScreen: AppScreen;
  onUnlocked: () => void;
  onCancel: () => void;
}

export const ParentPinScreen: React.FC<ParentPinScreenProps> = ({
  targetScreen,
  onUnlocked,
  onCancel,
}) => {
  const { state, updateSettings } = useSanctuary();
  const savedPin = state.profile?.settings.parentPin ?? null;
  const hasExistingPin = Boolean(savedPin && savedPin.length === 4);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [creatingStep, setCreatingStep] = useState<'enter' | 'confirm'>('enter');
  const [error, setError] = useState('');

  const activeValue = hasExistingPin
    ? pin
    : creatingStep === 'enter'
    ? pin
    : confirmPin;

  const handleDigit = useCallback(
    (digit: string) => {
      setError('');
      if (hasExistingPin || creatingStep === 'enter') {
        setPin((prev) => (prev.length >= 4 ? prev : prev + digit));
      } else {
        setConfirmPin((prev) => (prev.length >= 4 ? prev : prev + digit));
      }
    },
    [creatingStep, hasExistingPin]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    if (hasExistingPin || creatingStep === 'enter') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setConfirmPin((prev) => prev.slice(0, -1));
    }
  }, [creatingStep, hasExistingPin]);

  const handleSubmit = useCallback(async () => {
    if (!hasExistingPin) {
      if (creatingStep === 'enter') {
        if (pin.length !== 4) {
          setError('Please enter a 4-digit PIN.');
          return;
        }
        setCreatingStep('confirm');
        return;
      }
      if (confirmPin !== pin) {
        setError('PINs do not match. Please try again.');
        setConfirmPin('');
        return;
      }
      await updateSettings({ parentPin: pin });
      onUnlocked();
      return;
    }

    if (pin === savedPin) {
      onUnlocked();
    } else {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    }
  }, [confirmPin, creatingStep, hasExistingPin, onUnlocked, pin, savedPin, updateSettings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (activeValue.length < 4) {
          soundEngine.playTap();
          handleDigit(e.key);
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        soundEngine.playTap();
        handleBackspace();
      } else if (e.key === 'Enter' && activeValue.length === 4) {
        e.preventDefault();
        void handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeValue.length, handleBackspace, handleDigit, handleSubmit]);

  const title = targetScreen === 'custom_setup' ? 'Manage Quests' : 'Parent Console';

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-lg p-6 sm:p-8 space-y-5 text-center">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Parent Verification Required
          </div>
          <h1 className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
            {title}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {hasExistingPin
              ? 'Enter your 4-digit Parent PIN to continue.'
              : creatingStep === 'enter'
              ? 'Create a 4-digit Parent PIN to protect parent pages.'
              : 'Confirm your 4-digit Parent PIN.'}
          </p>
        </div>

        {/* 4-dot PIN display */}
        <div className="flex justify-center gap-3 py-1" aria-label="PIN entry">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < activeValue.length;
            return (
              <div
                key={idx}
                style={filled ? { borderColor: 'var(--accent-500)' } : undefined}
                className={`h-12 w-12 rounded-2xl border-2 flex items-center justify-center text-2xl font-black transition-colors ${
                  filled
                    ? 'bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                    : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-400'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>
        )}

        <KeypadNumpad
          onDigit={handleDigit}
          onBackspace={handleBackspace}
          onSubmit={() => void handleSubmit()}
          digitsDisabled={activeValue.length >= 4}
          canSubmit={activeValue.length === 4}
        />

        <div className="pt-1">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            ← Back to Sanctuary
          </Button>
        </div>
      </div>
    </div>
  );
};
