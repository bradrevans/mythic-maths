import { makeFactKey, makeOperationFactKey } from './mastery';
import {
  CustomPracticeConfig,
  FactState,
  FactStatsSummary,
  MathOperation,
  MissingSlot,
  QuestionCandidate,
  QuestionFormat,
} from './types';

export interface PoolFact {
  operation?: MathOperation;
  factorA: number;
  factorB: number;
  correctAnswer?: number;
  divisor?: number;
  quotient?: number;
  factKey: string;
}

/**
 * Normalizes a CustomPracticeConfig to enforce valid combinations and safe bounds.
 */
export function normalizeCustomConfig(config: CustomPracticeConfig): CustomPracticeConfig {
  const validTables = Array.from(
    new Set(
      config.selectedTables
        .map((t) => Math.round(t))
        .filter((t) => Number.isFinite(t) && t >= 1 && t <= 12)
    )
  ).sort((a, b) => a - b);

  const selectedTables = validTables.length > 0 ? validTables : [2, 5, 10];
  const maxSecondFactor = Math.max(1, Math.min(12, Math.round(config.maxSecondFactor || 10)));

  const validSecondFactors = config.selectedSecondFactors
    ? Array.from(
        new Set(
          config.selectedSecondFactors
            .map((t) => Math.round(t))
            .filter((t) => Number.isFinite(t) && t >= 1 && t <= 12)
        )
      ).sort((a, b) => a - b)
    : undefined;

  const selectedSecondFactors =
    validSecondFactors && validSecondFactors.length > 0 ? validSecondFactors : undefined;

  let timerMode = config.timerMode;
  if (config.sessionLimitType === 'duration_seconds') {
    timerMode = 'global_countdown';
  } else if (timerMode === 'global_countdown') {
    timerMode = 'none';
  }

  const bountiesEnabled =
    config.questionOrder === 'sequential' || config.showVisualHintBeforeAnswer
      ? false
      : Boolean(config.bountiesEnabled);

  const maxNumber =
    config.maxNumber !== undefined
      ? Math.max(2, Math.min(10000, Math.round(config.maxNumber)))
      : undefined;
  const minNumber =
    config.minNumber !== undefined && maxNumber !== undefined
      ? Math.max(0, Math.min(maxNumber - 1, Math.round(config.minNumber)))
      : config.minNumber !== undefined
      ? Math.max(0, Math.round(config.minNumber))
      : undefined;

  return {
    ...config,
    operation: config.operation ?? 'multiplication',
    selectedTables,
    maxSecondFactor,
    selectedSecondFactors,
    maxNumber,
    minNumber,
    additionMode: config.additionMode ?? 'any',
    questionFormat:
      config.questionFormat ??
      (config.additionMode === 'bonds' ? 'missing_number' : 'standard'),
    timerMode,
    bountiesEnabled,
    questionCount: Math.max(1, Math.round(config.questionCount || 8)),
    durationSeconds: Math.max(10, Math.round(config.durationSeconds || 60)),
    perQuestionSeconds: Math.max(2, Math.round(config.perQuestionSeconds || 10)),
  };
}

/**
 * Returns true strictly when attempts from this config count toward timed fluency.
 */
export function isCountsTowardFluency(config: CustomPracticeConfig): boolean {
  return (
    config.timerMode !== 'none' &&
    config.questionOrder !== 'sequential' &&
    config.showVisualHintBeforeAnswer === false
  );
}

/**
 * Builds the deduplicated pool of eligible facts.
 * For addition/subtraction with maxNumber > 20, generates a representative sample pool.
 */
export function buildEligiblePool(rawConfig: CustomPracticeConfig): PoolFact[] {
  const config = normalizeCustomConfig(rawConfig);
  const op = config.operation ?? 'multiplication';

  if (op === 'addition' || op === 'subtraction') {
    const maxNum = config.maxNumber ?? 20;
    const minNum = config.minNumber ?? 1;
    const mode = config.additionMode ?? 'any';
    const pool: PoolFact[] = [];
    const seen = new Set<string>();

    if (maxNum <= 20 && mode === 'any') {
      for (let a = minNum; a <= maxNum; a++) {
        for (let b = minNum; b <= maxNum; b++) {
          if (op === 'addition' && a + b <= maxNum) {
            const k = `${a}+${b}`;
            if (!seen.has(k)) {
              seen.add(k);
              pool.push({
                operation: 'addition',
                factorA: a,
                factorB: b,
                correctAnswer: a + b,
                factKey: makeOperationFactKey('addition', a, b),
              });
            }
          } else if (op === 'subtraction' && a >= b) {
            const k = `${a}-${b}`;
            if (!seen.has(k)) {
              seen.add(k);
              pool.push({
                operation: 'subtraction',
                factorA: a,
                factorB: b,
                correctAnswer: a - b,
                factKey: makeOperationFactKey('subtraction', a, b),
              });
            }
          }
        }
      }
      return pool;
    }

    // For bonds or larger ranges, return a deterministic seeded pool for inspection/sequential use
    return generateArithmeticCandidates(config, 120, () => 0.5, true);
  }

  const seen = new Set<string>();
  const pool: PoolFact[] = [];

  const secondFactors =
    config.selectedSecondFactors ??
    Array.from({ length: config.maxSecondFactor }, (_, i) => i + 1);

  if (op === 'division') {
    for (const divisor of config.selectedTables) {
      for (const quotient of secondFactors) {
        const key = makeOperationFactKey('division', divisor, quotient);
        if (!seen.has(key)) {
          seen.add(key);
          pool.push({
            operation: 'division',
            factorA: divisor * quotient,
            factorB: divisor,
            correctAnswer: quotient,
            divisor,
            quotient,
            factKey: key,
          });
        }
      }
    }
    return pool;
  }

  for (const a of config.selectedTables) {
    for (const b of secondFactors) {
      const key = makeFactKey(a, b);
      if (!seen.has(key)) {
        seen.add(key);
        pool.push({ factorA: a, factorB: b, factKey: key });
      }
      if (config.multiplierScope === 'both_directions') {
        const revKey = makeFactKey(b, a);
        if (!seen.has(revKey)) {
          seen.add(revKey);
          pool.push({ factorA: b, factorB: a, factKey: revKey });
        }
      }
    }
  }

  return pool;
}

function generateArithmeticCandidates(
  config: CustomPracticeConfig,
  count: number,
  rng: () => number,
  deterministic = false
): PoolFact[] {
  const op = config.operation === 'subtraction' ? 'subtraction' : 'addition';
  const maxNum = config.maxNumber ?? 20;
  const minNum = Math.min(config.minNumber ?? 1, maxNum - 1);
  const mode = config.additionMode ?? 'any';
  const results: PoolFact[] = [];
  const recentPairs: string[] = [];

  const randInt = (lo: number, hi: number, stepIdx: number): number => {
    const span = Math.max(1, hi - lo + 1);
    if (deterministic) return lo + ((stepIdx * 7 + 3) % span);
    return lo + Math.floor(rng() * span);
  };

  for (let i = 0; i < count; i++) {
    let a = 0;
    let b = 0;
    for (let attempt = 0; attempt < 15; attempt++) {
      if (mode === 'bonds') {
        const target =
          maxNum <= 10 ? 10 : maxNum <= 20 ? 20 : maxNum <= 100 ? 100 : maxNum <= 1000 ? 1000 : 10000;
        const part = randInt(1, Math.max(1, target - 1), i + attempt);
        if (op === 'addition') {
          a = part;
          b = target - part;
        } else {
          a = target;
          b = part;
        }
      } else if (mode === 'mental_tens') {
        const base = randInt(Math.max(10, minNum), maxNum, i + attempt);
        const stepChoices =
          maxNum >= 1000
            ? [1, 2, 5, 10, 20, 50, 100, 200, 500]
            : maxNum >= 100
            ? [1, 2, 5, 10, 20, 50, 100]
            : [1, 2, 5, 10];
        const delta = stepChoices[randInt(0, stepChoices.length - 1, i + attempt + 1)];
        if (op === 'addition') {
          a = Math.min(base, maxNum - delta);
          if (a < minNum) a = minNum;
          b = Math.min(delta, maxNum - a);
        } else {
          a = Math.max(base, delta + minNum);
          if (a > maxNum) a = maxNum;
          b = Math.min(delta, a);
        }
      } else {
        if (op === 'addition') {
          a = randInt(minNum, Math.max(minNum, maxNum - minNum), i + attempt);
          const maxB = Math.max(minNum, maxNum - a);
          b = randInt(minNum, maxB, i + attempt + 3);
        } else {
          a = randInt(Math.max(minNum + 1, 2), maxNum, i + attempt);
          b = randInt(minNum, a, i + attempt + 3);
        }
      }

      const pairSig = `${a}:${b}`;
      if (!recentPairs.slice(-4).includes(pairSig)) {
        recentPairs.push(pairSig);
        break;
      }
    }

    const correctAnswer = op === 'addition' ? a + b : a - b;
    results.push({
      operation: op,
      factorA: a,
      factorB: b,
      correctAnswer,
      factKey: makeOperationFactKey(op, a, b),
    });
  }

  return results;
}

/**
 * Estimates the total number of distinct problems for display in Quest Builder / Hub.
 */
export function estimatePoolSize(rawConfig: CustomPracticeConfig): number {
  const config = normalizeCustomConfig(rawConfig);
  const op = config.operation ?? 'multiplication';
  if (op === 'addition' || op === 'subtraction') {
    const maxNum = config.maxNumber ?? 20;
    if (maxNum <= 20 && (config.additionMode ?? 'any') === 'any') {
      return buildEligiblePool(config).length;
    }
    if ((config.additionMode ?? 'any') === 'bonds') {
      return maxNum <= 10 ? 9 : maxNum <= 20 ? 19 : maxNum - 1;
    }
    return Math.min(9999, Math.floor((maxNum * maxNum) / 2));
  }
  return buildEligiblePool(config).length;
}

const STATE_WEIGHTS: Record<FactState, number> = {
  NEEDS_PRACTICE: 10.0,
  HESITANT: 6.0,
  UNSEEN: 5.0,
  STEADY_UNTIMED: 4.0,
  FLUENT: 1.0,
};

export function computeFactPriorityWeight(
  factKey: string,
  factStats: Record<string, FactStatsSummary>,
  nowMs: number
): number {
  const stat = factStats[factKey];
  if (!stat) return STATE_WEIGHTS.UNSEEN;

  if (stat.state === 'FLUENT') {
    const daysSince =
      stat.lastPracticedTimestamp !== null
        ? Math.max(0, (nowMs - stat.lastPracticedTimestamp) / (1000 * 60 * 60 * 24))
        : 0;
    return 1.0 + Math.min(3.0, 0.2 * daysSince);
  }

  return STATE_WEIGHTS[stat.state];
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function weightedPickIndex(weights: number[], rng: () => number): number {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return Math.floor(rng() * weights.length);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function pickMissingSlot(config: CustomPracticeConfig, rng: () => number): MissingSlot {
  const format: QuestionFormat =
    config.questionFormat ?? (config.additionMode === 'bonds' ? 'missing_number' : 'standard');
  if (format === 'standard') return 'result';
  if (format === 'missing_number') {
    return rng() < 0.5 ? 'first' : 'second';
  }
  const r = rng();
  if (r < 0.5) return 'result';
  return r < 0.75 ? 'first' : 'second';
}

export interface BuildSessionQueueParams {
  config: CustomPracticeConfig;
  factStats: Record<string, FactStatsSummary>;
  nowMs: number;
  rng?: () => number;
  targetCount?: number;
}

/**
 * Generates an ordered question queue for a Custom Quest session, applying
 * dynamic anti-repeat cooldown, mirror-pair spacing, 70/30 smart_mix weighting,
 * and bounty assignment.
 */
export function buildSessionQueue(params: BuildSessionQueueParams): QuestionCandidate[] {
  const config = normalizeCustomConfig(params.config);
  const rng = params.rng ?? Math.random;
  const op = config.operation ?? 'multiplication';

  if ((op === 'addition' || op === 'subtraction') && ((config.maxNumber ?? 20) > 20 || (config.additionMode ?? 'any') !== 'any')) {
    const targetCount =
      params.targetCount ??
      (config.sessionLimitType === 'questions' ? config.questionCount : 24);
    const items = generateArithmeticCandidates(
      config,
      targetCount,
      rng,
      config.questionOrder === 'sequential'
    );
    const maxBounties =
      !config.bountiesEnabled ||
      config.questionOrder === 'sequential' ||
      config.showVisualHintBeforeAnswer
        ? 0
        : Math.min(3, Math.floor(targetCount / 4));

    return items.map((item, idx) => ({
      operation: item.operation,
      factorA: item.factorA,
      factorB: item.factorB,
      correctAnswer: item.correctAnswer,
      factKey: item.factKey,
      isBounty: maxBounties > 0 && idx % 4 === 1 && idx / 4 < maxBounties,
      missingSlot: pickMissingSlot(config, rng),
    }));
  }

  const pool = buildEligiblePool(config);
  const poolSize = pool.length;
  if (poolSize === 0) return [];

  const targetCount =
    params.targetCount ??
    (config.sessionLimitType === 'questions' ? config.questionCount : Math.max(24, poolSize * 2));

  const cooldown = Math.min(3, Math.max(0, poolSize - 2));
  const excludeMirrors = poolSize > cooldown * 2;

  const picked: PoolFact[] = [];

  if (config.questionOrder === 'sequential') {
    for (let i = 0; i < targetCount; i++) {
      picked.push(pool[i % poolSize]);
    }
  } else {
    const isCooldownBlocked = (candidate: PoolFact, recent: PoolFact[]): boolean => {
      if (cooldown === 0) return false;
      const window = recent.slice(-cooldown);
      const mirrorKey = makeFactKey(candidate.factorB, candidate.factorA);
      return window.some(
        (r) => r.factKey === candidate.factKey || (excludeMirrors && r.factKey === mirrorKey)
      );
    };

    if (config.questionOrder === 'random') {
      let currentPass = shuffleArray(pool, rng);
      while (picked.length < targetCount) {
        if (currentPass.length === 0) {
          currentPass = shuffleArray(pool, rng);
        }
        // Find first item in currentPass not blocked by cooldown
        let idx = currentPass.findIndex((item) => !isCooldownBlocked(item, picked));
        if (idx === -1) {
          // Fallback: relax mirror constraint first, then pick index 0 to guarantee no deadlock
          idx = currentPass.findIndex(
            (item) => !picked.slice(-cooldown).some((r) => r.factKey === item.factKey)
          );
          if (idx === -1) idx = 0;
        }
        const [chosen] = currentPass.splice(idx, 1);
        picked.push(chosen);
      }
    } else {
      // smart_mix: 70% priority (non-FLUENT) / 30% FLUENT split when both exist
      const priorityPool = pool.filter((f) => params.factStats[f.factKey]?.state !== 'FLUENT');
      const fluentPool = pool.filter((f) => params.factStats[f.factKey]?.state === 'FLUENT');
      const hasBoth = priorityPool.length > 0 && fluentPool.length > 0;

      while (picked.length < targetCount) {
        const useFluentBucket = hasBoth && rng() >= 0.7;
        const primaryBucket = useFluentBucket ? fluentPool : priorityPool.length > 0 ? priorityPool : pool;

        let eligible = primaryBucket.filter((item) => !isCooldownBlocked(item, picked));
        if (eligible.length === 0) {
          eligible = pool.filter((item) => !isCooldownBlocked(item, picked));
        }
        if (eligible.length === 0) {
          eligible = pool.filter(
            (item) => !picked.slice(-cooldown).some((r) => r.factKey === item.factKey)
          );
        }
        if (eligible.length === 0) {
          eligible = pool;
        }

        const weights = eligible.map((item) =>
          computeFactPriorityWeight(item.factKey, params.factStats, params.nowMs)
        );
        const chosen = eligible[weightedPickIndex(weights, rng)];
        picked.push(chosen);
      }
    }
  }

  // Bounty assignment
  const maxBounties =
    !config.bountiesEnabled ||
    config.questionOrder === 'sequential' ||
    config.showVisualHintBeforeAnswer
      ? 0
      : Math.min(3, Math.floor(poolSize / 3));

  const bountyKeys = new Set<string>();
  if (maxBounties > 0) {
    const uniqueInQueue = Array.from(new Set(picked.map((p) => p.factKey)));
    uniqueInQueue.sort(
      (a, b) =>
        computeFactPriorityWeight(b, params.factStats, params.nowMs) -
        computeFactPriorityWeight(a, params.factStats, params.nowMs)
    );
    for (const key of uniqueInQueue.slice(0, maxBounties)) {
      bountyKeys.add(key);
    }
  }

  const assignedBounties = new Set<string>();
  return picked.map((item) => {
    let isBounty = false;
    if (bountyKeys.has(item.factKey) && !assignedBounties.has(item.factKey)) {
      isBounty = true;
      assignedBounties.add(item.factKey);
    }
    return {
      operation: item.operation,
      factorA: item.factorA,
      factorB: item.factorB,
      correctAnswer: item.correctAnswer,
      divisor: item.divisor,
      quotient: item.quotient,
      factKey: item.factKey,
      isBounty,
      missingSlot: pickMissingSlot(config, rng),
    };
  });
}
