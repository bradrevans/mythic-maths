import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { systemClock } from '../engine/clock';
import {
  buildSessionQueue,
  isCountsTowardFluency,
  normalizeCustomConfig,
} from '../engine/customPicker';
import {
  calculateCoinsEarned,
  calculateSessionCompletionBonus,
} from '../engine/economy';
import { classifyError } from '../engine/errorClassifier';
import {
  clampLatency,
  classifyFactFromAttempts,
  computeAllFactStats,
  evaluateRelics,
  getAttemptFactKey,
} from '../engine/mastery';
import {
  AttemptRecord,
  MathOperation,
  PracticeSession,
  QuestionCandidate,
} from '../engine/types';
import {
  assembleColumnAnswer,
  ColumnArithmeticView,
  getColumnCount,
} from '../practice/ColumnArithmeticView';
import { ColumnHelperTutorial } from '../practice/ColumnHelperTutorial';
import { getPetEggShakeLevel, getPetEggStage } from '../engine/petVariants';
import { KeypadNumpad } from '../practice/KeypadNumpad';
import { TimerPill } from '../practice/TimerPill';
import { VisualArrayHint } from '../practice/VisualArrayHint';
import { useSanctuary } from '../state/SanctuaryContext';

function getOperationSymbol(op: MathOperation): string {
  switch (op) {
    case 'division':
      return '÷';
    case 'addition':
      return '+';
    case 'subtraction':
      return '−';
    default:
      return '×';
  }
}

function getOperationSpoken(op: MathOperation): string {
  switch (op) {
    case 'division':
      return 'divided by';
    case 'addition':
      return 'plus';
    case 'subtraction':
      return 'minus';
    default:
      return 'times';
  }
}

function getFactResult(q: QuestionCandidate): number {
  if (typeof q.correctAnswer === 'number') return q.correctAnswer;
  switch (q.operation) {
    case 'division':
      return q.factorB > 0 ? Math.floor(q.factorA / q.factorB) : 0;
    case 'addition':
      return q.factorA + q.factorB;
    case 'subtraction':
      return q.factorA - q.factorB;
    default:
      return q.factorA * q.factorB;
  }
}

function getCorrectAnswer(q: QuestionCandidate): number {
  if (q.missingSlot === 'first') return q.factorA;
  if (q.missingSlot === 'second') return q.factorB;
  return getFactResult(q);
}

export const ActivePracticeScreen: React.FC = () => {
  const { state, finishPracticeSession, navigate, updateSettings } = useSanctuary();
  const profile = state.profile;
  const rawConfig = state.activeQuestConfig;

  const config = useMemo(
    () => (rawConfig ? normalizeCustomConfig(rawConfig) : null),
    [rawConfig]
  );

  const [queue, setQueue] = useState<QuestionCandidate[]>(() => {
    if (!config) return [];
    return buildSessionQueue({
      config,
      factStats: state.factStats,
      nowMs: systemClock.nowMs(),
    });
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [columnDigits, setColumnDigits] = useState<string[]>([]);
  const [activePlace, setActivePlace] = useState(0);
  const [streak, setStreak] = useState(0);
  const [coinsThisRun, setCoinsThisRun] = useState(0);
  const [feedback, setFeedback] = useState<{
    type: 'correct' | 'wrong';
    message: string;
    correctProduct: number;
    coinsGained?: number;
  } | null>(null);
  const [wobble, setWobble] = useState(false);
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [manualGuideOp, setManualGuideOp] = useState<'addition' | 'subtraction' | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Timers
  const [questionRemaining, setQuestionRemaining] = useState<number>(
    config?.perQuestionSeconds ?? 10
  );
  const [globalRemaining, setGlobalRemaining] = useState<number>(
    config?.durationSeconds ?? 60
  );

  const sessionIdRef = useRef(`sess-${systemClock.nowMs()}`);
  const sessionStartMsRef = useRef(systemClock.nowMs());
  const questionStartPerfRef = useRef(
    typeof performance !== 'undefined' ? performance.now() : Date.now()
  );
  const sessionAttemptsRef = useRef<AttemptRecord[]>([]);
  const retriedKeysRef = useRef<Set<string>>(new Set());
  const coinsBreakdownRef = useRef({
    modeCoins: 0,
    streakBonus: 0,
    firstFluentBonus: 0,
    relicBonus: 0,
  });
  const newlyRelicsRef = useRef<string[]>([]);
  const newlyFluentKeysRef = useRef<string[]>([]);
  const upgradedFactKeysRef = useRef<string[]>([]);
  const finishingRef = useRef(false);

  const currentQuestion = queue[currentIndex] ?? null;

  const autoSubmit = useMemo(() => {
    if (!config || !profile) return false;
    return config.autoSubmitOverride ?? profile.settings.autoSubmitOnMatch;
  }, [config, profile]);

  const finishRun = useCallback(async () => {
    if (!config || !profile || finishingRef.current) return;
    finishingRef.current = true;

    const endedAt = systemClock.nowMs();
    const elapsedSec = Math.round((endedAt - sessionStartMsRef.current) / 1000);
    const attempts = sessionAttemptsRef.current;
    const correctCount = attempts.filter((a) => a.isCorrect).length;
    const completionBonus = calculateSessionCompletionBonus(
      config,
      attempts.length,
      correctCount,
      elapsedSec
    );

    const session: PracticeSession = {
      id: sessionIdRef.current,
      startedAt: sessionStartMsRef.current,
      endedAt,
      mode: 'custom_practice',
      petId: profile.activePetId,
      totalQuestions: attempts.length,
      correctCount,
      coinsEarned: coinsThisRun,
      completionBonus,
      customPresetId: state.activePresetId,
      questLabel: state.activeQuestLabel,
      customConfigSnapshot: config,
    };

    soundEngine.playCelebration();
    await finishPracticeSession({
      sessionAttempts: attempts,
      session,
      newlyEarnedRelics: Array.from(new Set(newlyRelicsRef.current)),
      newlyFluentKeys: Array.from(new Set(newlyFluentKeysRef.current)),
      upgradedFactKeys: Array.from(new Set(upgradedFactKeysRef.current)),
      coinsBreakdown: {
        ...coinsBreakdownRef.current,
        completionBonus,
      },
    });
  }, [coinsThisRun, config, finishPracticeSession, profile, state.activePresetId, state.activeQuestLabel]);

  // Reset question timer on new question
  useEffect(() => {
    if (!currentQuestion || !config) return;
    questionStartPerfRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    setQuestionRemaining(config.perQuestionSeconds);
    setWasInterrupted(false);
    const op = currentQuestion.operation ?? config.operation ?? 'multiplication';
    setAnnouncement(`${currentQuestion.factorA} ${getOperationSpoken(op)} ${currentQuestion.factorB}`);
  }, [currentIndex, currentQuestion, config]);

  // visibilitychange listener: pause countdowns and mark current attempt interrupted
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setWasInterrupted(true);
        setIsPaused(true);
      } else {
        setIsPaused(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const advanceToNext = useCallback(
    (updatedQueueLen: number) => {
      setFeedback(null);
      setInputValue('');
      setColumnDigits([]);
      setActivePlace(0);
      const nextIdx = currentIndex + 1;

      if (config?.sessionLimitType === 'questions' && nextIdx >= updatedQueueLen) {
        finishRun();
        return;
      }

      if (config?.sessionLimitType !== 'questions' && nextIdx >= updatedQueueLen) {
        // Refill batch for endless or duration mode
        const more = buildSessionQueue({
          config: config!,
          factStats: state.factStats,
          nowMs: systemClock.nowMs(),
        });
        setQueue((prev) => [...prev, ...more]);
      }

      setCurrentIndex(nextIdx);
    },
    [config, currentIndex, finishRun, state.factStats]
  );

  const handleAnswerEvaluation = useCallback(
    (rawGiven: number | null, isTimeout: boolean) => {
      if (!currentQuestion || !config || !profile || feedback) return;

      const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rawLatency = Math.max(0, Math.round(nowPerf - questionStartPerfRef.current));
      const clamped = clampLatency(rawLatency);
      const currentOp: MathOperation =
        currentQuestion.operation ?? config.operation ?? 'multiplication';
      const opSymbol = getOperationSymbol(currentOp);
      const opSpoken = getOperationSpoken(currentOp);
      const correctProduct = getCorrectAnswer(currentQuestion);
      const factResult = getFactResult(currentQuestion);
      const isCorrect = !isTimeout && rawGiven === correctProduct;

      const usedScaffolding = config.showVisualHintBeforeAnswer;
      const isSequential = config.questionOrder === 'sequential';
      const isTimed = isCountsTowardFluency(config);

      const factKey = currentQuestion.factKey;
      const everFluentBefore = Boolean(state.everFluentMap[factKey]);
      const statBefore = state.factStats[factKey]?.state ?? 'UNSEEN';

      const attempt: AttemptRecord = {
        id: `att-${systemClock.nowMs()}-${sessionAttemptsRef.current.length}`,
        sessionId: sessionIdRef.current,
        timestampMs: systemClock.nowMs(),
        operation: currentOp,
        factorA: currentQuestion.factorA,
        factorB: currentQuestion.factorB,
        givenAnswer: rawGiven,
        correctAnswer: correctProduct,
        isCorrect,
        latencyMs: rawLatency,
        clampedLatencyMs: clamped,
        isTimed,
        wasInterrupted,
        isTimeout,
        mode: 'custom_practice',
        errorPattern:
          isCorrect ||
          currentOp !== 'multiplication' ||
          (currentQuestion.missingSlot && currentQuestion.missingSlot !== 'result')
            ? null
            : classifyError(currentQuestion.factorA, currentQuestion.factorB, rawGiven),
        isBounty: currentQuestion.isBounty,
        usedScaffolding,
        isSequential,
        customPresetId: state.activePresetId,
      };

      sessionAttemptsRef.current.push(attempt);

      // Compute updated fact stats for this fact & relics
      const combinedAttempts = [...state.attempts, ...sessionAttemptsRef.current];
      const factAttempts = combinedAttempts.filter(
        (a) => getAttemptFactKey(a) === factKey
      );
      const statAfterSummary = classifyFactFromAttempts(factKey, factAttempts, {
        rollingWindowSize: profile.settings.rollingWindowSize,
        fluencyThresholdMs: profile.settings.fluencyThresholdMs,
        everFluentBefore,
      });

      let silverNewly = false;
      let goldNewly = false;

      if (isCorrect && !usedScaffolding && !isSequential) {
        const allStatsAfter = computeAllFactStats(combinedAttempts, {
          rollingWindowSize: profile.settings.rollingWindowSize,
          fluencyThresholdMs: profile.settings.fluencyThresholdMs,
          everFluentMap: state.everFluentMap,
        });
        const relicEval = evaluateRelics(allStatsAfter, [
          ...profile.earnedRelics,
          ...newlyRelicsRef.current,
        ]);
        if (relicEval.newlyEarnedSilverTables.length > 0) {
          silverNewly = true;
          relicEval.newlyEarnedSilverTables.forEach((t) =>
            newlyRelicsRef.current.push(`relic_table_${t}_silver`)
          );
        }
        if (relicEval.newlyEarnedGoldTables.length > 0) {
          goldNewly = true;
          relicEval.newlyEarnedGoldTables.forEach((t) =>
            newlyRelicsRef.current.push(`relic_table_${t}_gold`)
          );
        }
        if (relicEval.newlyEarnedCrown144) {
          newlyRelicsRef.current.push('relic_crown_144');
        }
      }

      const nextStreak = isCorrect ? streak + 1 : 0;
      setStreak(nextStreak);

      const coinRes = calculateCoinsEarned({
        isCorrect,
        factStateBefore: statBefore,
        factStateAfter: statAfterSummary.state,
        everFluentBefore,
        isBounty: currentQuestion.isBounty,
        newStreak: nextStreak,
        silverRelicNewlyEarned: silverNewly,
        goldRelicNewlyEarned: goldNewly,
        usedScaffolding,
        isSequential,
      });

      if (isCorrect) {
        soundEngine.playCorrect(nextStreak);
        setCoinsThisRun((c) => c + coinRes.earned);
        coinsBreakdownRef.current.modeCoins += coinRes.breakdown.modeCoins;
        coinsBreakdownRef.current.streakBonus += coinRes.breakdown.streakBonus;
        coinsBreakdownRef.current.firstFluentBonus += coinRes.breakdown.firstFluentBonus;
        coinsBreakdownRef.current.relicBonus +=
          coinRes.breakdown.silverRelicBonus + coinRes.breakdown.goldRelicBonus;

        if (statAfterSummary.state === 'FLUENT' && !everFluentBefore) {
          newlyFluentKeysRef.current.push(factKey);
        }
        if (statAfterSummary.state !== statBefore) {
          upgradedFactKeysRef.current.push(factKey);
        }

        setFeedback({
          type: 'correct',
          message:
            coinRes.breakdown.firstFluentBonus > 0
              ? 'Mastered! +15 First Fluency Bonus!'
              : currentQuestion.isBounty
              ? 'Bounty Star! 2× Coins!'
              : 'Great job!',
          correctProduct,
          coinsGained: coinRes.earned,
        });
        setAnnouncement(
          `Correct! ${currentQuestion.factorA} ${opSpoken} ${currentQuestion.factorB} is ${factResult}`
        );
      } else {
        soundEngine.playWrongGentle();
        setWobble(true);
        setTimeout(() => setWobble(false), 240);

        // Re-queue up to 1 retry 2-3 turns later
        if (
          config.allowRetryOnWrong &&
          !currentQuestion.isRetry &&
          !retriedKeysRef.current.has(factKey)
        ) {
          retriedKeysRef.current.add(factKey);
          const insertAt = Math.min(queue.length, currentIndex + 3);
          const retryCandidate: QuestionCandidate = {
            ...currentQuestion,
            isBounty: false,
            isRetry: true,
          };
          setQueue((prev) => {
            const copy = [...prev];
            copy.splice(insertAt, 0, retryCandidate);
            return copy;
          });
        }

        setFeedback({
          type: 'wrong',
          message: isTimeout
            ? `Time’s up! ${currentQuestion.factorA} ${opSymbol} ${currentQuestion.factorB} = ${factResult}`
            : `${currentQuestion.factorA} ${opSymbol} ${currentQuestion.factorB} = ${factResult}`,
          correctProduct,
        });
        setAnnouncement(`${currentQuestion.factorA} ${opSpoken} ${currentQuestion.factorB} equals ${factResult}`);
      }
    },
    [
      currentIndex,
      currentQuestion,
      config,
      feedback,
      profile,
      queue.length,
      state.activePresetId,
      state.attempts,
      state.everFluentMap,
      state.factStats,
      streak,
      wasInterrupted,
    ]
  );

  const currentOp = currentQuestion?.operation ?? config?.operation ?? 'multiplication';
  const isMissingNumber =
    currentQuestion?.missingSlot === 'first' || currentQuestion?.missingSlot === 'second';
  const useColumnHelpers =
    Boolean(currentQuestion) &&
    !isMissingNumber &&
    (currentOp === 'addition' || currentOp === 'subtraction') &&
    config?.showColumnHelpers !== false;
  const columnCount = useMemo(() => {
    if (!currentQuestion || !useColumnHelpers) return 0;
    return getColumnCount(
      currentQuestion.factorA,
      currentQuestion.factorB,
      getCorrectAnswer(currentQuestion)
    );
  }, [currentQuestion, useColumnHelpers]);

  const autoGuideOp: 'addition' | 'subtraction' | null =
    useColumnHelpers &&
    columnCount > 1 &&
    (currentOp === 'addition' || currentOp === 'subtraction') &&
    !profile?.settings.columnHelperGuideSeen?.[currentOp]
      ? currentOp
      : null;
  const activeGuideOp = manualGuideOp ?? autoGuideOp;
  const effectivePaused = isPaused || Boolean(activeGuideOp);

  const handleCloseGuide = useCallback(() => {
    const opToMark = activeGuideOp;
    setManualGuideOp(null);
    questionStartPerfRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (config) {
      setQuestionRemaining(config.perQuestionSeconds);
    }
    if (opToMark && profile && !profile.settings.columnHelperGuideSeen?.[opToMark]) {
      void updateSettings({
        columnHelperGuideSeen: {
          ...profile.settings.columnHelperGuideSeen,
          [opToMark]: true,
        },
      });
    }
  }, [activeGuideOp, config, profile, updateSettings]);

  // Countdown tick (100ms)
  useEffect(() => {
    if (!config || effectivePaused || feedback) return;
    if (config.timerMode === 'none') return;

    const interval = setInterval(() => {
      if (config.timerMode === 'global_countdown') {
        setGlobalRemaining((prev) => {
          const next = prev - 0.1;
          if (next <= 0) {
            clearInterval(interval);
            finishRun();
            return 0;
          }
          return next;
        });
      } else {
        setQuestionRemaining((prev) => {
          const next = prev - 0.1;
          if (next <= 0) {
            if (prev > 0 && config.timerMode === 'per_question_hard') {
              soundEngine.playTimeUpSoft();
              clearInterval(interval);
              handleAnswerEvaluation(null, true);
            }
            return 0;
          }
          return next;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [config, effectivePaused, feedback, finishRun, handleAnswerEvaluation]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (feedback || !currentQuestion) return;
      if (useColumnHelpers && columnCount > 0) {
        setColumnDigits((prev) => {
          const next = Array.from({ length: columnCount }, (_, i) => prev[i] ?? '');
          next[activePlace] = digit;
          const assembled = assembleColumnAnswer(next);
          setInputValue(assembled.value);
          if (autoSubmit && assembled.isContiguous) {
            const expected = String(getCorrectAnswer(currentQuestion));
            if (
              assembled.value.length === expected.length &&
              Number(assembled.value) === Number(expected)
            ) {
              setTimeout(() => handleAnswerEvaluation(Number(assembled.value), false), 40);
            }
          }
          return next;
        });
        setActivePlace((p) => Math.min(columnCount - 1, p + 1));
        return;
      }
      setInputValue((prev) => {
        if (prev.length >= 5) return prev;
        const next = prev + digit;
        if (autoSubmit) {
          const expected = String(getCorrectAnswer(currentQuestion));
          if (next.length === expected.length && Number(next) === Number(expected)) {
            setTimeout(() => handleAnswerEvaluation(Number(next), false), 40);
          }
        }
        return next;
      });
    },
    [activePlace, autoSubmit, columnCount, currentQuestion, feedback, handleAnswerEvaluation, useColumnHelpers]
  );

  const handleBackspace = useCallback(() => {
    if (feedback) return;
    if (useColumnHelpers && columnCount > 0) {
      setColumnDigits((prev) => {
        const next = Array.from({ length: columnCount }, (_, i) => prev[i] ?? '');
        if (next[activePlace] !== '') {
          next[activePlace] = '';
        } else if (activePlace > 0) {
          const prevPlace = activePlace - 1;
          next[prevPlace] = '';
          setActivePlace(prevPlace);
        }
        setInputValue(assembleColumnAnswer(next).value);
        return next;
      });
      return;
    }
    setInputValue((prev) => prev.slice(0, -1));
  }, [activePlace, columnCount, feedback, useColumnHelpers]);

  const handleSubmit = useCallback(() => {
    if (feedback || inputValue.length === 0) return;
    handleAnswerEvaluation(Number(inputValue), false);
  }, [feedback, handleAnswerEvaluation, inputValue]);

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeGuideOp) return;
      if (feedback) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundEngine.playTap();
          advanceToNext(queue.length);
        }
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        soundEngine.playTap();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        soundEngine.playTap();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGuideOp, advanceToNext, feedback, handleBackspace, handleDigit, handleSubmit, queue.length]);

  if (!config || !profile || !currentQuestion) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="font-bold text-slate-600">No active quest selected.</p>
        <Button onClick={() => navigate('practice')}>Back to Practice Hub</Button>
      </div>
    );
  }

  const totalForProgress =
    config.sessionLimitType === 'questions' ? queue.length : undefined;
  const isLastQuestion =
    config.sessionLimitType === 'questions' && currentIndex + 1 >= queue.length;

  return (
    <div className="min-h-[100dvh] bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col items-center justify-between gap-1.5 sm:gap-3 px-3 py-2.5 sm:p-6">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Top HUD */}
      <div className="w-full max-w-xl flex items-center justify-between gap-2">
        {config.sessionLimitType === 'endless' ? (
          <Button
            variant="danger"
            size="sm"
            onClick={() => finishRun()}
          >
            Finish &amp; Collect
          </Button>
        ) : (
          <button
            type="button"
            aria-label="Exit session"
            title="Exit"
            onClick={() => {
              if (sessionAttemptsRef.current.length > 0) {
                finishRun();
              } else {
                navigate('practice');
              }
            }}
            className="h-10 w-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-lg flex items-center justify-center shadow-sm transition-all"
          >
            ✕
          </button>
        )}

        <TimerPill
          timerMode={config.timerMode}
          remainingSeconds={
            config.timerMode === 'global_countdown' ? globalRemaining : questionRemaining
          }
          totalSeconds={
            config.timerMode === 'global_countdown'
              ? config.durationSeconds
              : config.perQuestionSeconds
          }
          paused={effectivePaused}
        />

        <div className="flex items-center gap-2">
          <span
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border-2 border-amber-200 dark:border-amber-500/40 px-3 text-sm font-black text-amber-900 dark:text-amber-200"
            aria-label={`${coinsThisRun} coins this session`}
          >
            <GameIcon name="coin" className="w-4 h-4" />
            <span>{coinsThisRun}</span>
          </span>
          {streak >= 2 && (
            <span className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 border-2 border-emerald-200 dark:border-emerald-500/40 px-3 text-xs font-black text-emerald-800 dark:text-emerald-200">
              <GameIcon name="streak" className="w-4 h-4" />
              <span>{streak}</span>
            </span>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {totalForProgress && (
        <div className="w-full max-w-xl my-0.5 sm:my-2">
          <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
            <span>{state.activeQuestLabel}</span>
            <span>
              Question {Math.min(currentIndex + 1, totalForProgress)} / {totalForProgress}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-amber-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${Math.min(100, ((currentIndex + 1) / totalForProgress) * 100)}%`,
                backgroundColor: 'var(--accent-500)',
              }}
            />
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <div className="w-full max-w-xl flex-1 flex flex-col items-center justify-center gap-2 sm:gap-4 my-0.5 sm:my-2">
        <div
          className={`relative w-full overflow-hidden rounded-3xl bg-white dark:bg-neutral-900 border-2 text-center shadow-lg transition-all ${
            wobble ? 'animate-wobble border-orange-300' : 'border-amber-200 dark:border-neutral-700'
          } ${feedback?.type === 'correct' ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/30' : ''}`}
        >
          {(() => {
            const hasPerQTimer =
              config.timerMode === 'per_question_soft' ||
              config.timerMode === 'per_question_hard';
            const showGuideBtn =
              useColumnHelpers &&
              columnCount > 1 &&
              (currentOp === 'addition' || currentOp === 'subtraction');
            const clampedRem = Math.max(0, questionRemaining);
            const pct =
              config.perQuestionSeconds > 0
                ? Math.max(0, Math.min(100, (clampedRem / config.perQuestionSeconds) * 100))
                : 0;

            return (
              <>
                {hasPerQTimer && (
                  <div
                    className="h-2.5 w-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden"
                    aria-label={`Time remaining: ${Math.ceil(clampedRem)} seconds`}
                  >
                    <div
                      key={`timer-bar-${currentIndex}`}
                      className="h-full bg-emerald-500 transition-[width] duration-100 ease-linear"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
                {(showGuideBtn || hasPerQTimer) && (
                  <div className="flex items-center justify-between px-4 pt-3">
                    {showGuideBtn ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setManualGuideOp(currentOp);
                        }}
                        aria-label="How column working helpers work"
                        title="How it works"
                        className="h-8 w-8 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-600 dark:text-neutral-300 hover:border-amber-400 flex items-center justify-center transition-colors"
                      >
                        ?
                      </button>
                    ) : (
                      <span />
                    )}
                    {hasPerQTimer ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                        {Math.ceil(clampedRem)}s
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>
                )}
              </>
            );
          })()}
          <div className="px-4 py-2.5 sm:p-6 sm:pt-2">
          <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-2 mb-1">
            <div className="h-[96px] sm:h-[148px] flex items-center justify-center pt-2">
              <div
                className={`transition-transform duration-300 ${
                  feedback?.type === 'correct' ? 'scale-110' : 'scale-100'
                }`}
              >
                <PetActorSvg
                  speciesId={profile.activePetId}
                  size={128}
                  isCelebrating={feedback?.type === 'correct'}
                  variant={profile.pets[profile.activePetId]?.activeVariant ?? 'base'}
                  eggStage={getPetEggStage(profile.pets[profile.activePetId])}
                  eggShakeLevel={getPetEggShakeLevel(profile.pets[profile.activePetId])}
                  className="!h-20 !w-20 sm:!h-32 sm:!w-32"
                />
              </div>
            </div>
            <div className="h-7 flex flex-wrap items-center justify-center gap-2">
              {currentQuestion.isBounty && (
                <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-neutral-900 shadow-xs">
                  2× Bounty Fact
                </span>
              )}
              {currentQuestion.isRetry && (
                <span className="rounded-full bg-sky-100 dark:bg-sky-900/50 px-3 py-1 text-xs font-bold text-sky-800 dark:text-sky-200">
                  Second Look
                </span>
              )}
            </div>
          </div>

          <div className="min-h-[96px] sm:min-h-[112px] flex items-center justify-center">
          {(() => {
            const opSym = getOperationSymbol(currentOp);
            if (isMissingNumber) {
              const resultVal = getFactResult(currentQuestion);
              const inputBox = (
                <span className="inline-block min-w-[76px] rounded-2xl bg-amber-50 dark:bg-neutral-800 border-2 border-amber-300 dark:border-amber-500 px-3 py-1 text-amber-900 dark:text-amber-200">
                  {inputValue || '?'}
                </span>
              );
              return (
                <div className="text-4xl sm:text-5xl font-black tracking-tight text-neutral-900 dark:text-neutral-100 py-3">
                  {currentQuestion.missingSlot === 'first' ? inputBox : currentQuestion.factorA}{' '}
                  {opSym}{' '}
                  {currentQuestion.missingSlot === 'second' ? inputBox : currentQuestion.factorB}{' '}
                  = {resultVal}
                </div>
              );
            }
            if (useColumnHelpers && (currentOp === 'addition' || currentOp === 'subtraction')) {
              return (
                <ColumnArithmeticView
                  key={`${currentIndex}-${currentQuestion.factorA}-${currentQuestion.factorB}`}
                  operation={currentOp}
                  factorA={currentQuestion.factorA}
                  factorB={currentQuestion.factorB}
                  numCols={columnCount}
                  columnDigits={columnDigits}
                  activePlace={activePlace}
                  onSelectPlace={setActivePlace}
                  disabled={Boolean(feedback)}
                />
              );
            }
            return (
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-neutral-900 dark:text-neutral-100 py-3">
                {currentQuestion.factorA} {opSym} {currentQuestion.factorB} ={' '}
                <span className="inline-block min-w-[76px] rounded-2xl bg-amber-50 dark:bg-neutral-800 border-2 border-amber-300 dark:border-amber-500 px-3 py-1 text-amber-900 dark:text-amber-200">
                  {inputValue || '?'}
                </span>
              </div>
            );
          })()}
          </div>

          {/* Pre-answer Helper Dots / Ten-Frame / Part-Whole Bar */}
          {config.showVisualHintBeforeAnswer && (
            <div className={`mt-3 ${feedback ? 'invisible pointer-events-none' : ''}`}>
              <VisualArrayHint
                factorA={currentQuestion.factorA}
                factorB={currentQuestion.factorB}
                operation={currentQuestion.operation ?? config.operation ?? 'multiplication'}
                missingSlot={currentQuestion.missingSlot}
              />
            </div>
          )}
          </div>
        </div>

        {/* Numpad / Post-Answer Feedback Slot (exact keypad height so card stays stationary) */}
        <div className="w-full min-h-[320px] sm:min-h-[360px] flex items-center justify-center">
          {feedback ? (
            <div
              className={`w-full rounded-3xl p-4 sm:p-5 text-center font-extrabold space-y-3 shadow-md border-2 ${
                feedback.type === 'correct'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-100 border-emerald-300 dark:border-emerald-700'
                  : 'bg-orange-100 dark:bg-orange-900/40 text-orange-900 dark:text-orange-100 border-orange-300 dark:border-orange-700'
              }`}
            >
              <div className="text-lg font-black">{feedback.message}</div>
              {feedback.coinsGained !== undefined && feedback.coinsGained > 0 && (
                <div className="text-xs font-black">+{feedback.coinsGained} coins earned!</div>
              )}
              {feedback.type === 'wrong' && config.showVisualHintOnWrong && (
                <div>
                  <VisualArrayHint
                    factorA={currentQuestion.factorA}
                    factorB={currentQuestion.factorB}
                    operation={currentQuestion.operation ?? config.operation ?? 'multiplication'}
                    showAnswer
                  />
                </div>
              )}
              <div className="pt-1">
                <Button
                  size="lg"
                  variant={feedback.type === 'correct' ? 'primary' : 'amber'}
                  onClick={() => {
                    soundEngine.playTap();
                    advanceToNext(queue.length);
                  }}
                  className="w-full sm:w-auto min-w-[220px]"
                  autoFocus
                >
                  {isLastQuestion ? 'See Results' : 'Next Question'}
                </Button>
              </div>
            </div>
          ) : (
            <KeypadNumpad
              onDigit={handleDigit}
              onBackspace={handleBackspace}
              onSubmit={handleSubmit}
              disabled={false}
              canSubmit={inputValue.length > 0}
            />
          )}
        </div>
      </div>

      <div className="hidden sm:block text-xs text-slate-400 font-semibold">
        Fact key: {currentQuestion.factKey} • Type or tap numbers
      </div>

      {activeGuideOp && (
        <ColumnHelperTutorial
          key={activeGuideOp}
          operation={activeGuideOp}
          onComplete={handleCloseGuide}
        />
      )}
    </div>
  );
};
