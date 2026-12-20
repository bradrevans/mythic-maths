import React, { useEffect, useState } from 'react';
import { Button } from '../components/common/Button';
import { MYTHIC_GOLD, MythicLogo } from '../components/common/MythicLogo';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import {
  ACCENT_COLOR_OPTIONS,
  PRESET_PET_NAMES,
  sanitizePetNickname,
} from '../data/constants';
import { CREATURE_LIST } from '../data/creatures';
import {
  CurriculumStage,
  getTemplateOperation,
  resolveTemplateConfig,
  STARTER_TEMPLATES,
  YEAR_GROUP_OPTIONS,
} from '../data/starterTemplates';
import { AccentColor, MathOperation, SpeciesId } from '../engine/types';
import { KeypadNumpad } from '../practice/KeypadNumpad';
import { useSanctuary } from '../state/SanctuaryContext';

function pickRandomName(exclude?: string): string {
  const pool = PRESET_PET_NAMES.filter((n) => n !== exclude);
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] ?? PRESET_PET_NAMES[0];
}

function parseOnboardingStepFromPath(pathname: string): 1 | 2 | 3 | 4 | 5 {
  const match = pathname.match(/^\/onboarding\/([1-5])\/?$/);
  if (match) return Number(match[1]) as 1 | 2 | 3 | 4 | 5;
  return 1;
}

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding, state, updateSettings } = useSanctuary();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(() =>
    typeof window !== 'undefined' ? parseOnboardingStepFromPath(window.location.pathname) : 1
  );
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesId>('dragon');
  const [petName, setPetName] = useState<string>('');
  const [nameError, setNameError] = useState<string>('');
  const [selectedOperation, setSelectedOperation] = useState<'all' | MathOperation>('all');
  const [selectedStage, setSelectedStage] = useState<'all' | CurriculumStage>('all');
  const [sessionSetupMode, setSessionSetupMode] = useState<'later' | 'add'>('add');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [accentColor, setAccentColor] = useState<AccentColor>(
    state.profile?.settings.accentColor ?? 'orange'
  );
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinStage, setPinStage] = useState<'enter' | 'confirm' | 'confirmed'>('enter');
  const [pinError, setPinError] = useState('');

  const isDark = state.profile?.settings.theme === 'dark';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const initialStep = parseOnboardingStepFromPath(window.location.pathname);
    window.history.replaceState(
      { ...(window.history.state ?? {}), onboardingStep: initialStep },
      '',
      `/onboarding/${initialStep}`
    );
    const onPop = (e: PopStateEvent) => {
      const s = e.state?.onboardingStep;
      if (s === 1 || s === 2 || s === 3 || s === 4 || s === 5) {
        setStep(s);
      } else {
        setStep(parseOnboardingStepFromPath(window.location.pathname));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const goToStep = (nextStep: 1 | 2 | 3 | 4 | 5) => {
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { ...(window.history.state ?? {}), onboardingStep: nextStep },
        '',
        `/onboarding/${nextStep}`
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setStep(nextStep);
  };

  const toggleTemplateId = (id: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePinGo = () => {
    setPinError('');
    if (pinStage === 'enter') {
      if (pinInput.length !== 4) {
        setPinError('Please enter a 4-digit PIN.');
        return;
      }
      setPinStage('confirm');
      setConfirmPinInput('');
      return;
    }
    if (pinStage === 'confirm') {
      if (confirmPinInput !== pinInput) {
        setPinError('PINs do not match. Please try again.');
        setConfirmPinInput('');
        return;
      }
      setPinStage('confirmed');
    }
  };

  const handleFinish = async () => {
    if (pinStage !== 'confirmed' || pinInput.length !== 4) {
      setPinError('Please enter and confirm your 4-digit Parent PIN first.');
      return;
    }

    const firstQuests =
      sessionSetupMode === 'later'
        ? []
        : selectedTemplateIds
            .map((id) => STARTER_TEMPLATES.find((t) => t.id === id))
            .filter((t): t is NonNullable<typeof t> => Boolean(t))
            .map((t) => ({
              name: t.name,
              config: resolveTemplateConfig(t, state.factStats),
            }));

    const cleanCheck = sanitizePetNickname(petName);
    const finalPetName = cleanCheck.valid ? cleanCheck.cleaned : 'Aurelia';

    await completeOnboarding({
      speciesId: selectedSpecies,
      petName: finalPetName,
      firstQuests,
      parentPin: pinInput,
      accentColor,
    });
  };

  const activeStageInfo =
    selectedStage === 'all'
      ? null
      : YEAR_GROUP_OPTIONS.find((y) => y.id === selectedStage) ?? null;

  const displayedTemplates = STARTER_TEMPLATES.filter((t) => {
    if (t.isDynamicWeakSpots) return false;
    if (selectedOperation !== 'all' && getTemplateOperation(t) !== selectedOperation) {
      return false;
    }
    if (selectedStage !== 'all' && t.stage !== selectedStage) return false;
    return true;
  });

  return (
    <div className="min-h-[100dvh] bg-neutral-50 dark:bg-neutral-950 flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-800 shadow-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
        {/* Progress Dots & Theme Toggle */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Step {step} of 5
          </span>
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5 sm:gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <span
                  key={s}
                  className={`h-2.5 w-6 sm:w-8 rounded-full ${
                    s <= step ? 'bg-amber-400' : 'bg-neutral-200 dark:bg-neutral-700'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm flex items-center justify-center"
            >
              {isDark ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        {step === 1 && (
          <div className="text-center space-y-4 sm:space-y-5 py-1 sm:py-4">
            <div className="flex items-center justify-center gap-3">
              <MythicLogo size={52} className="shrink-0" />
              <span
                className="font-logo text-2xl sm:text-4xl font-black tracking-wider uppercase"
                style={{ color: MYTHIC_GOLD }}
              >
                Mythic Tables
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100">
              Welcome!
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 max-w-lg mx-auto">
              Adopt a mythical companion, practice maths at your own pace, and decorate a cozy
              sanctuary. Earn coins to buy fun toys and treasures for your pet to play with!
            </p>
            <div className="rounded-2xl bg-amber-100 dark:bg-amber-500/20 border-2 border-amber-400 dark:border-amber-500/60 px-4 py-3 sm:px-5 sm:py-4 max-w-lg mx-auto text-left shadow-sm space-y-1">
              <div className="text-xs sm:text-sm font-black text-amber-900 dark:text-amber-200">
                Parent &amp; Child Setup Notice
              </div>
              <p className="text-xs sm:text-sm font-semibold text-amber-900/90 dark:text-amber-100">
                Please complete this quick setup together: your child picks and names their
                companion and chooses their favourite colour, while the parent picks initial maths
                sessions and sets a 4-digit PIN.
              </p>
            </div>
            <div className="pt-1 sm:pt-2">
              <Button size="lg" onClick={() => goToStep(2)}>
                Start Adventure →
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
                Choose Your First Companion
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                Your first companion and their habitat are free! You can unlock the others later by playing.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {CREATURE_LIST.map((c) => {
                const active = selectedSpecies === c.speciesId;
                return (
                  <button
                    key={c.speciesId}
                    type="button"
                    onClick={() => setSelectedSpecies(c.speciesId)}
                    className={`rounded-3xl pt-6 pb-4 px-4 border-2 text-center transition-transform flex flex-col items-center gap-2 ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-md scale-[1.02]'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-amber-300'
                    }`}
                  >
                    <PetActorSvg speciesId={c.speciesId} size={110} isCelebrating={active} />
                    <div className="font-black text-neutral-900 dark:text-neutral-100">
                      {c.displayName}
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-300">{c.tagline}</p>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="secondary" onClick={() => goToStep(1)}>
                ← Back
              </Button>
              <Button onClick={() => goToStep(3)}>Next: Name Companion →</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
                Name Your Companion
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                Type your own nickname or roll the dice for a random mythical name (up to 16 letters/numbers).
              </p>
            </div>
            <div className="flex justify-center">
              <PetActorSvg speciesId={selectedSpecies} size={130} isCelebrating />
            </div>
            <div className="w-full max-w-xs mx-auto">
              <div className="grid grid-cols-[1fr_48px] items-center gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={petName}
                  onChange={(e) => {
                    setPetName(e.target.value);
                    setNameError('');
                  }}
                  placeholder="Type a nickname..."
                  className="w-full min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 text-center text-lg font-extrabold text-neutral-900 dark:text-neutral-100 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPetName((prev) => pickRandomName(prev));
                    setNameError('');
                  }}
                  title="Roll a random mythical name"
                  aria-label="Roll a random mythical name"
                  className="h-[48px] w-[48px] rounded-2xl text-xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 hover:border-amber-400 active:scale-95 transition-transform flex items-center justify-center"
                >
                  🎲
                </button>
              </div>
              {nameError && (
                <p className="mt-1.5 text-center text-xs font-bold text-rose-600 dark:text-rose-400">
                  {nameError}
                </p>
              )}
            </div>

            {/* Favourite Accent Colour Picker */}
            <div className="pt-2 space-y-2 text-center">
              <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Pick Your Favourite Colour
              </div>
              <div className="grid grid-cols-6 gap-3 max-w-xs mx-auto justify-items-center">
                {ACCENT_COLOR_OPTIONS.map((c) => {
                  const selected = accentColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setAccentColor(c.id);
                        document.documentElement.style.setProperty('--accent-500', c.hex500);
                        document.documentElement.style.setProperty('--accent-600', c.hex600);
                        document.documentElement.style.setProperty('--accent-700', c.hex700);
                      }}
                      title={c.label}
                      aria-label={c.label}
                      className={`h-11 w-11 rounded-full border-4 transition-transform ${
                        selected
                          ? 'scale-110 border-neutral-900 dark:border-white shadow-md'
                          : 'border-white dark:border-neutral-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex500 }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="secondary" onClick={() => goToStep(2)}>
                ← Back
              </Button>
              <Button
                onClick={() => {
                  const check = sanitizePetNickname(petName);
                  if (!check.valid) {
                    setNameError(check.reason ?? 'Invalid name');
                    return;
                  }
                  setPetName(check.cleaned);
                  goToStep(4);
                }}
              >
                Next: Pick Maths Sessions →
              </Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
                Initial Maths Sessions
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                Would you like to add starter sessions now, or set them up later in the Practice Hub?
              </p>
            </div>

            {/* Step 4A: Isolated choice — Add Now vs Set Up Later */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSessionSetupMode('add')}
                style={
                  sessionSetupMode === 'add'
                    ? { borderColor: 'var(--accent-500)' }
                    : undefined
                }
                className={`rounded-2xl border-2 p-3.5 text-left ${
                  sessionSetupMode === 'add'
                    ? 'bg-neutral-50 dark:bg-neutral-800 shadow-sm'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-neutral-400'
                }`}
              >
                <div className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                  Add Starter Sessions Now
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Browse by school year or search and pick as many as you like.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSessionSetupMode('later')}
                style={
                  sessionSetupMode === 'later'
                    ? { borderColor: 'var(--accent-500)' }
                    : undefined
                }
                className={`rounded-2xl border-2 p-3.5 text-left ${
                  sessionSetupMode === 'later'
                    ? 'bg-neutral-50 dark:bg-neutral-800 shadow-sm'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-neutral-400'
                }`}
              >
                <div className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                  Set Up Later
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Start with an empty Practice Hub and create custom quests anytime.
                </div>
              </button>
            </div>

            {sessionSetupMode === 'later' ? (
              <div className="h-[510px] rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-800/40 p-6 flex flex-col items-center justify-center text-center gap-2">
                <div className="text-base font-black text-neutral-900 dark:text-neutral-100">
                  No Starter Sessions Selected
                </div>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 max-w-md">
                  Your Practice Hub will start empty. Whenever you&rsquo;re ready, head to the{' '}
                  <strong>Practice Hub</strong> and use your Parent PIN to build custom quests or
                  pick starter templates.
                </p>
              </div>
            ) : (
              <div className="h-[510px] flex flex-col justify-between gap-3 pt-1">
                <div className="space-y-2 min-h-0 flex-1 flex flex-col">
                  {/* Operation Filter */}
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {(
                      [
                        { id: 'all', label: 'All Operations' },
                        { id: 'multiplication', label: 'Multiplication (×)' },
                        { id: 'division', label: 'Division (÷)' },
                        { id: 'addition', label: 'Addition (+)' },
                        { id: 'subtraction', label: 'Subtraction (−)' },
                      ] as const
                    ).map((op) => {
                      const active = selectedOperation === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setSelectedOperation(op.id)}
                          style={
                            active
                              ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
                              : undefined
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            active
                              ? 'text-white'
                              : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          {op.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Year Filter */}
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedStage('all')}
                      style={
                        selectedStage === 'all'
                          ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
                          : undefined
                      }
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        selectedStage === 'all'
                          ? 'text-white'
                          : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      All Years
                    </button>
                    {YEAR_GROUP_OPTIONS.map((yg) => {
                      const active = selectedStage === yg.id;
                      return (
                        <button
                          key={yg.id}
                          type="button"
                          onClick={() => setSelectedStage(yg.id)}
                          style={
                            active
                              ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
                              : undefined
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            active
                              ? 'text-white'
                              : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          {yg.label} ({yg.ages})
                        </button>
                      );
                    })}
                  </div>

                  {/* Fixed-height curriculum guidance box */}
                  <div className="h-[60px] shrink-0 flex items-center rounded-2xl bg-amber-50 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-100 overflow-y-auto">
                    {activeStageInfo
                      ? activeStageInfo.guidance
                      : 'Showing all templates across Reception / Year 1 through Year 6. Pick a school year above for curriculum guidance.'}
                  </div>

                  {/* Flex-fill scrollable template list */}
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {displayedTemplates.map((t) => {
                        const active = selectedTemplateIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTemplateId(t.id)}
                            className={`rounded-2xl border-2 p-3 text-left ${
                              active
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 shadow-sm'
                                : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-amber-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-sm text-neutral-900 dark:text-neutral-100">
                                {active ? '✓ ' : ''}
                                {t.name}
                              </span>
                              <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200 shrink-0">
                                {t.badge}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                              {t.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Selected counter + Clear all */}
                <div className="shrink-0 flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 px-3.5 py-2.5 text-xs">
                  <span className="font-extrabold text-neutral-700 dark:text-neutral-200">
                    Selected Sessions: {selectedTemplateIds.length}
                  </span>
                  {selectedTemplateIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTemplateIds([])}
                      className="font-bold text-neutral-500 dark:text-neutral-400 underline hover:text-neutral-800 dark:hover:text-neutral-100"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button variant="secondary" onClick={() => goToStep(3)}>
                ← Back
              </Button>
              <Button
                disabled={sessionSetupMode === 'add' && selectedTemplateIds.length === 0}
                onClick={() => goToStep(5)}
              >
                Next: Set Parent PIN →
              </Button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
                Set Your Parent PIN
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                Parents use this 4-digit PIN to open the Parent Console and manage quests.
              </p>
            </div>

            {/* Required Parent PIN using Keypad with 2-step Confirm */}
            <div className="rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 p-4 space-y-3">
              <div className="text-center">
                <div className="text-sm font-black text-neutral-800 dark:text-neutral-100">
                  {pinStage === 'enter'
                    ? 'Step 1: Enter 4-Digit Parent PIN'
                    : pinStage === 'confirm'
                    ? 'Step 2: Confirm Your 4-Digit PIN'
                    : 'Parent PIN Confirmed'}
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {pinStage === 'enter'
                    ? 'Enter 4 digits and press Go.'
                    : pinStage === 'confirm'
                    ? 'Enter the same 4 digits again and press Go to confirm.'
                    : 'Your Parent PIN is locked in!'}
                </p>
              </div>

              {/* 4-dot PIN display (turns green when confirmed) */}
              <div className="flex justify-center gap-3">
                {[0, 1, 2, 3].map((idx) => {
                  const activePin = pinStage === 'confirm' ? confirmPinInput : pinInput;
                  const filled = idx < activePin.length;
                  return (
                    <div
                      key={idx}
                      style={
                        pinStage !== 'confirmed' && filled
                          ? { borderColor: 'var(--accent-500)' }
                          : undefined
                      }
                      className={`h-11 w-11 rounded-2xl border-2 flex items-center justify-center text-2xl font-black ${
                        pinStage === 'confirmed'
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300'
                          : filled
                          ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white'
                          : 'border-neutral-200 dark:border-neutral-700 bg-white/60 dark:bg-neutral-900/50 text-neutral-400'
                      }`}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {pinStage === 'confirmed' ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setPinStage('enter');
                      setPinInput('');
                      setConfirmPinInput('');
                      setPinError('');
                    }}
                    className="text-xs font-bold text-neutral-500 dark:text-neutral-400 underline hover:text-neutral-800 dark:hover:text-neutral-200"
                  >
                    Change PIN
                  </button>
                </div>
              ) : (
                <KeypadNumpad
                  onDigit={(d) => {
                    setPinError('');
                    if (pinStage === 'enter') {
                      setPinInput((prev) => (prev.length >= 4 ? prev : prev + d));
                    } else {
                      setConfirmPinInput((prev) => (prev.length >= 4 ? prev : prev + d));
                    }
                  }}
                  onBackspace={() => {
                    setPinError('');
                    if (pinStage === 'enter') {
                      setPinInput((prev) => prev.slice(0, -1));
                    } else {
                      setConfirmPinInput((prev) => prev.slice(0, -1));
                    }
                  }}
                  onSubmit={handlePinGo}
                  digitsDisabled={
                    (pinStage === 'enter' ? pinInput.length : confirmPinInput.length) >= 4
                  }
                  canSubmit={
                    pinStage === 'enter'
                      ? pinInput.length === 4
                      : confirmPinInput.length === 4
                  }
                />
              )}

              {pinError && (
                <p className="text-center text-xs font-bold text-rose-600 dark:text-rose-400">
                  {pinError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button variant="secondary" onClick={() => goToStep(4)}>
                ← Back
              </Button>
              <Button
                size="lg"
                variant="primary"
                disabled={pinStage !== 'confirmed'}
                onClick={handleFinish}
              >
                Enter Sanctuary
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
