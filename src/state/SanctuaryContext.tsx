import { createContext, useContext } from 'react';
import {
  AccentColor,
  AttemptRecord,
  CustomPracticeConfig,
  EquippedSlots,
  FactStatsSummary,
  HotspotId,
  LearnerProfile,
  LearnerSettings,
  PenId,
  PetVariant,
  PlacedDecorItem,
  PracticeSession,
  SpeciesId,
} from '../engine/types';

export type AppScreen =
  | 'sanctuary'
  | 'practice'
  | 'atlas'
  | 'parents'
  | 'custom_setup'
  | 'active_practice'
  | 'session_summary';

export interface SessionSummaryData {
  session: PracticeSession;
  questLabel: string;
  newlyEarnedRelics: string[];
  newlyUnlockedVariants?: PetVariant[];
  earnedDailyKey?: boolean;
  upgradedFactKeys: string[];
  coinsBreakdown: {
    modeCoins: number;
    streakBonus: number;
    firstFluentBonus: number;
    relicBonus: number;
    completionBonus: number;
    wellFedBonus?: number;
  };
}

export type ShopTab = 'universal' | 'treats' | 'decorations' | 'backgrounds' | 'new_pens';

export interface SanctuaryState {
  isLoading: boolean;
  profile: LearnerProfile | null;
  attempts: AttemptRecord[];
  sessions: PracticeSession[];
  everFluentMap: Record<string, boolean>;
  factStats: Record<string, FactStatsSummary>;
  dailyBonusCoins: number;
  activeScreen: AppScreen;
  shopOpen: boolean;
  shopTab: ShopTab;
  activeQuestConfig: CustomPracticeConfig | null;
  activeQuestLabel: string;
  activePresetId?: string;
  lastSessionSummary: SessionSummaryData | null;
  parentUnlocked: boolean;
  justHatchedPetId: SpeciesId | null;
  justUnlockedVariants: PetVariant[];
}

export interface SanctuaryContextValue {
  state: SanctuaryState;
  navigate: (screen: AppScreen) => void;
  setParentUnlocked: (unlocked: boolean) => void;
  setShopOpen: (open: boolean, tab?: ShopTab) => void;
  setShopTab: (tab: ShopTab) => void;
  dismissDailyBonus: () => void;
  completeOnboarding: (params: {
    speciesId: SpeciesId;
    petName: string;
    firstQuestName?: string;
    firstQuestConfig?: CustomPracticeConfig | null;
    firstQuests?: Array<{ name: string; config: CustomPracticeConfig }>;
    parentPin?: string | null;
    accentColor?: AccentColor;
  }) => Promise<void>;
  startQuest: (config: CustomPracticeConfig, label: string, presetId?: string) => void;
  finishPracticeSession: (params: {
    sessionAttempts: AttemptRecord[];
    session: PracticeSession;
    newlyEarnedRelics: string[];
    newlyFluentKeys: string[];
    upgradedFactKeys: string[];
    coinsBreakdown: SessionSummaryData['coinsBreakdown'];
  }) => Promise<void>;
  saveCustomPreset: (name: string, config: CustomPracticeConfig, existingId?: string) => Promise<boolean>;
  deleteCustomPreset: (id: string) => Promise<void>;
  switchActivePen: (penId: PenId) => Promise<void>;
  buyShopItem: (itemId: string) => Promise<boolean>;
  equipShopItem: (penId: PenId, slot: keyof EquippedSlots, itemId: string | undefined) => Promise<void>;
  placeHotspotItem: (penId: PenId, hotspotId: HotspotId, itemId: string | undefined) => Promise<void>;
  setPlacedHotspots: (
    penId: PenId,
    placedHotspots: Partial<Record<HotspotId, string>>,
    placedHotspotsFlipped?: Partial<Record<HotspotId, boolean>>
  ) => Promise<void>;
  setPlacedDecor: (penId: PenId, placedDecor: PlacedDecorItem[]) => Promise<void>;
  consumeTreat: (
    penId: PenId,
    treatId: string
  ) => Promise<{ isFavourite: boolean; bonusPerQuest: number; questsRemaining: number } | null>;
  setToyPosition: (penId: PenId, itemId: string, x: number, y: number, rotation?: number) => Promise<void>;
  putToyAway: (penId: PenId, itemId: string) => Promise<void>;
  unlockPen: (penId: PenId, customName: string) => Promise<boolean>;
  setPetVariant: (speciesId: SpeciesId, variant: PetVariant) => Promise<void>;
  unlockPetVariant: (speciesId: SpeciesId, variant: PetVariant) => Promise<void>;
  clearJustHatched: () => void;
  clearJustUnlockedVariants: () => void;
  updateSettings: (partial: Partial<LearnerSettings>) => Promise<void>;
  exportDataJson: () => Promise<string>;
  importDataJson: (json: string) => Promise<void>;
  resetAllData: () => Promise<void>;
  setDebugCoins: (amount: number) => Promise<void>;
  triggerDebugDailyBonus: () => Promise<void>;
}

export const SanctuaryContext = createContext<SanctuaryContextValue | null>(null);

export function useSanctuary(): SanctuaryContextValue {
  const ctx = useContext(SanctuaryContext);
  if (!ctx) {
    throw new Error('useSanctuary must be used inside SanctuaryProvider');
  }
  return ctx;
}
