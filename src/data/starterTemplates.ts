import { makeFactKey } from '../engine/mastery';
import { CORE_TABLES, CustomPracticeConfig, FactStatsSummary } from '../engine/types';

export type CurriculumStage = 'y1' | 'y2' | 'y3' | 'y4' | 'y5_6';

export interface YearGroupOption {
  id: CurriculumStage;
  label: string;
  ages: string;
  guidance: string;
}

export const YEAR_GROUP_OPTIONS: YearGroupOption[] = [
  {
    id: 'y1',
    label: 'Reception / Year 1',
    ages: 'Ages 4–6',
    guidance:
      'Curriculum focus: Counting in 2s, 5s, and 10s, doubling numbers, and seeing groups as dot arrays.',
  },
  {
    id: 'y2',
    label: 'Year 2',
    ages: 'Ages 6–7',
    guidance:
      'Curriculum focus: Formal recall of the 2×, 5×, and 10× tables and recognising that order can flip (e.g. 2×5 = 5×2).',
  },
  {
    id: 'y3',
    label: 'Year 3',
    ages: 'Ages 7–8',
    guidance:
      'Curriculum focus: Learning the 3×, 4×, and 8× tables while reinforcing 2×, 5×, and 10× and doubling links (2× → 4× → 8×).',
  },
  {
    id: 'y4',
    label: 'Year 4',
    ages: 'Ages 8–9',
    guidance:
      'Curriculum focus: Mastering all tables up to 12×12 (adding 6×, 7×, 9×, 11×, 12×) and building 6-second recall for the Year 4 Multiplication Tables Check.',
  },
  {
    id: 'y5_6',
    label: 'Year 5–6',
    ages: 'Ages 9–11',
    guidance:
      'Curriculum focus: Rapid, fluent recall of all 12×12 facts in any order to support fractions, factors, and multi-step problems.',
  },
];

export interface StarterTemplate {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  stage: CurriculumStage;
  isDynamicWeakSpots?: boolean;
  config: CustomPracticeConfig;
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  // Reception / Year 1 (Ages 4–6)
  {
    id: 'y1_counting_2s',
    name: 'Counting in 2s',
    subtitle: '2× (up to ×5) • Sequential • Helper Dots On • Untimed',
    badge: 'Rec / Year 1',
    stage: 'y1',
    config: {
      selectedTables: [2],
      maxSecondFactor: 5,
      selectedSecondFactors: [1, 2, 3, 4, 5],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 5,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'sequential',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y1_doubles_10s',
    name: '2s & 10s Explorer',
    subtitle: '2×, 10× (up to ×10) • Helper Dots On • 8 Qs • Untimed',
    badge: 'Year 1',
    stage: 'y1',
    config: {
      selectedTables: [2, 10],
      maxSecondFactor: 10,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 8,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y1_counting_5s_10s',
    name: '5s & 10s Pattern Builder',
    subtitle: '5×, 10× (up to ×10) • Sequential • Helper Dots On • 10 Qs',
    badge: 'Year 1',
    stage: 'y1',
    config: {
      selectedTables: [5, 10],
      maxSecondFactor: 10,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'sequential',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      autoSubmitOverride: null,
    },
  },

  // Year 2 (Ages 6–7)
  {
    id: 'first_steps',
    name: 'First Steps (2×, 5×, 10×)',
    subtitle: '2×, 5×, 10× (up to ×10) • 10 Qs • Untimed',
    badge: 'Year 2',
    stage: 'y2',
    config: {
      selectedTables: [2, 5, 10],
      maxSecondFactor: 10,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y2_both_ways',
    name: 'Year 2 Both Ways',
    subtitle: '2×, 5×, 10× (up to ×12) • Both Ways • Soft 12s • 10 Qs',
    badge: 'Year 2',
    stage: 'y2',
    config: {
      selectedTables: [2, 5, 10],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 12,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },

  // Year 3 (Ages 7–8)
  {
    id: 'building_up',
    name: 'Building Up (3×, 4×, 8×)',
    subtitle: '3×, 4×, 8× (up to ×12) • Both Ways • Soft 10s • 12 Qs',
    badge: 'Year 3',
    stage: 'y3',
    config: {
      selectedTables: [3, 4, 8],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'learn_new_table',
    name: 'Learn 3× Step-by-Step',
    subtitle: '3× (up to ×12) • Sequential • Helper Dots On • 12 Qs',
    badge: 'Year 3 Guided',
    stage: 'y3',
    config: {
      selectedTables: [3],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'sequential',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y3_doubling_chain',
    name: 'Doubling Chain (2×, 4×, 8×)',
    subtitle: '2×, 4×, 8× (up to ×12) • Smart Mix • Soft 10s • 12 Qs',
    badge: 'Year 3',
    stage: 'y3',
    config: {
      selectedTables: [2, 4, 8],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },

  // Year 4 (Ages 8–9)
  {
    id: 'tricky_tables',
    name: 'Tricky Tables (6×, 7×, 8×, 9×, 12×)',
    subtitle: '6×, 7×, 8×, 9×, 12× • 15 Qs • Hard 6s',
    badge: 'Year 4',
    stage: 'y4',
    config: {
      selectedTables: [6, 7, 8, 9, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_hard',
      perQuestionSeconds: 6,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y4_11_12_focus',
    name: '11× & 12× Mastery',
    subtitle: '11×, 12× (up to ×12) • Both Ways • Soft 8s • 12 Qs',
    badge: 'Year 4',
    stage: 'y4',
    config: {
      selectedTables: [11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 8,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'mtc_style_sprint',
    name: 'Year 4 MTC Check (25 Qs)',
    subtitle: '2×–12× • 25 Qs • Hard 6s • Mixed',
    badge: 'Year 4 MTC',
    stage: 'y4',
    config: {
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 25,
      durationSeconds: 60,
      timerMode: 'per_question_hard',
      perQuestionSeconds: 6,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },

  // Year 5–6 (Ages 9–11)
  {
    id: 'y5_60s_sprint',
    name: '60-Second Lightning Sprint',
    subtitle: '2×–12× • 60s Timed Sprint • Smart Mix',
    badge: 'Year 5–6',
    stage: 'y5_6',
    config: {
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'duration_seconds',
      questionCount: 20,
      durationSeconds: 60,
      timerMode: 'global_countdown',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: false,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'y6_rapid_recall',
    name: 'Rapid Recall (Hard 4s)',
    subtitle: '2×–12× • 20 Qs • Hard 4s • Fluency Challenge',
    badge: 'Year 5–6',
    stage: 'y5_6',
    config: {
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 20,
      durationSeconds: 60,
      timerMode: 'per_question_hard',
      perQuestionSeconds: 4,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'my_weak_spots',
    name: 'My Weak Spots',
    subtitle: 'Auto-picks 2–4 tables with recorded mistakes (or 6×, 7×, 8× if none yet) • 10 Qs',
    badge: 'Adaptive',
    stage: 'y5_6',
    isDynamicWeakSpots: true,
    config: {
      selectedTables: [6, 7, 8],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
];

/**
 * Resolves a starter template config, dynamically selecting 2-4 weakest tables for "My Weak Spots".
 */
export function resolveTemplateConfig(
  template: StarterTemplate,
  factStats: Record<string, FactStatsSummary>
): CustomPracticeConfig {
  if (!template.isDynamicWeakSpots) {
    return {
      ...template.config,
      selectedTables: [...template.config.selectedTables],
      selectedSecondFactors: template.config.selectedSecondFactors
        ? [...template.config.selectedSecondFactors]
        : undefined,
    };
  }

  const scored = CORE_TABLES.map((table) => {
    let needsOrHesitant = 0;
    for (const b of CORE_TABLES) {
      const state = factStats[makeFactKey(table, b)]?.state ?? 'UNSEEN';
      if (state === 'NEEDS_PRACTICE') needsOrHesitant += 2;
      else if (state === 'HESITANT') needsOrHesitant += 1;
    }
    return { table, score: needsOrHesitant };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const chosenTables =
    scored.length >= 2
      ? scored.slice(0, 4).map((s) => s.table).sort((a, b) => a - b)
      : [6, 7, 8];

  return {
    ...template.config,
    selectedTables: chosenTables,
    selectedSecondFactors: template.config.selectedSecondFactors
      ? [...template.config.selectedSecondFactors]
      : undefined,
  };
}
