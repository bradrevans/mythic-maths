import { describe, expect, it } from 'vitest';
import {
  aggregateErrorPatterns,
  computeCoverageSummary,
  computeFatigueCurve,
  computeSpeedTrends,
  computeSymmetryGaps,
} from '../../engine/analytics';
import { clampLatency, computeAllFactStats, silverRelicId } from '../../engine/mastery';
import { AttemptRecord, FactStatsSummary, PracticeSession } from '../../engine/types';

function makeAttempt(overrides: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    id: 'a-1',
    sessionId: 's-1',
    timestampMs: 10_000,
    factorA: 4,
    factorB: 9,
    givenAnswer: 36,
    correctAnswer: 36,
    isCorrect: true,
    latencyMs: 2500,
    clampedLatencyMs: 2500,
    isTimed: true,
    wasInterrupted: false,
    isTimeout: false,
    mode: 'custom_practice',
    errorPattern: null,
    isBounty: false,
    ...overrides,
  };
}

describe('analytics', () => {
  it('clamps latency spikes (45000ms -> 12000ms)', () => {
    expect(clampLatency(45000)).toBe(12000);
    expect(clampLatency(-50)).toBe(0);
  });

  it('detects symmetry gaps >= 1500ms', () => {
    const stats: Record<string, FactStatsSummary> = {
      '4x9': {
        factKey: '4x9',
        state: 'FLUENT',
        rollingAccuracy: 1,
        rollingMedianLatencyMs: 2000,
        totalAttemptsCount: 5,
        lastPracticedTimestamp: 1000,
        everFluent: true,
      },
      '9x4': {
        factKey: '9x4',
        state: 'HESITANT',
        rollingAccuracy: 1,
        rollingMedianLatencyMs: 4100,
        totalAttemptsCount: 5,
        lastPracticedTimestamp: 1000,
        everFluent: false,
      },
    };
    const gaps = computeSymmetryGaps(stats, 1500);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].gapMs).toBe(2100);
  });

  it('toggles Guided/Helper filter in computeAllFactStats', () => {
    const attempts = [
      makeAttempt({ timestampMs: 100, usedScaffolding: true }),
      makeAttempt({ timestampMs: 200, usedScaffolding: true }),
      makeAttempt({ timestampMs: 300, usedScaffolding: true }),
      makeAttempt({ timestampMs: 400, usedScaffolding: true }),
    ];
    const coldOnly = computeAllFactStats(attempts, { includeGuided: false });
    expect(coldOnly['4x9'].state).toBe('UNSEEN');

    const withGuided = computeAllFactStats(attempts, { includeGuided: true });
    expect(withGuided['4x9'].state).toBe('FLUENT');
  });

  it('enforces >= 5 error aggregation threshold over 30 days', () => {
    const now = 100 * 24 * 3600 * 1000;
    const fourErrors = Array.from({ length: 4 }, (_, i) =>
      makeAttempt({
        id: `e-${i}`,
        timestampMs: now - 1000,
        isCorrect: false,
        givenAnswer: 13,
        errorPattern: 'ADDITION_CONFUSION',
      })
    );
    expect(aggregateErrorPatterns(fourErrors, now).meetsThreshold).toBe(false);

    const fiveErrors = [
      ...fourErrors,
      makeAttempt({
        id: 'e-5',
        timestampMs: now - 1000,
        isCorrect: false,
        givenAnswer: 32,
        errorPattern: 'OFF_BY_ONE_FACTOR',
      }),
    ];
    const res = aggregateErrorPatterns(fiveErrors, now);
    expect(res.meetsThreshold).toBe(true);
    expect(res.totalErrors).toBe(5);
    expect(res.patterns[0].pattern).toBe('ADDITION_CONFUSION');
  });

  it('flags fatigue curve drop >= 15 percentage points', () => {
    const session: PracticeSession = {
      id: 'sess-15',
      startedAt: 1000,
      endedAt: 50000,
      mode: 'custom_practice',
      petId: 'dragon',
      totalQuestions: 16,
      correctCount: 12,
      coinsEarned: 50,
      completionBonus: 20,
    };
    const attempts: AttemptRecord[] = Array.from({ length: 16 }, (_, idx) =>
      makeAttempt({
        id: `q-${idx}`,
        sessionId: 'sess-15',
        timestampMs: 1000 + idx * 100,
        isCorrect: idx < 10 ? true : false, // 100% early -> 0% late
      })
    );
    const curve = computeFatigueCurve([session], attempts);
    expect(curve.eligibleSessionCount).toBe(1);
    expect(curve.hasFatigueDrop).toBe(true);
    expect(curve.dropPercentagePoints).toBe(100);
  });

  it('computes Coverage Summary counts and 8-week speed trends', () => {
    const attempts = [
      makeAttempt({ factorA: 2, factorB: 3, timestampMs: 1000, latencyMs: 45000 }),
      makeAttempt({ factorA: 2, factorB: 3, timestampMs: 2000, latencyMs: 3000 }),
      makeAttempt({ factorA: 2, factorB: 3, timestampMs: 3000, latencyMs: 3000 }),
    ];
    const stats = computeAllFactStats(attempts);
    const summary = computeCoverageSummary(stats, [silverRelicId(2)]);
    expect(summary.totalCoreFacts).toBe(121);
    expect(summary.totalPracticedCoreFacts).toBe(1);
    expect(summary.tables[0].table).toBe(2);
    expect(summary.tables[0].hasSilverRelic).toBe(true);

    const trends = computeSpeedTrends(attempts, 5000, 8);
    expect(trends).toHaveLength(11);
    const table2 = trends.find((t) => t.table === 2)!;
    // 45000 clamped to 12000; median of [3000, 3000, 12000] = 3000
    expect(table2.points[7].medianLatencyMs).toBe(3000);
  });
});
