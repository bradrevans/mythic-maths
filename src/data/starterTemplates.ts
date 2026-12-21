import { makeFactKey } from '../engine/mastery';
import {
  CORE_TABLES,
  CustomPracticeConfig,
  FactStatsSummary,
  MathOperation,
} from '../engine/types';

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
  operation?: MathOperation;
  isDynamicWeakSpots?: boolean;
  config: CustomPracticeConfig;
}

export function getTemplateOperation(template: StarterTemplate): MathOperation {
  return template.operation ?? template.config.operation ?? 'multiplication';
}

const TEMPLATE_OP_BADGE_META: Record<
  MathOperation,
  { label: string; fullLabel: string; className: string }
> = {
  addition: {
    label: '+ Add',
    fullLabel: '+ Addition',
    className:
      'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
  },
  subtraction: {
    label: '− Sub',
    fullLabel: '− Subtraction',
    className:
      'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200',
  },
  multiplication: {
    label: '× Mult',
    fullLabel: '× Multiplication',
    className:
      'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200',
  },
  division: {
    label: '÷ Div',
    fullLabel: '÷ Division',
    className:
      'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200',
  },
};

export function getTemplateOperationBadge(template: StarterTemplate) {
  return TEMPLATE_OP_BADGE_META[getTemplateOperation(template)];
}

export function getQuestTimerBadge(config: CustomPracticeConfig): {
  label: string;
  title: string;
  className: string;
} {
  if (config.sessionLimitType === 'duration_seconds') {
    return {
      label: `⏱ ${config.durationSeconds}s Sprint`,
      title: `Session clock: answer as many as you can in ${config.durationSeconds} seconds`,
      className:
        'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200',
    };
  }
  if (config.timerMode === 'per_question_hard') {
    return {
      label: `⚠ Strict ${config.perQuestionSeconds}s Cutoff`,
      title: `Strict cutoff: auto-advances and marks timeout after ${config.perQuestionSeconds}s`,
      className:
        'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700',
    };
  }
  if (config.timerMode === 'per_question_soft') {
    return {
      label: `◔ Soft Pace (${config.perQuestionSeconds}s)`,
      title: `Gentle visual pacing (${config.perQuestionSeconds}s) — never cuts off or fails a question`,
      className:
        'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200',
    };
  }
  return {
    label: '∞ Untimed',
    title: 'No timer — take all the time you need',
    className:
      'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200',
  };
}

const STAGE_ORDER: Record<CurriculumStage, number> = {
  y1: 0,
  y2: 1,
  y3: 2,
  y4: 3,
  y5_6: 4,
};

const OPERATION_ORDER: Record<MathOperation, number> = {
  addition: 0,
  subtraction: 1,
  multiplication: 2,
  division: 3,
};

/**
 * Sorts templates by school year first (Reception/Y1 -> Y5-6), then by curriculum
 * operation order (Addition -> Subtraction -> Multiplication -> Division).
 */
export function sortTemplatesByCurriculum(templates: StarterTemplate[]): StarterTemplate[] {
  return [...templates].sort((a, b) => {
    const stageDiff = STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage];
    if (stageDiff !== 0) return stageDiff;
    return (
      OPERATION_ORDER[getTemplateOperation(a)] -
      OPERATION_ORDER[getTemplateOperation(b)]
    );
  });
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  // Reception / Year 1 (Ages 4–6)
  {
    id: 'y1_counting_2s',
    name: 'Counting in 2s',
    subtitle: '2× (up to ×5) • Sequential • Helper Dots On',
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
    subtitle: '2×, 10× (up to ×10) • Helper Dots On • 8 Qs',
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
    subtitle: '2×, 5×, 10× (up to ×10) • 10 Qs',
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
    subtitle: '2×, 5×, 10× (up to ×10) • Both Ways • 10 Qs',
    badge: 'Year 2',
    stage: 'y2',
    config: {
      selectedTables: [2, 5, 10],
      maxSecondFactor: 10,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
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
    subtitle: '3×, 4×, 8× (up to ×12) • Both Ways • 12 Qs',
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
    subtitle: '2×, 4×, 8× (up to ×12) • Smart Mix • 12 Qs',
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
    subtitle: '6×, 7×, 8×, 9×, 12× • 15 Qs',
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
    id: 'y4_11_12_focus',
    name: '11× & 12× Mastery',
    subtitle: '11×, 12× (up to ×12) • Both Ways • 12 Qs',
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
    id: 'mtc_style_sprint',
    name: 'Year 4 MTC Check (25 Qs)',
    subtitle: '2×–12× • 25 Qs • Matches real Year 4 MTC exam',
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
    subtitle: '2×–12× • Smart Mix',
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
    name: 'Rapid Recall',
    subtitle: '2×–12× • 20 Qs • Fluency Challenge',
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
      timerMode: 'per_question_soft',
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

  // -------------------------------------------------------------------------
  // Division (÷) — UK Curriculum Y2–Y6
  // -------------------------------------------------------------------------
  {
    id: 'div_y2_2_5_10',
    name: 'Sharing by 2, 5 & 10',
    subtitle: '÷2, ÷5, ÷10 • 12 Qs • Helper Dots On',
    badge: 'Year 2',
    stage: 'y2',
    operation: 'division',
    config: {
      operation: 'division',
      selectedTables: [2, 5, 10],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 12,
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
    id: 'div_y3_3_4_8',
    name: 'Division by 3, 4 & 8',
    subtitle: '÷3, ÷4, ÷8 • 15 Qs • Smart Mix',
    badge: 'Year 3',
    stage: 'y3',
    operation: 'division',
    config: {
      operation: 'division',
      selectedTables: [3, 4, 8],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 15,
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
  {
    id: 'div_y4_all_tables',
    name: 'All Division Facts (÷2–÷12)',
    subtitle: '÷2–÷12 • 20 Qs • Smart Mix',
    badge: 'Year 4',
    stage: 'y4',
    operation: 'division',
    config: {
      operation: 'division',
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 20,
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
    id: 'div_y5_rapid_recall',
    name: 'Division Rapid Recall',
    subtitle: '÷2–÷12 • 25 Qs • Fluency Challenge',
    badge: 'Year 5–6',
    stage: 'y5_6',
    operation: 'division',
    config: {
      operation: 'division',
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      maxSecondFactor: 12,
      selectedSecondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      multiplierScope: 'selected_as_first',
      sessionLimitType: 'questions',
      questionCount: 25,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 6,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },

  // -------------------------------------------------------------------------
  // Addition (+) — UK Curriculum Rec/Y1–Y6 up to 10,000
  // -------------------------------------------------------------------------
  {
    id: 'add_y1_bonds_10',
    name: 'Number Bonds to 10',
    subtitle: 'Pairs summing to 10 • 10 Qs • Helper Dots',
    badge: 'Rec / Year 1',
    stage: 'y1',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 10,
      minNumber: 0,
      maxNumber: 10,
      additionMode: 'bonds',
      questionFormat: 'missing_number',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'random',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'add_y1_within_20',
    name: 'Addition Within 20',
    subtitle: 'Sums up to 20 • 12 Qs • Helper Dots',
    badge: 'Rec / Year 1',
    stage: 'y1',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 20,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 12,
      questionOrder: 'random',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'add_y2_within_100',
    name: 'Adding Within 100',
    subtitle: 'Sums up to 100 • 15 Qs • Smart Mix',
    badge: 'Year 2',
    stage: 'y2',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 100,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 15,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'add_y2_mental_10s',
    name: 'Mental +1s & +10s (Within 100)',
    subtitle: 'Add 1s or multiples of 10 • 15 Qs',
    badge: 'Year 2',
    stage: 'y2',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 100,
      additionMode: 'mental_tens',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'add_y3_within_1000',
    name: '3-Digit Addition (Within 1,000)',
    subtitle: 'Sums up to 1,000 • 15 Qs • Smart Mix',
    badge: 'Year 3',
    stage: 'y3',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 10,
      maxNumber: 1000,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 20,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'add_y4_within_10000',
    name: '4-Digit Addition (Within 10,000)',
    subtitle: 'Sums up to 10,000 • 15 Qs • Smart Mix',
    badge: 'Year 4',
    stage: 'y4',
    operation: 'addition',
    config: {
      operation: 'addition',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 100,
      maxNumber: 10000,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 25,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },

  // -------------------------------------------------------------------------
  // Subtraction (−) — UK Curriculum Rec/Y1–Y6 up to 10,000
  // -------------------------------------------------------------------------
  {
    id: 'sub_y1_within_10',
    name: 'Subtraction Within 10',
    subtitle: 'Take away within 10 • 10 Qs • Helper Dots',
    badge: 'Rec / Year 1',
    stage: 'y1',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 10,
      minNumber: 0,
      maxNumber: 10,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 10,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 10,
      questionOrder: 'random',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'sub_y1_within_20',
    name: 'Subtraction Within 20',
    subtitle: 'Take away within 20 • 12 Qs • Helper Dots',
    badge: 'Rec / Year 1',
    stage: 'y1',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 20,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 12,
      durationSeconds: 60,
      timerMode: 'none',
      perQuestionSeconds: 12,
      questionOrder: 'random',
      showVisualHintBeforeAnswer: true,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: false,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'sub_y2_within_100',
    name: 'Subtracting Within 100',
    subtitle: 'Within 100 • 15 Qs • Smart Mix',
    badge: 'Year 2',
    stage: 'y2',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 100,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 15,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'sub_y2_mental_10s',
    name: 'Mental −1s & −10s (Within 100)',
    subtitle: 'Subtract 1s or multiples of 10 • 15 Qs',
    badge: 'Year 2',
    stage: 'y2',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 1,
      maxNumber: 100,
      additionMode: 'mental_tens',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 10,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      showColumnHelpers: false,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'sub_y3_within_1000',
    name: '3-Digit Subtraction (Within 1,000)',
    subtitle: 'Within 1,000 • 15 Qs • Smart Mix',
    badge: 'Year 3',
    stage: 'y3',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 10,
      maxNumber: 1000,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 20,
      questionOrder: 'smart_mix',
      showVisualHintBeforeAnswer: false,
      showVisualHintOnWrong: true,
      allowRetryOnWrong: true,
      bountiesEnabled: true,
      autoSubmitOverride: null,
    },
  },
  {
    id: 'sub_y4_within_10000',
    name: '4-Digit Subtraction (Within 10,000)',
    subtitle: 'Within 10,000 • 15 Qs • Smart Mix',
    badge: 'Year 4',
    stage: 'y4',
    operation: 'subtraction',
    config: {
      operation: 'subtraction',
      selectedTables: [1],
      maxSecondFactor: 12,
      minNumber: 100,
      maxNumber: 10000,
      additionMode: 'any',
      multiplierScope: 'both_directions',
      sessionLimitType: 'questions',
      questionCount: 15,
      durationSeconds: 60,
      timerMode: 'per_question_soft',
      perQuestionSeconds: 25,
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
