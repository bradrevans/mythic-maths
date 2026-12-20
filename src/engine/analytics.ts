import {
  clampLatency,
  computeMedian,
  goldRelicId,
  makeFactKey,
  makeOperationFactKey,
  silverRelicId,
} from './mastery';
import {
  AttemptRecord,
  CORE_TABLES,
  ErrorPattern,
  FactState,
  FactStatsSummary,
  MathOperation,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
  PracticeSession,
} from './types';

export interface TableCoverageRow {
  table: number;
  counts: Record<FactState, number>;
  practicedCount: number;
  totalCoreFacts: number;
  hasSilverRelic: boolean;
  hasGoldRelic: boolean;
  attentionFacts: string[];
}

export interface CoverageSummary {
  tables: TableCoverageRow[];
  totalPracticedCoreFacts: number;
  totalFluentCoreFacts: number;
  totalCoreFacts: number;
}

/**
 * Computes the 2x-12x Coverage Summary across all 121 core facts.
 */
export function computeCoverageSummary(
  factStats: Record<string, FactStatsSummary>,
  earnedRelics: string[]
): CoverageSummary {
  const relicSet = new Set(earnedRelics);
  const tables: TableCoverageRow[] = [];
  let totalPracticedCoreFacts = 0;
  let totalFluentCoreFacts = 0;

  for (const table of CORE_TABLES) {
    const counts: Record<FactState, number> = {
      UNSEEN: 0,
      NEEDS_PRACTICE: 0,
      STEADY_UNTIMED: 0,
      HESITANT: 0,
      FLUENT: 0,
    };
    const attentionCandidates: Array<{ key: string; score: number }> = [];

    for (const b of CORE_TABLES) {
      const key = makeFactKey(table, b);
      const stat = factStats[key];
      const state: FactState = stat?.state ?? 'UNSEEN';
      counts[state]++;

      if (state !== 'UNSEEN') {
        totalPracticedCoreFacts++;
      }
      if (state === 'FLUENT') {
        totalFluentCoreFacts++;
      }

      if (state === 'NEEDS_PRACTICE') {
        attentionCandidates.push({
          key,
          score: 1000 + (1 - (stat?.rollingAccuracy ?? 0)) * 100,
        });
      } else if (state === 'HESITANT') {
        attentionCandidates.push({
          key,
          score: 500 + (stat?.rollingMedianLatencyMs ?? 0) / 100,
        });
      }
    }

    attentionCandidates.sort((a, b) => b.score - a.score);

    tables.push({
      table,
      counts,
      practicedCount: CORE_TABLES.length - counts.UNSEEN,
      totalCoreFacts: CORE_TABLES.length,
      hasSilverRelic: relicSet.has(silverRelicId(table)),
      hasGoldRelic: relicSet.has(goldRelicId(table)),
      attentionFacts: attentionCandidates.slice(0, 5).map((c) => c.key),
    });
  }

  return {
    tables,
    totalPracticedCoreFacts,
    totalFluentCoreFacts,
    totalCoreFacts: CORE_TABLES.length * CORE_TABLES.length,
  };
}

export interface ErrorPatternCount {
  pattern: ErrorPattern;
  count: number;
  percentage: number;
}

export interface ErrorAggregationResult {
  totalErrors: number;
  meetsThreshold: boolean;
  patterns: ErrorPatternCount[];
}

/**
 * Aggregates error patterns over a rolling window (default 30 days).
 * Surfaces meetsThreshold = true once >= 5 errors exist.
 */
export function aggregateErrorPatterns(
  attempts: AttemptRecord[],
  nowMs: number,
  options: { windowDays?: number; includeGuided?: boolean } = {}
): ErrorAggregationResult {
  const windowDays = options.windowDays ?? 30;
  const includeGuided = options.includeGuided ?? false;
  const cutoffMs = nowMs - windowDays * 24 * 60 * 60 * 1000;

  const counts = new Map<ErrorPattern, number>();
  let totalErrors = 0;

  for (const a of attempts) {
    if (a.timestampMs < cutoffMs) continue;
    if (a.wasInterrupted) continue;
    if (!includeGuided && (a.usedScaffolding || a.isSequential)) continue;
    if (!a.isCorrect && a.errorPattern) {
      totalErrors++;
      counts.set(a.errorPattern, (counts.get(a.errorPattern) ?? 0) + 1);
    }
  }

  const patterns: ErrorPatternCount[] = Array.from(counts.entries())
    .map(([pattern, count]) => ({
      pattern,
      count,
      percentage: totalErrors > 0 ? Math.round((count / totalErrors) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalErrors,
    meetsThreshold: totalErrors >= 5,
    patterns,
  };
}

export interface SymmetryGap {
  factA: string;
  factB: string;
  latencyAMs: number;
  latencyBMs: number;
  gapMs: number;
}

/**
 * Detects commutative pairs (a x b vs b x a) whose median timed latency differs by >= thresholdMs (default 1500ms).
 */
export function computeSymmetryGaps(
  factStats: Record<string, FactStatsSummary>,
  thresholdMs = 1500
): SymmetryGap[] {
  const gaps: SymmetryGap[] = [];
  for (let a = 2; a <= 12; a++) {
    for (let b = a + 1; b <= 12; b++) {
      const keyA = makeFactKey(a, b);
      const keyB = makeFactKey(b, a);
      const latA = factStats[keyA]?.rollingMedianLatencyMs ?? null;
      const latB = factStats[keyB]?.rollingMedianLatencyMs ?? null;
      if (latA !== null && latB !== null) {
        const gapMs = Math.abs(latA - latB);
        if (gapMs >= thresholdMs) {
          gaps.push({
            factA: keyA,
            factB: keyB,
            latencyAMs: latA,
            latencyBMs: latB,
            gapMs,
          });
        }
      }
    }
  }
  return gaps.sort((x, y) => y.gapMs - x.gapMs);
}

export interface SpeedTrendPoint {
  weekIndex: number; // 0 = oldest week, weeks-1 = current week
  medianLatencyMs: number | null;
  sampleCount: number;
}

export interface TableSpeedTrend {
  table: number;
  points: SpeedTrendPoint[];
}

/**
 * Computes weekly medianCorrectLatencyMs per table (2..12) across an 8-week rolling window.
 */
export function computeSpeedTrends(
  attempts: AttemptRecord[],
  nowMs: number,
  weeks = 8,
  includeGuided = false
): TableSpeedTrend[] {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const startMs = nowMs - weeks * weekMs;

  const buckets = new Map<string, number[]>();

  for (const a of attempts) {
    if (a.timestampMs < startMs || a.timestampMs > nowMs) continue;
    if (!a.isCorrect || !a.isTimed || a.wasInterrupted) continue;
    if (!includeGuided && (a.usedScaffolding || a.isSequential)) continue;

    const weekIdx = Math.min(weeks - 1, Math.max(0, Math.floor((a.timestampMs - startMs) / weekMs)));
    const clamped = clampLatency(a.latencyMs);

    // Attribute to factorA (and factorB if in 2..12 and different)
    const tablesToCredit = new Set<number>();
    if (a.factorA >= 2 && a.factorA <= 12) tablesToCredit.add(a.factorA);
    if (a.factorB >= 2 && a.factorB <= 12) tablesToCredit.add(a.factorB);

    for (const table of tablesToCredit) {
      const bKey = `${table}:${weekIdx}`;
      const list = buckets.get(bKey);
      if (list) list.push(clamped);
      else buckets.set(bKey, [clamped]);
    }
  }

  return CORE_TABLES.map((table) => {
    const points: SpeedTrendPoint[] = [];
    for (let w = 0; w < weeks; w++) {
      const vals = buckets.get(`${table}:${w}`) ?? [];
      points.push({
        weekIndex: w,
        medianLatencyMs: computeMedian(vals),
        sampleCount: vals.length,
      });
    }
    return { table, points };
  });
}

export interface ModeTimingStats {
  count: number;
  correctCount: number;
  accuracy: number | null;
  medianLatencyMs: number | null;
}

export interface TimedVsUntimedSummary {
  all: ModeTimingStats;
  timed: ModeTimingStats;
  untimed: ModeTimingStats;
  guided: ModeTimingStats;
}

/**
 * Compares accuracy and median response time across All, Timed, Untimed, and Guided attempts.
 */
export function computeTimedVsUntimedSummary(
  attempts: AttemptRecord[]
): TimedVsUntimedSummary {
  const summarize = (list: AttemptRecord[]): ModeTimingStats => {
    if (list.length === 0) {
      return { count: 0, correctCount: 0, accuracy: null, medianLatencyMs: null };
    }
    const correctCount = list.filter((a) => a.isCorrect).length;
    const correctLatencies = list
      .filter((a) => a.isCorrect)
      .map((a) => clampLatency(a.latencyMs));
    return {
      count: list.length,
      correctCount,
      accuracy: correctCount / list.length,
      medianLatencyMs: computeMedian(correctLatencies),
    };
  };

  const nonInterrupted = attempts.filter((a) => !a.wasInterrupted);

  return {
    all: summarize(nonInterrupted),
    timed: summarize(
      nonInterrupted.filter((a) => a.isTimed && !a.usedScaffolding && !a.isSequential)
    ),
    untimed: summarize(
      nonInterrupted.filter((a) => !a.isTimed && !a.usedScaffolding && !a.isSequential)
    ),
    guided: summarize(
      nonInterrupted.filter((a) => Boolean(a.usedScaffolding || a.isSequential))
    ),
  };
}

export interface FatigueBucket {
  label: '1-5' | '6-10' | '11-15' | '16+';
  total: number;
  correct: number;
  accuracy: number | null;
}

export interface FatigueCurveResult {
  eligibleSessionCount: number;
  buckets: FatigueBucket[];
  hasFatigueDrop: boolean;
  dropPercentagePoints: number;
}

/**
 * Analyses sessions of >= 15 questions across buckets 1-5, 6-10, 11-15, and 16+.
 * Flags hasFatigueDrop if accuracy drops >= 15 percentage points in later stages.
 */
export function computeFatigueCurve(
  sessions: PracticeSession[],
  attempts: AttemptRecord[],
  includeGuided = false
): FatigueCurveResult {
  const eligibleSessionIds = new Set(
    sessions.filter((s) => s.totalQuestions >= 15).map((s) => s.id)
  );

  const bySession = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    if (!eligibleSessionIds.has(a.sessionId)) continue;
    if (a.wasInterrupted) continue;
    if (!includeGuided && (a.usedScaffolding || a.isSequential)) continue;
    const list = bySession.get(a.sessionId);
    if (list) list.push(a);
    else bySession.set(a.sessionId, [a]);
  }

  const bucketData: Record<FatigueBucket['label'], { total: number; correct: number }> = {
    '1-5': { total: 0, correct: 0 },
    '6-10': { total: 0, correct: 0 },
    '11-15': { total: 0, correct: 0 },
    '16+': { total: 0, correct: 0 },
  };

  let qualifyingSessionsWithAttempts = 0;
  for (const [, list] of bySession.entries()) {
    if (list.length < 15) continue;
    qualifyingSessionsWithAttempts++;
    const sorted = [...list].sort((a, b) => a.timestampMs - b.timestampMs);
    sorted.forEach((attempt, idx) => {
      const pos = idx + 1;
      const label: FatigueBucket['label'] =
        pos <= 5 ? '1-5' : pos <= 10 ? '6-10' : pos <= 15 ? '11-15' : '16+';
      bucketData[label].total++;
      if (attempt.isCorrect) bucketData[label].correct++;
    });
  }

  const labels: FatigueBucket['label'][] = ['1-5', '6-10', '11-15', '16+'];
  const buckets: FatigueBucket[] = labels.map((label) => {
    const { total, correct } = bucketData[label];
    return {
      label,
      total,
      correct,
      accuracy: total > 0 ? correct / total : null,
    };
  });

  const earlyAccs = [buckets[0].accuracy, buckets[1].accuracy].filter(
    (v): v is number => v !== null
  );
  const lateAccs = [buckets[2].accuracy, buckets[3].accuracy].filter(
    (v): v is number => v !== null
  );

  let dropPercentagePoints = 0;
  if (earlyAccs.length > 0 && lateAccs.length > 0) {
    const peakEarly = Math.max(...earlyAccs);
    const minLate = Math.min(...lateAccs);
    dropPercentagePoints = Math.max(0, Math.round((peakEarly - minLate) * 100));
  }

  return {
    eligibleSessionCount: qualifyingSessionsWithAttempts,
    buckets,
    hasFatigueDrop: dropPercentagePoints >= 15,
    dropPercentagePoints,
  };
}

export interface OperationSummaryRow {
  operation: MathOperation;
  totalAttempts: number;
  correctCount: number;
  accuracy: number | null;
  medianLatencyMs: number | null;
}

const ALL_OPERATIONS: MathOperation[] = [
  'multiplication',
  'division',
  'addition',
  'subtraction',
];

/**
 * Computes per-operation attempt counts, accuracy, and median latency.
 */
export function computeOperationSummary(
  attempts: AttemptRecord[]
): OperationSummaryRow[] {
  return ALL_OPERATIONS.map((operation) => {
    const filtered = attempts.filter(
      (a) => (a.operation ?? 'multiplication') === operation
    );
    const totalAttempts = filtered.length;
    const correctCount = filtered.filter((a) => a.isCorrect).length;
    const correctLatencies = filtered
      .filter((a) => a.isCorrect)
      .map((a) => clampLatency(a.latencyMs));
    return {
      operation,
      totalAttempts,
      correctCount,
      accuracy: totalAttempts > 0 ? correctCount / totalAttempts : null,
      medianLatencyMs:
        correctLatencies.length > 0 ? computeMedian(correctLatencies) : null,
    };
  });
}

export const RANGE_BAND_META: Record<
  NumberRangeBand,
  { label: string; yearLabel: string }
> = {
  10: { label: 'Within 10', yearLabel: 'Rec / Year 1' },
  20: { label: 'Within 20', yearLabel: 'Year 1' },
  100: { label: 'Within 100', yearLabel: 'Year 2' },
  1000: { label: 'Within 1,000', yearLabel: 'Year 3' },
  10000: { label: 'Within 10,000', yearLabel: 'Year 4–6' },
};

/**
 * Computes the 2x-12x Division Coverage Summary across all 121 core division facts.
 * Each division fact corresponds to divisor `table` (2..12) and quotient `other` (2..12).
 */
export function computeDivisionCoverageSummary(
  divStats: Record<string, FactStatsSummary>,
  earnedRelics: string[]
): CoverageSummary {
  const relicSet = new Set(earnedRelics);
  const tables: TableCoverageRow[] = [];
  let totalPracticedCoreFacts = 0;
  let totalFluentCoreFacts = 0;

  for (const table of CORE_TABLES) {
    const counts: Record<FactState, number> = {
      UNSEEN: 0,
      NEEDS_PRACTICE: 0,
      HESITANT: 0,
      STEADY_UNTIMED: 0,
      FLUENT: 0,
    };
    const attentionFacts: string[] = [];
    let practicedCount = 0;

    for (const other of CORE_TABLES) {
      const key = makeOperationFactKey('division', table, other);
      const stat = divStats[key];
      const state: FactState = stat ? stat.state : 'UNSEEN';
      counts[state]++;

      if (state !== 'UNSEEN') {
        practicedCount++;
        totalPracticedCoreFacts++;
      }
      if (state === 'FLUENT') {
        totalFluentCoreFacts++;
      }
      if (state === 'NEEDS_PRACTICE') {
        attentionFacts.push(`${table * other}÷${table}`);
      }
    }

    tables.push({
      table,
      counts,
      practicedCount,
      totalCoreFacts: CORE_TABLES.length,
      hasSilverRelic: relicSet.has(`div:${silverRelicId(table)}`),
      hasGoldRelic: relicSet.has(`div:${goldRelicId(table)}`),
      attentionFacts,
    });
  }

  return {
    tables,
    totalPracticedCoreFacts,
    totalFluentCoreFacts,
    totalCoreFacts: CORE_TABLES.length * CORE_TABLES.length,
  };
}

export interface RangeBandSummaryRow {
  band: NumberRangeBand;
  label: string;
  maxValue: number;
  state: FactState;
  totalAttempts: number;
  accuracy: number | null;
  medianLatencyMs: number | null;
}

export interface RangeBandCoverageSummary {
  operation: 'addition' | 'subtraction';
  bands: RangeBandSummaryRow[];
  practicedBandsCount: number;
  fluentBandsCount: number;
  totalBandsCount: number;
}

/**
 * Computes per-band coverage summary for addition or subtraction across the 5 UK curriculum bands.
 */
export function computeRangeBandSummary(
  bandStats: Record<string, FactStatsSummary>,
  operation: 'addition' | 'subtraction'
): RangeBandCoverageSummary {
  const prefix = operation === 'addition' ? 'add' : 'sub';
  const bands: RangeBandSummaryRow[] = NUMBER_RANGE_BANDS.map((bandMax) => {
    const stat = bandStats[`${prefix}:${bandMax}`];
    const state: FactState = stat ? stat.state : 'UNSEEN';
    const totalAttempts = stat ? stat.totalAttemptsCount : 0;
    return {
      band: bandMax,
      label: RANGE_BAND_META[bandMax].label,
      maxValue: bandMax,
      state,
      totalAttempts,
      accuracy: totalAttempts > 0 && stat ? stat.rollingAccuracy : null,
      medianLatencyMs: stat ? stat.rollingMedianLatencyMs : null,
    };
  });

  return {
    operation,
    bands,
    practicedBandsCount: bands.filter((b) => b.state !== 'UNSEEN').length,
    fluentBandsCount: bands.filter((b) => b.state === 'FLUENT').length,
    totalBandsCount: NUMBER_RANGE_BANDS.length,
  };
}
