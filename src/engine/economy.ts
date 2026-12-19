import { CustomPracticeConfig, FactState } from './types';

export interface CalculateCoinsParams {
  isCorrect: boolean;
  factStateBefore: FactState;
  factStateAfter: FactState;
  everFluentBefore: boolean;
  isBounty: boolean;
  newStreak: number;
  silverRelicNewlyEarned?: boolean;
  goldRelicNewlyEarned?: boolean;
  usedScaffolding?: boolean;
  isSequential?: boolean;
}

export interface CoinBreakdown {
  modeCoins: number;
  streakBonus: number;
  firstFluentBonus: number;
  silverRelicBonus: number;
  goldRelicBonus: number;
}

/**
 * Calculates coins earned for a single question attempt.
 */
export function calculateCoinsEarned(params: CalculateCoinsParams): {
  earned: number;
  breakdown: CoinBreakdown;
} {
  if (!params.isCorrect) {
    return {
      earned: 0,
      breakdown: {
        modeCoins: 0,
        streakBonus: 0,
        firstFluentBonus: 0,
        silverRelicBonus: 0,
        goldRelicBonus: 0,
      },
    };
  }

  // Guided/scaffolded runs grant flat 3 coins for encouragement without skewing economy
  if (params.usedScaffolding || params.isSequential) {
    let streakBonus = 0;
    if (params.newStreak === 5) streakBonus = 1;
    else if (params.newStreak === 10) streakBonus = 2;
    else if (params.newStreak >= 15 && params.newStreak % 5 === 0) streakBonus = 3;
    return {
      earned: 3 + streakBonus,
      breakdown: {
        modeCoins: 3,
        streakBonus,
        firstFluentBonus: 0,
        silverRelicBonus: 0,
        goldRelicBonus: 0,
      },
    };
  }

  const baseCoins = params.factStateBefore === 'FLUENT' ? 3 : 5;
  const bountyMultiplier = params.isBounty ? 2.0 : 1.0;
  const modeCoins = Math.round(baseCoins * bountyMultiplier);

  let streakBonus = 0;
  if (params.newStreak === 5) streakBonus = 2;
  else if (params.newStreak === 10) streakBonus = 5;
  else if (params.newStreak >= 15 && params.newStreak % 5 === 0) streakBonus = 10;

  const firstFluentBonus =
    params.factStateBefore !== 'FLUENT' &&
    params.factStateAfter === 'FLUENT' &&
    !params.everFluentBefore
      ? 15
      : 0;

  const silverRelicBonus = params.silverRelicNewlyEarned ? 50 : 0;
  const goldRelicBonus = params.goldRelicNewlyEarned ? 50 : 0;
  const earned = modeCoins + streakBonus + firstFluentBonus + silverRelicBonus + goldRelicBonus;

  return {
    earned,
    breakdown: {
      modeCoins,
      streakBonus,
      firstFluentBonus,
      silverRelicBonus,
      goldRelicBonus,
    },
  };
}

/**
 * +20 flat completion bonus for bounded quests (>= 8 questions or >= 60s duration) with >= 1 correct answer.
 */
export function calculateSessionCompletionBonus(
  config: CustomPracticeConfig,
  totalAnswered: number,
  correctCount: number,
  elapsedSeconds: number
): number {
  if (correctCount < 1) return 0;
  if (config.sessionLimitType === 'questions' && totalAnswered >= 8) return 20;
  if (
    config.sessionLimitType === 'duration_seconds' &&
    config.durationSeconds >= 60 &&
    elapsedSeconds >= config.durationSeconds
  ) {
    return 20;
  }
  return 0;
}

/**
 * +15 daily return bonus awarded at most once per local calendar day when returning after >= 12h.
 */
export function calculateDailyReturnBonus(
  lastLoginDate: string,
  todayDate: string,
  lastActiveTimestamp?: number,
  nowMs?: number
): number {
  if (!lastLoginDate || lastLoginDate === todayDate) return 0;
  if (lastActiveTimestamp !== undefined && nowMs !== undefined) {
    const hoursAway = (nowMs - lastActiveTimestamp) / (1000 * 60 * 60);
    if (hoursAway < 12) return 0;
  }
  return 15;
}
