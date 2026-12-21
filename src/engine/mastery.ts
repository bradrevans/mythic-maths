import {
  AttemptRecord,
  CORE_TABLES,
  DEFAULT_ADD_SUB_BAND_FLUENCY_MS,
  DEFAULT_FLUENCY_THRESHOLD_MS,
  DEFAULT_ROLLING_WINDOW_SIZE,
  FactState,
  FactStatsSummary,
  MathOperation,
  MAX_LATENCY_MS,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
} from './types';

/**
 * Builds the canonical directional fact key string, e.g. "4x9".
 */
export function makeFactKey(factorA: number, factorB: number): string {
  return `${factorA}x${factorB}`;
}

/**
 * Determines the curriculum range band (10, 20, 100, 1000, 10000) for an addition/subtraction problem.
 */
export function getRangeBandForValue(maxVal: number): NumberRangeBand {
  for (const band of NUMBER_RANGE_BANDS) {
    if (maxVal <= band) return band;
  }
  return 10000;
}

/**
 * Builds a canonical fact key for any supported math operation.
 */
export function makeOperationFactKey(
  operation: MathOperation,
  a: number,
  b: number
): string {
  if (operation === 'multiplication') return makeFactKey(a, b);
  if (operation === 'division') return `div:${a}x${b}`;
  if (operation === 'addition') return `add:${getRangeBandForValue(a + b)}`;
  return `sub:${getRangeBandForValue(Math.max(a, b))}`;
}

/**
 * Resolves the canonical fact/band key for an AttemptRecord.
 * For division, factorA is dividend and factorB is divisor, so quotient = factorA / factorB.
 */
export function getAttemptFactKey(attempt: AttemptRecord): string {
  const op = attempt.operation ?? 'multiplication';
  if (op === 'division') {
    const divisor = attempt.factorB || 1;
    const quotient = attempt.correctAnswer || Math.round(attempt.factorA / divisor);
    return `div:${divisor}x${quotient}`;
  }
  if (op === 'addition') {
    return `add:${getRangeBandForValue(Math.max(attempt.factorA, attempt.factorB, attempt.correctAnswer))}`;
  }
  if (op === 'subtraction') {
    return `sub:${getRangeBandForValue(Math.max(attempt.factorA, attempt.factorB, attempt.correctAnswer))}`;
  }
  return makeFactKey(attempt.factorA, attempt.factorB);
}

/**
 * Parses a canonical directional fact key back into numeric factors.
 */
export function parseFactKey(factKey: string): { factorA: number; factorB: number } {
  const [aStr, bStr] = factKey.split('x');
  return { factorA: Number(aStr), factorB: Number(bStr) };
}

/**
 * Clamps recorded response latency to [0, MAX_LATENCY_MS].
 */
export function clampLatency(latencyMs: number): number {
  if (!Number.isFinite(latencyMs) || latencyMs < 0) return 0;
  return Math.min(latencyMs, MAX_LATENCY_MS);
}

/**
 * Computes the arithmetic median of a numeric array, or null if empty.
 */
export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export interface ClassifyFactOptions {
  rollingWindowSize?: number;
  fluencyThresholdMs?: number;
  includeGuided?: boolean;
  everFluentBefore?: boolean;
}

/**
 * Classifies a single directed fact from its attempt history using the
 * deterministic rolling-window mastery state machine.
 */
export function classifyFactFromAttempts(
  factKey: string,
  attempts: AttemptRecord[],
  options: ClassifyFactOptions = {}
): FactStatsSummary {
  const windowSize = options.rollingWindowSize ?? DEFAULT_ROLLING_WINDOW_SIZE;
  const fluencyThresholdMs = options.fluencyThresholdMs ?? DEFAULT_FLUENCY_THRESHOLD_MS;
  const includeGuided = options.includeGuided ?? false;
  const everFluentBefore = options.everFluentBefore ?? false;

  const eligible = attempts
    .filter((a) => {
      if (a.wasInterrupted) return false;
      if (!includeGuided && (a.usedScaffolding || a.isSequential)) return false;
      return true;
    })
    .sort((a, b) => b.timestampMs - a.timestampMs);

  const window = eligible.slice(0, windowSize);
  const totalAttempts = window.length;

  const lastPracticedTimestamp =
    attempts.length > 0
      ? attempts.reduce((max, a) => (a.timestampMs > max ? a.timestampMs : max), attempts[0].timestampMs)
      : null;

  if (totalAttempts === 0) {
    return {
      factKey,
      state: 'UNSEEN',
      rollingAccuracy: 0,
      rollingMedianLatencyMs: null,
      totalAttemptsCount: 0,
      lastPracticedTimestamp,
      everFluent: everFluentBefore,
    };
  }

  const correctCount = window.filter((a) => a.isCorrect).length;
  const timeoutCount = window.filter((a) => a.isTimeout).length;
  const accuracy = correctCount / totalAttempts;
  const timeoutRate = timeoutCount / totalAttempts;

  const timedCorrectLatencies = window
    .filter((a) => a.isCorrect && a.isTimed && !a.wasInterrupted)
    .map((a) => clampLatency(a.latencyMs));

  const medianLatency = timedCorrectLatencies.length >= 2 ? computeMedian(timedCorrectLatencies) : null;

  let state: FactState;
  if (correctCount === 0) {
    state = 'NEEDS_PRACTICE';
  } else if (totalAttempts < 3) {
    state = 'UNSEEN';
  } else if (accuracy < 0.75 || timeoutRate > 0.34) {
    state = 'NEEDS_PRACTICE';
  } else if (timedCorrectLatencies.length < 2) {
    state = 'STEADY_UNTIMED';
  } else if (
    totalAttempts >= 4 &&
    accuracy >= 0.85 &&
    medianLatency !== null &&
    medianLatency <= fluencyThresholdMs
  ) {
    state = 'FLUENT';
  } else {
    state = 'HESITANT';
  }

  return {
    factKey,
    state,
    rollingAccuracy: accuracy,
    rollingMedianLatencyMs: medianLatency,
    totalAttemptsCount: totalAttempts,
    lastPracticedTimestamp,
    everFluent: everFluentBefore || state === 'FLUENT',
  };
}

/**
 * Computes FactStatsSummary for all 144 (1..12 x 1..12) directed facts.
 */
export function computeAllFactStats(
  attempts: AttemptRecord[],
  options: Omit<ClassifyFactOptions, 'everFluentBefore'> & {
    everFluentMap?: Record<string, boolean>;
  } = {}
): Record<string, FactStatsSummary> {
  const grouped = new Map<string, AttemptRecord[]>();
  for (const attempt of attempts) {
    if ((attempt.operation ?? 'multiplication') !== 'multiplication') continue;
    const key = makeFactKey(attempt.factorA, attempt.factorB);
    const list = grouped.get(key);
    if (list) {
      list.push(attempt);
    } else {
      grouped.set(key, [attempt]);
    }
  }

  const result: Record<string, FactStatsSummary> = {};
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      const key = makeFactKey(a, b);
      result[key] = classifyFactFromAttempts(key, grouped.get(key) ?? [], {
        ...options,
        everFluentBefore: options.everFluentMap?.[key] ?? false,
      });
    }
  }
  return result;
}

/**
 * Computes FactStatsSummary for all 144 (divisor 1..12, quotient 1..12) division facts.
 */
export function computeAllDivisionStats(
  attempts: AttemptRecord[],
  options: Omit<ClassifyFactOptions, 'everFluentBefore'> = {}
): Record<string, FactStatsSummary> {
  const grouped = new Map<string, AttemptRecord[]>();
  for (const attempt of attempts) {
    if (attempt.operation !== 'division') continue;
    const key = getAttemptFactKey(attempt);
    const list = grouped.get(key);
    if (list) {
      list.push(attempt);
    } else {
      grouped.set(key, [attempt]);
    }
  }

  const result: Record<string, FactStatsSummary> = {};
  for (let divisor = 1; divisor <= 12; divisor++) {
    for (let quotient = 1; quotient <= 12; quotient++) {
      const key = makeOperationFactKey('division', divisor, quotient);
      result[key] = classifyFactFromAttempts(key, grouped.get(key) ?? [], options);
    }
  }
  return result;
}

/**
 * Computes FactStatsSummary for each of the 5 curriculum range bands (10..10,000)
 * for addition or subtraction.
 */
export function getBandFluencyThresholdMs(
  band: NumberRangeBand,
  baseThresholdMs = DEFAULT_FLUENCY_THRESHOLD_MS,
  bandOverrides?: Partial<Record<NumberRangeBand, number>>
): number {
  const override = bandOverrides?.[band];
  if (typeof override === 'number' && override > 0) {
    return override;
  }
  if (baseThresholdMs === DEFAULT_FLUENCY_THRESHOLD_MS) {
    return DEFAULT_ADD_SUB_BAND_FLUENCY_MS[band];
  }
  if (band <= 20) return baseThresholdMs;
  if (band <= 100) return Math.round(baseThresholdMs * 1.5);
  if (band <= 1000) return Math.round(baseThresholdMs * 2.5);
  return Math.round(baseThresholdMs * 3.5);
}

export function computeOperationBandStats(
  attempts: AttemptRecord[],
  operation: 'addition' | 'subtraction',
  options: Omit<ClassifyFactOptions, 'everFluentBefore'> & {
    bandFluencyMs?: Partial<Record<NumberRangeBand, number>>;
  } = {}
): Record<string, FactStatsSummary> {
  const grouped = new Map<string, AttemptRecord[]>();
  for (const attempt of attempts) {
    if (attempt.operation !== operation) continue;
    const key = getAttemptFactKey(attempt);
    const list = grouped.get(key);
    if (list) {
      list.push(attempt);
    } else {
      grouped.set(key, [attempt]);
    }
  }

  const baseThreshold = options.fluencyThresholdMs ?? DEFAULT_FLUENCY_THRESHOLD_MS;
  const prefix = operation === 'addition' ? 'add' : 'sub';
  const result: Record<string, FactStatsSummary> = {};
  for (const band of NUMBER_RANGE_BANDS) {
    const key = `${prefix}:${band}`;
    result[key] = classifyFactFromAttempts(key, grouped.get(key) ?? [], {
      ...options,
      fluencyThresholdMs: getBandFluencyThresholdMs(band, baseThreshold, options.bandFluencyMs),
    });
  }
  return result;
}

export interface RelicEvaluationResult {
  newlyEarnedSilverTables: number[];
  newlyEarnedGoldTables: number[];
  newlyEarnedCrown144: boolean;
  allEarnedRelicIds: string[];
}

export function silverRelicId(table: number): string {
  return `relic_table_${table}_silver`;
}

export function goldRelicId(table: number): string {
  return `relic_table_${table}_gold`;
}

export const CROWN_144_RELIC_ID = 'relic_crown_144';

/**
 * Evaluates Silver (Steady), Gold (Fluent) table relics (2..12) and the Crown of 144.
 */
export function evaluateRelics(
  factStats: Record<string, FactStatsSummary>,
  alreadyEarnedRelics: string[]
): RelicEvaluationResult {
  const earnedSet = new Set(alreadyEarnedRelics);
  const newlyEarnedSilverTables: number[] = [];
  const newlyEarnedGoldTables: number[] = [];

  for (const table of CORE_TABLES) {
    let steadyOrBetterCount = 0;
    let fluentCount = 0;
    let needsPracticeCount = 0;

    for (const b of CORE_TABLES) {
      const stat = factStats[makeFactKey(table, b)];
      const state = stat?.state ?? 'UNSEEN';
      if (state === 'NEEDS_PRACTICE') {
        needsPracticeCount++;
      } else if (state === 'STEADY_UNTIMED' || state === 'HESITANT' || state === 'FLUENT') {
        steadyOrBetterCount++;
      }
      if (state === 'FLUENT') {
        fluentCount++;
      }
    }

    const sId = silverRelicId(table);
    if (needsPracticeCount === 0 && steadyOrBetterCount >= 10 && !earnedSet.has(sId)) {
      newlyEarnedSilverTables.push(table);
      earnedSet.add(sId);
    }

    const gId = goldRelicId(table);
    if (needsPracticeCount === 0 && fluentCount >= 10 && !earnedSet.has(gId)) {
      newlyEarnedGoldTables.push(table);
      earnedSet.add(gId);
    }
  }

  let allCoreFluent = true;
  for (const a of CORE_TABLES) {
    for (const b of CORE_TABLES) {
      const stat = factStats[makeFactKey(a, b)];
      if (stat?.state !== 'FLUENT') {
        allCoreFluent = false;
        break;
      }
    }
    if (!allCoreFluent) break;
  }

  let newlyEarnedCrown144 = false;
  if (allCoreFluent && !earnedSet.has(CROWN_144_RELIC_ID)) {
    newlyEarnedCrown144 = true;
    earnedSet.add(CROWN_144_RELIC_ID);
  }

  return {
    newlyEarnedSilverTables,
    newlyEarnedGoldTables,
    newlyEarnedCrown144,
    allEarnedRelicIds: Array.from(earnedSet),
  };
}
