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

export const DAILY_STREAK_REWARDS = [15, 20, 25, 30, 40, 50, 60] as const;

export function isConsecutiveCalendarDay(prevDate: string, nextDate: string): boolean {
  const prevMs = Date.parse(`${prevDate}T00:00:00Z`);
  const nextMs = Date.parse(`${nextDate}T00:00:00Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(nextMs)) return false;
  return nextMs - prevMs === 24 * 60 * 60 * 1000;
}

/**
 * Calculates daily return bonus coins and updated streak (Day 1 = 15 up to Day 7+ = 60).
 * Awarded at most once per local calendar day when returning after >= 12h.
 */
export function calculateDailyStreakBonus(params: {
  lastLoginDate: string;
  todayDate: string;
  lastActiveTimestamp?: number;
  nowMs?: number;
  currentStreak?: number;
}): { coins: number; nextStreak: number } {
  const { lastLoginDate, todayDate, lastActiveTimestamp, nowMs, currentStreak = 0 } = params;
  if (!lastLoginDate || lastLoginDate === todayDate) {
    return { coins: 0, nextStreak: currentStreak };
  }
  if (lastActiveTimestamp !== undefined && nowMs !== undefined) {
    const hoursAway = (nowMs - lastActiveTimestamp) / (1000 * 60 * 60);
    if (hoursAway < 12) {
      return { coins: 0, nextStreak: currentStreak };
    }
  }
  const nextStreak =
    currentStreak > 0 && isConsecutiveCalendarDay(lastLoginDate, todayDate)
      ? Math.min(DAILY_STREAK_REWARDS.length, currentStreak + 1)
      : 1;
  const coins = DAILY_STREAK_REWARDS[nextStreak - 1];
  return { coins, nextStreak };
}

/**
 * Daily return bonus awarded at most once per local calendar day when returning after >= 12h.
 */
export function calculateDailyReturnBonus(
  lastLoginDate: string,
  todayDate: string,
  lastActiveTimestamp?: number,
  nowMs?: number,
  currentStreak = 0
): number {
  return calculateDailyStreakBonus({
    lastLoginDate,
    todayDate,
    lastActiveTimestamp,
    nowMs,
    currentStreak,
  }).coins;
}
