import { describe, expect, it } from 'vitest';
import {
  buildEligiblePool,
  buildSessionQueue,
  isCountsTowardFluency,
  normalizeCustomConfig,
} from '../../engine/customPicker';
import { CustomPracticeConfig, FactStatsSummary } from '../../engine/types';

const baseConfig: CustomPracticeConfig = {
  selectedTables: [2, 5, 10],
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

describe('customPicker', () => {
  it('normalizeCustomConfig fixes invalid combinations and bounds', () => {
    const timedDuration = normalizeCustomConfig({
      ...baseConfig,
      selectedTables: [],
      maxSecondFactor: 99,
      sessionLimitType: 'duration_seconds',
      timerMode: 'none',
    });
    expect(timedDuration.selectedTables).toEqual([2, 5, 10]);
    expect(timedDuration.maxSecondFactor).toBe(12);
    expect(timedDuration.timerMode).toBe('global_countdown');

    const nonDurationGlobal = normalizeCustomConfig({
      ...baseConfig,
      sessionLimitType: 'questions',
      timerMode: 'global_countdown',
    });
    expect(nonDurationGlobal.timerMode).toBe('none');

    const sequentialBounty = normalizeCustomConfig({
      ...baseConfig,
      questionOrder: 'sequential',
      bountiesEnabled: true,
    });
    expect(sequentialBounty.bountiesEnabled).toBe(false);

    const hintBounty = normalizeCustomConfig({
      ...baseConfig,
      showVisualHintBeforeAnswer: true,
      bountiesEnabled: true,
    });
    expect(hintBounty.bountiesEnabled).toBe(false);
  });

  it('builds pool respecting selected_as_first vs both_directions and maxSecondFactor', () => {
    const singleDir = buildEligiblePool({
      ...baseConfig,
      selectedTables: [2],
      maxSecondFactor: 5,
      multiplierScope: 'selected_as_first',
    });
    expect(singleDir).toHaveLength(5);
    expect(singleDir.map((p) => p.factKey)).toEqual(['2x1', '2x2', '2x3', '2x4', '2x5']);

    const bothDir = buildEligiblePool({
      ...baseConfig,
      selectedTables: [2],
      maxSecondFactor: 5,
      multiplierScope: 'both_directions',
    });
    // 2x1..2x5 (5) + 1x2, 3x2, 4x2, 5x2 (4) = 9
    expect(bothDir).toHaveLength(9);
  });

  it('handles sequential order and clean wrapping when questionCount > poolSize', () => {
    const queue = buildSessionQueue({
      config: {
        ...baseConfig,
        selectedTables: [3],
        maxSecondFactor: 4,
        questionOrder: 'sequential',
        questionCount: 10,
      },
      factStats: {},
      nowMs: 1000,
    });
    expect(queue).toHaveLength(10);
    expect(queue.map((q) => q.factKey)).toEqual([
      '3x1',
      '3x2',
      '3x3',
      '3x4',
      '3x1',
      '3x2',
      '3x3',
      '3x4',
      '3x1',
      '3x2',
    ]);
    expect(queue.every((q) => !q.isBounty)).toBe(true);
  });

  it('handles small pools (poolSize = 1..5) without deadlocking', () => {
    for (let maxB = 1; maxB <= 5; maxB++) {
      const queue = buildSessionQueue({
        config: {
          ...baseConfig,
          selectedTables: [7],
          maxSecondFactor: maxB,
          questionOrder: 'random',
          questionCount: 12,
        },
        factStats: {},
        nowMs: 1000,
        rng: () => 0.42,
      });
      expect(queue).toHaveLength(12);
    }
  });

  it('caps bounties at min(3, floor(poolSize/3)) and 0 when sequential/scaffolded', () => {
    const qSmall = buildSessionQueue({
      config: { ...baseConfig, selectedTables: [2], maxSecondFactor: 5, questionCount: 5 },
      factStats: {},
      nowMs: 1000,
    });
    expect(qSmall.filter((q) => q.isBounty)).toHaveLength(1); // floor(5/3) = 1

    const qLarge = buildSessionQueue({
      config: { ...baseConfig, selectedTables: [2, 3], maxSecondFactor: 10, questionCount: 15 },
      factStats: {},
      nowMs: 1000,
    });
    expect(qLarge.filter((q) => q.isBounty).length).toBeLessThanOrEqual(3);

    const qHint = buildSessionQueue({
      config: { ...baseConfig, showVisualHintBeforeAnswer: true, questionCount: 10 },
      factStats: {},
      nowMs: 1000,
    });
    expect(qHint.filter((q) => q.isBounty)).toHaveLength(0);
  });

  it('evaluates isCountsTowardFluency truth table', () => {
    expect(
      isCountsTowardFluency({
        ...baseConfig,
        timerMode: 'per_question_soft',
        questionOrder: 'smart_mix',
        showVisualHintBeforeAnswer: false,
      })
    ).toBe(true);

    expect(isCountsTowardFluency({ ...baseConfig, timerMode: 'none' })).toBe(false);
    expect(
      isCountsTowardFluency({
        ...baseConfig,
        timerMode: 'per_question_hard',
        questionOrder: 'sequential',
      })
    ).toBe(false);
    expect(
      isCountsTowardFluency({
        ...baseConfig,
        timerMode: 'per_question_hard',
        showVisualHintBeforeAnswer: true,
      })
    ).toBe(false);
  });

  it('smart_mix prioritizes NEEDS_PRACTICE over FLUENT facts', () => {
    const stats: Record<string, FactStatsSummary> = {
      '2x1': {
        factKey: '2x1',
        state: 'FLUENT',
        rollingAccuracy: 1,
        rollingMedianLatencyMs: 2000,
        totalAttemptsCount: 5,
        lastPracticedTimestamp: 900,
        everFluent: true,
      },
      '2x2': {
        factKey: '2x2',
        state: 'NEEDS_PRACTICE',
        rollingAccuracy: 0.4,
        rollingMedianLatencyMs: 6000,
        totalAttemptsCount: 5,
        lastPracticedTimestamp: 900,
        everFluent: false,
      },
    };
    let seed = 0.1;
    const rng = () => {
      seed = (seed + 0.27) % 1;
      return seed;
    };
    const queue = buildSessionQueue({
      config: { ...baseConfig, selectedTables: [2], maxSecondFactor: 2, questionCount: 20 },
      factStats: stats,
      nowMs: 1000,
      rng,
    });
    const needsCount = queue.filter((q) => q.factKey === '2x2').length;
    expect(needsCount).toBeGreaterThan(10);
  });
});
