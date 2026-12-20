import { describe, expect, it } from 'vitest';
import {
  classifyFactFromAttempts,
  computeAllDivisionStats,
  computeAllFactStats,
  computeOperationBandStats,
  evaluateRelics,
  getRangeBandForValue,
  goldRelicId,
  makeFactKey,
  makeOperationFactKey,
  silverRelicId,
} from '../../engine/mastery';
import { AttemptRecord, CORE_TABLES } from '../../engine/types';

function makeAttempt(overrides: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    id: 'att-1',
    sessionId: 'sess-1',
    timestampMs: 1000,
    factorA: 3,
    factorB: 4,
    givenAnswer: 12,
    correctAnswer: 12,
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

describe('mastery state machine', () => {
  it('returns UNSEEN when fewer than 3 eligible attempts exist and at least one is correct', () => {
    const res = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100 }),
      makeAttempt({ timestampMs: 200 }),
    ]);
    expect(res.state).toBe('UNSEEN');
    expect(res.totalAttemptsCount).toBe(2);
  });

  it('returns NEEDS_PRACTICE immediately if all eligible attempts so far are wrong', () => {
    const res = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, isCorrect: false, givenAnswer: 10 }),
    ]);
    expect(res.state).toBe('NEEDS_PRACTICE');
    expect(res.totalAttemptsCount).toBe(1);
  });

  it('returns NEEDS_PRACTICE when accuracy < 0.75 or timeoutRate > 0.34', () => {
    const lowAcc = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, isCorrect: true }),
      makeAttempt({ timestampMs: 200, isCorrect: false, givenAnswer: 10 }),
      makeAttempt({ timestampMs: 300, isCorrect: false, givenAnswer: 10 }),
    ]);
    expect(lowAcc.state).toBe('NEEDS_PRACTICE');

    const highTimeout = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, isCorrect: true }),
      makeAttempt({ timestampMs: 200, isCorrect: true }),
      makeAttempt({ timestampMs: 300, isCorrect: false, isTimeout: true, givenAnswer: null }),
      makeAttempt({ timestampMs: 400, isCorrect: false, isTimeout: true, givenAnswer: null }),
    ]);
    expect(highTimeout.state).toBe('NEEDS_PRACTICE');
  });

  it('advances non-scaffolded untimed attempts to STEADY_UNTIMED', () => {
    const res = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, isTimed: false }),
      makeAttempt({ timestampMs: 200, isTimed: false }),
      makeAttempt({ timestampMs: 300, isTimed: false }),
      makeAttempt({ timestampMs: 400, isTimed: true }), // only 1 timed
    ]);
    expect(res.state).toBe('STEADY_UNTIMED');
    expect(res.rollingAccuracy).toBe(1);
    expect(res.rollingMedianLatencyMs).toBeNull();
  });

  it('classifies FLUENT when >= 4 attempts, >= 85% accuracy, and median <= threshold', () => {
    const res = classifyFactFromAttempts(
      '3x4',
      [
        makeAttempt({ timestampMs: 100, latencyMs: 2200 }),
        makeAttempt({ timestampMs: 200, latencyMs: 2800 }),
        makeAttempt({ timestampMs: 300, latencyMs: 3100 }),
        makeAttempt({ timestampMs: 400, latencyMs: 2500 }),
      ],
      { fluencyThresholdMs: 4000 }
    );
    expect(res.state).toBe('FLUENT');
    expect(res.everFluent).toBe(true);
    expect(res.rollingMedianLatencyMs).toBe(2650);
  });

  it('falls back to HESITANT when accurate with >= 2 timed latencies but slow or < 4 attempts', () => {
    const slowRes = classifyFactFromAttempts(
      '3x4',
      [
        makeAttempt({ timestampMs: 100, latencyMs: 5200 }),
        makeAttempt({ timestampMs: 200, latencyMs: 5400 }),
        makeAttempt({ timestampMs: 300, latencyMs: 4900 }),
        makeAttempt({ timestampMs: 400, latencyMs: 5100 }),
      ],
      { fluencyThresholdMs: 4000 }
    );
    expect(slowRes.state).toBe('HESITANT');

    const threeAttemptsFast = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, latencyMs: 1800 }),
      makeAttempt({ timestampMs: 200, latencyMs: 1900 }),
      makeAttempt({ timestampMs: 300, latencyMs: 2000 }),
    ]);
    expect(threeAttemptsFast.state).toBe('HESITANT');
  });

  it('drops oldest attempts outside rolling window N=8', () => {
    const attempts: AttemptRecord[] = [
      // 2 old wrong attempts
      makeAttempt({ id: 'old1', timestampMs: 10, isCorrect: false }),
      makeAttempt({ id: 'old2', timestampMs: 20, isCorrect: false }),
      // 8 newer fast correct attempts
      ...Array.from({ length: 8 }, (_, idx) =>
        makeAttempt({
          id: `new-${idx}`,
          timestampMs: 100 + idx * 10,
          isCorrect: true,
          latencyMs: 2000,
        })
      ),
    ];
    const res = classifyFactFromAttempts('3x4', attempts, { rollingWindowSize: 8 });
    expect(res.totalAttemptsCount).toBe(8);
    expect(res.rollingAccuracy).toBe(1);
    expect(res.state).toBe('FLUENT');
  });

  it('ignores single 11s outlier spike via median latency', () => {
    const res = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, latencyMs: 2000 }),
      makeAttempt({ timestampMs: 200, latencyMs: 2100 }),
      makeAttempt({ timestampMs: 300, latencyMs: 2200 }),
      makeAttempt({ timestampMs: 400, latencyMs: 11000 }),
    ]);
    expect(res.rollingMedianLatencyMs).toBe(2150);
    expect(res.state).toBe('FLUENT');
  });

  it('excludes usedScaffolding, isSequential, and wasInterrupted attempts by default', () => {
    const res = classifyFactFromAttempts('3x4', [
      makeAttempt({ timestampMs: 100, usedScaffolding: true }),
      makeAttempt({ timestampMs: 200, isSequential: true }),
      makeAttempt({ timestampMs: 300, wasInterrupted: true }),
      makeAttempt({ timestampMs: 400 }),
      makeAttempt({ timestampMs: 500 }),
    ]);
    expect(res.totalAttemptsCount).toBe(2);
    expect(res.state).toBe('UNSEEN');
  });

  it('evaluates Silver, Gold table relics and Crown of 144', () => {
    const attempts: AttemptRecord[] = [];
    for (const a of CORE_TABLES) {
      for (const b of CORE_TABLES) {
        for (let i = 0; i < 4; i++) {
          attempts.push(
            makeAttempt({
              id: `${a}x${b}-${i}`,
              factorA: a,
              factorB: b,
              correctAnswer: a * b,
              givenAnswer: a * b,
              timestampMs: 1000 + i,
              latencyMs: 2000,
            })
          );
        }
      }
    }
    const stats = computeAllFactStats(attempts);
    const relics = evaluateRelics(stats, []);
    expect(relics.newlyEarnedSilverTables).toHaveLength(11);
    expect(relics.newlyEarnedGoldTables).toHaveLength(11);
    expect(relics.newlyEarnedCrown144).toBe(true);
    expect(relics.allEarnedRelicIds).toContain(silverRelicId(2));
    expect(relics.allEarnedRelicIds).toContain(goldRelicId(12));
    expect(makeFactKey(2, 12)).toBe('2x12');
  });

  it('tracks division stats separately from multiplication', () => {
    const attempts: AttemptRecord[] = [
      makeAttempt({ id: 'm1', factorA: 3, factorB: 4, correctAnswer: 12, givenAnswer: 12 }),
      ...Array.from({ length: 4 }, (_, i) =>
        makeAttempt({
          id: `d-${i}`,
          operation: 'division',
          factorA: 24,
          factorB: 4,
          correctAnswer: 6,
          givenAnswer: 6,
          timestampMs: 2000 + i * 100,
          latencyMs: 1900,
        })
      ),
    ];
    const multStats = computeAllFactStats(attempts);
    const divStats = computeAllDivisionStats(attempts);

    expect(multStats['3x4']?.totalAttemptsCount).toBe(1);
    const divKey = makeOperationFactKey('division', 4, 6);
    expect(divStats[divKey]?.state).toBe('FLUENT');
    expect(divStats[divKey]?.totalAttemptsCount).toBe(4);
  });

  it('groups addition and subtraction attempts into UK curriculum range bands', () => {
    expect(getRangeBandForValue(10)).toBe(10);
    expect(getRangeBandForValue(18)).toBe(20);
    expect(getRangeBandForValue(85)).toBe(100);
    expect(getRangeBandForValue(650)).toBe(1000);
    expect(getRangeBandForValue(9500)).toBe(10000);

    const attempts: AttemptRecord[] = Array.from({ length: 4 }, (_, i) =>
      makeAttempt({
        id: `add-${i}`,
        operation: 'addition',
        factorA: 320,
        factorB: 140,
        correctAnswer: 460,
        givenAnswer: 460,
        timestampMs: 3000 + i * 100,
        latencyMs: 2500,
      })
    );
    const addBands = computeOperationBandStats(attempts, 'addition');
    expect(addBands['add:1000']?.state).toBe('FLUENT');
    expect(addBands['add:1000']?.totalAttemptsCount).toBe(4);
    expect(addBands['add:10']?.state).toBe('UNSEEN');
  });
});
