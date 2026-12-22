import { describe, expect, it } from 'vitest';
import {
  calculateCoinsEarned,
  calculateDailyReturnBonus,
  calculateDailyStreakBonus,
  calculateSessionCompletionBonus,
} from '../../engine/economy';
import { CustomPracticeConfig } from '../../engine/types';

const baseConfig: CustomPracticeConfig = {
  selectedTables: [2, 5],
  maxSecondFactor: 10,
  multiplierScope: 'selected_as_first',
  sessionLimitType: 'questions',
  questionCount: 8,
  durationSeconds: 60,
  timerMode: 'none',
  perQuestionSeconds: 10,
  questionOrder: 'smart_mix',
  showVisualHintBeforeAnswer: false,
  showVisualHintOnWrong: true,
  allowRetryOnWrong: true,
  bountiesEnabled: true,
  autoSubmitOverride: null,
};

describe('economy', () => {
  it('awards 5 coins for non-fluent and tapers to 3 coins for FLUENT', () => {
    const nonFluent = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'UNSEEN',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 1,
    });
    expect(nonFluent.earned).toBe(5);

    const fluent = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'FLUENT',
      factStateAfter: 'FLUENT',
      everFluentBefore: true,
      isBounty: false,
      newStreak: 1,
    });
    expect(fluent.earned).toBe(3);
  });

  it('applies 2x bounty multiplier and streak milestones (5, 10, 15, 20)', () => {
    const bounty5 = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'HESITANT',
      factStateAfter: 'HESITANT',
      everFluentBefore: false,
      isBounty: true,
      newStreak: 5,
    });
    expect(bounty5.earned).toBe(10 + 2);

    const s10 = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'UNSEEN',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 10,
    });
    expect(s10.breakdown.streakBonus).toBe(5);

    const s15 = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'UNSEEN',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 15,
    });
    expect(s15.breakdown.streakBonus).toBe(10);

    const s20 = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'UNSEEN',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 20,
    });
    expect(s20.breakdown.streakBonus).toBe(10);
  });

  it('awards flat 3 coins + light streak on scaffolded or sequential runs', () => {
    const scaffolded = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'FLUENT',
      everFluentBefore: false,
      isBounty: true,
      newStreak: 5,
      usedScaffolding: true,
    });
    expect(scaffolded.earned).toBe(4);
    expect(scaffolded.breakdown.firstFluentBonus).toBe(0);

    const seq10 = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'UNSEEN',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 10,
      isSequential: true,
    });
    expect(seq10.earned).toBe(5); // 3 + 2
  });

  it('fires firstFluentBonus (+15) strictly once', () => {
    const first = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'HESITANT',
      factStateAfter: 'FLUENT',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 1,
    });
    expect(first.breakdown.firstFluentBonus).toBe(15);
    expect(first.earned).toBe(20);

    const repeat = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'HESITANT',
      factStateAfter: 'FLUENT',
      everFluentBefore: true,
      isBounty: false,
      newStreak: 1,
    });
    expect(repeat.breakdown.firstFluentBonus).toBe(0);
    expect(repeat.earned).toBe(5);
  });

  it('awards Silver +50, Gold +50, and +100 on direct jump', () => {
    const both = calculateCoinsEarned({
      isCorrect: true,
      factStateBefore: 'STEADY_UNTIMED',
      factStateAfter: 'FLUENT',
      everFluentBefore: false,
      isBounty: false,
      newStreak: 1,
      silverRelicNewlyEarned: true,
      goldRelicNewlyEarned: true,
    });
    expect(both.breakdown.silverRelicBonus).toBe(50);
    expect(both.breakdown.goldRelicBonus).toBe(50);
    expect(both.earned).toBe(5 + 15 + 100);
  });

  it('returns 0 coins on wrong answer or timeout', () => {
    const wrong = calculateCoinsEarned({
      isCorrect: false,
      factStateBefore: 'UNSEEN',
      factStateAfter: 'NEEDS_PRACTICE',
      everFluentBefore: false,
      isBounty: true,
      newStreak: 0,
      silverRelicNewlyEarned: true,
    });
    expect(wrong.earned).toBe(0);
  });

  it('calculates +20 completion bonus threshold and daily return bonus', () => {
    expect(calculateSessionCompletionBonus(baseConfig, 8, 1, 45)).toBe(20);
    expect(calculateSessionCompletionBonus(baseConfig, 7, 7, 45)).toBe(0);
    expect(calculateSessionCompletionBonus(baseConfig, 8, 0, 45)).toBe(0);
    expect(
      calculateSessionCompletionBonus(
        { ...baseConfig, sessionLimitType: 'duration_seconds', durationSeconds: 60 },
        5,
        3,
        60
      )
    ).toBe(20);

    expect(calculateDailyReturnBonus('2026-12-18', '2026-12-19', 0, 13 * 3600 * 1000)).toBe(15);
    expect(calculateDailyReturnBonus('2026-12-19', '2026-12-19')).toBe(0);

    expect(
      calculateDailyStreakBonus({
        lastLoginDate: '2026-12-18',
        todayDate: '2026-12-19',
        currentStreak: 1,
      })
    ).toEqual({ coins: 20, nextStreak: 2 });

    expect(
      calculateDailyStreakBonus({
        lastLoginDate: '2026-12-18',
        todayDate: '2026-12-19',
        currentStreak: 7,
      })
    ).toEqual({ coins: 60, nextStreak: 7 });

    expect(
      calculateDailyStreakBonus({
        lastLoginDate: '2026-12-16',
        todayDate: '2026-12-19',
        currentStreak: 5,
      })
    ).toEqual({ coins: 15, nextStreak: 1 });
  });
});
