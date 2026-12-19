import { makeFactKey } from '../engine/mastery';
import { CORE_TABLES, CustomPracticeConfig, FactStatsSummary } from '../engine/types';

export interface StarterTemplate {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  isDynamicWeakSpots?: boolean;
  config: CustomPracticeConfig;
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'first_steps',
    name: 'First Steps',
    subtitle: '2×, 5×, 10× • Up to ×10 • 8 Qs • Untimed',
    badge: 'KS1 Starter',
    config: {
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
    },
  },
  {
    id: 'building_up',
    name: 'Building Up',
    subtitle: '3×, 4×, 8× • Up to ×12 • 10 Qs • Soft 10s',
    badge: 'Year 3',
    config: {
      selectedTables: [3, 4, 8],
      maxSecondFactor: 12,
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
  {
    id: 'tricky_tables',
    name: 'Tricky Tables',
    subtitle: '6×, 7×, 8×, 9×, 12× • 15 Qs • Hard 6s',
    badge: 'Year 4 Prep',
    config: {
      selectedTables: [6, 7, 8, 9, 12],
      maxSecondFactor: 12,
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
    id: 'learn_new_table',
    name: 'Learn a New Table',
    subtitle: 'Single table • Sequential • Helper Dots On',
    badge: 'Guided',
    config: {
      selectedTables: [3],
      maxSecondFactor: 10,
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
  {
    id: 'mtc_style_sprint',
    name: 'MTC-Style Sprint',
    subtitle: '2×–12× • 25 Qs • Hard 6s • Mixed',
    badge: '25 Qs',
    config: {
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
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
  {
    id: 'my_weak_spots',
    name: 'My Weak Spots',
    subtitle: 'Auto-picks 2–4 tables needing practice • 10 Qs',
    badge: 'Adaptive',
    isDynamicWeakSpots: true,
    config: {
      selectedTables: [6, 7, 8],
      maxSecondFactor: 12,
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
    return { ...template.config, selectedTables: [...template.config.selectedTables] };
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
  };
}
