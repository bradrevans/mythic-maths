export type SpeciesId = 'dragon' | 'gryphon' | 'unicorn' | 'phoenix';
export type PenId = 'ember_nest' | 'windspire_roost' | 'starlight_glade' | 'phoenix_sanctum';
export type PetVariant = 'base' | 'solar' | 'frost' | 'storm' | 'celestial' | 'prismatic';
export type PetPose = 'idle' | 'happy' | 'play' | 'sleep';
export type PracticeMode = 'custom_practice';
export type MathOperation = 'multiplication' | 'division' | 'addition' | 'subtraction';
export type AdditionMode = 'any' | 'bonds' | 'mental_tens';
export type QuestionFormat = 'standard' | 'missing_number' | 'mixed';
export type MissingSlot = 'first' | 'second' | 'result';
export type FactState = 'UNSEEN' | 'NEEDS_PRACTICE' | 'HESITANT' | 'STEADY_UNTIMED' | 'FLUENT';

export const NUMBER_RANGE_BANDS = [10, 20, 100, 1000, 10000] as const;
export type NumberRangeBand = (typeof NUMBER_RANGE_BANDS)[number];

export type ErrorPattern =
  | 'ADDITION_CONFUSION'
  | 'OFF_BY_ONE_FACTOR'
  | 'DIGIT_REVERSAL'
  | 'TENS_PLACE_ERROR'
  | 'CLASSIC_TRAP_NEIGHBOUR'
  | 'WRONG_MULTIPLE'
  | 'OTHER';

export type ShopSlot =
  | 'sky_backdrop'
  | 'ground_terrain'
  | 'back_decor'
  | 'feature_structure'
  | 'foreground_prop'
  | 'interactive_toy'
  | 'floor_rug'
  | 'standing_decor'
  | 'hanging_decor'
  | 'ambient_fx'
  | 'pen_unlock';

export interface ShopItem {
  id: string;
  displayName: string;
  slot: ShopSlot;
  scope: 'universal' | 'pen_specific';
  penId?: PenId;
  tier: 1 | 2 | 3 | 4;
  price: number;
  svgAssetId: string;
  imageUrl?: string;
  description: string;
}

export type HotspotId =
  | 'left_front'
  | 'left_mid'
  | 'left_back'
  | 'right_back'
  | 'right_mid'
  | 'right_front'
  | 'floor_rug'
  | 'hanging_top';

export interface PlacedDecorItem {
  itemId: string;
  x: number;
  y: number;
  flipped?: boolean;
}

export interface EquippedSlots {
  sky_backdrop?: string;
  ground_terrain?: string;
  back_decor?: string;
  feature_structure?: string;
  foreground_prop?: string;
  interactive_toy?: string;
  ambient_fx?: string;
  placedHotspots?: Partial<Record<HotspotId, string>>;
  placedHotspotsFlipped?: Partial<Record<HotspotId, boolean>>;
  placedDecor?: PlacedDecorItem[];
}

export interface WellFedBoost {
  treatId: string;
  bonusPerQuest: number;
  questsRemaining: number;
  isFavourite: boolean;
}

export interface OwnedPet {
  speciesId: SpeciesId;
  displayName: string;
  customName: string;
  bondLevel: number;
  totalQuestionsWithPet: number;
  adoptedAtTimestamp: number;
  hatchQuestsCompleted?: number;
  activeVariant?: PetVariant;
  wellFedBoost?: WellFedBoost;
  discoveredFavouriteTreats?: string[];
}

export interface ActiveToyPlacement {
  itemId: string;
  x: number;
  y: number;
  rotation?: number;
}

export interface OwnedPen {
  penId: PenId;
  unlocked: boolean;
  equippedSlots: EquippedSlots;
  cozyLevel: number;
  ownedItems?: string[];
  treatInventory?: Record<string, number>;
  activeToys?: ActiveToyPlacement[];
}

export type CustomMultiplierScope = 'both_directions' | 'selected_as_first';
export type CustomSessionLimitType = 'questions' | 'duration_seconds' | 'endless';
export type CustomTimerMode = 'none' | 'per_question_soft' | 'per_question_hard' | 'global_countdown';
export type CustomQuestionOrder = 'smart_mix' | 'random' | 'sequential';

export interface CustomPracticeConfig {
  operation?: MathOperation;
  selectedTables: number[];
  maxSecondFactor: number;
  selectedSecondFactors?: number[];
  multiplierScope: CustomMultiplierScope;
  maxNumber?: number;
  minNumber?: number;
  additionMode?: AdditionMode;
  sessionLimitType: CustomSessionLimitType;
  questionCount: number;
  durationSeconds: number;
  timerMode: CustomTimerMode;
  perQuestionSeconds: number;
  questionOrder: CustomQuestionOrder;
  showVisualHintBeforeAnswer: boolean;
  showVisualHintOnWrong: boolean;
  allowRetryOnWrong: boolean;
  bountiesEnabled: boolean;
  autoSubmitOverride: boolean | null;
  showColumnHelpers?: boolean;
  questionFormat?: QuestionFormat;
}

export interface SavedCustomPreset {
  id: string;
  name: string;
  createdAt: number;
  config: CustomPracticeConfig;
}

export interface AttemptRecord {
  id: string;
  sessionId: string;
  timestampMs: number;
  factorA: number;
  factorB: number;
  givenAnswer: number | null;
  correctAnswer: number;
  isCorrect: boolean;
  latencyMs: number;
  clampedLatencyMs: number;
  isTimed: boolean;
  wasInterrupted: boolean;
  isTimeout: boolean;
  mode: PracticeMode;
  operation?: MathOperation;
  errorPattern: ErrorPattern | null;
  isBounty: boolean;
  usedScaffolding?: boolean;
  isSequential?: boolean;
  customPresetId?: string;
}

export interface FactStatsSummary {
  factKey: string;
  state: FactState;
  rollingAccuracy: number;
  rollingMedianLatencyMs: number | null;
  totalAttemptsCount: number;
  lastPracticedTimestamp: number | null;
  everFluent: boolean;
}

export interface PracticeSession {
  id: string;
  startedAt: number;
  endedAt: number;
  mode: PracticeMode;
  petId: SpeciesId;
  totalQuestions: number;
  correctCount: number;
  coinsEarned: number;
  completionBonus: number;
  customPresetId?: string;
  questLabel?: string;
  customConfigSnapshot?: CustomPracticeConfig;
}

export type AccentColor =
  | 'red'
  | 'orange'
  | 'amber'
  | 'lime'
  | 'emerald'
  | 'teal'
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'fuchsia'
  | 'pink';

export interface LearnerSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  autoSubmitOnMatch: boolean;
  fluencyThresholdMs: number;
  addSubFluencyThresholdMs?: number;
  addSubBandFluencyMs?: Partial<Record<NumberRangeBand, number>>;
  rollingWindowSize: number;
  lockCustomSetupBehindGate: boolean;
  showTemplatesOnPracticeHub: boolean;
  parentPin?: string | null;
  theme?: 'light' | 'dark';
  accentColor?: AccentColor;
  columnHelperGuideSeen?: {
    addition?: boolean;
    subtraction?: boolean;
  };
  eggHatchGuideSeen?: boolean;
  dailyChestGuideSeen?: boolean;
}

export interface LearnerProfile {
  schemaVersion: number;
  profileId: string;
  coins: number;
  lifetimeCoinsEarned: number;
  activePetId: SpeciesId;
  activePenId: PenId;
  pets: Record<SpeciesId, OwnedPet>;
  pens: Record<PenId, OwnedPen>;
  unlockedItems: string[];
  unlockedElementalVariants?: PetVariant[];
  earnedRelics: string[];
  savedCustomPresets: SavedCustomPreset[];
  settings: LearnerSettings;
  lastLoginDate: string;
  lastActiveTimestamp?: number;
  pendingDailyBonusCoins?: number;
  dailyBonusStreak?: number;
  lastDailyChestDate?: string;
  onboardingCompleted?: boolean;
}

export interface StorageAdapter {
  loadProfile(): Promise<LearnerProfile>;
  saveProfile(profile: LearnerProfile): Promise<void>;
  recordAttempt(attempt: AttemptRecord): Promise<void>;
  recordSession(session: PracticeSession): Promise<void>;
  getAttemptsForFact(factorA: number, factorB: number, limit: number): Promise<AttemptRecord[]>;
  getAllAttempts(sinceTimestamp?: number): Promise<AttemptRecord[]>;
  exportJson(): Promise<string>;
  importJson(jsonData: string): Promise<void>;
  resetAllData(): Promise<void>;
}

export interface QuestionCandidate {
  operation?: MathOperation;
  factorA: number;
  factorB: number;
  correctAnswer?: number;
  divisor?: number;
  quotient?: number;
  factKey: string;
  isBounty: boolean;
  isRetry?: boolean;
  missingSlot?: MissingSlot;
}

export const MAX_LATENCY_MS = 12000;
export const MAX_SAVED_PRESETS = 5;
export const DEFAULT_FLUENCY_THRESHOLD_MS = 6000;
export const DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS = 6000;
export const DEFAULT_ADD_SUB_BAND_FLUENCY_MS: Record<NumberRangeBand, number> = {
  10: 6000,
  20: 6000,
  100: 9000,
  1000: 15000,
  10000: 21000,
};
export const DEFAULT_ROLLING_WINDOW_SIZE = 8;
export const CORE_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
