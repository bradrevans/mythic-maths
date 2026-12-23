import React, { useCallback, useEffect, useMemo, useReducer } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { getLockedPenUnlockPrices, PENS } from '../data/pens';
import {
  getDefaultPenBackgroundId,
  isConsumableTreat,
  SHOP_ITEMS_BY_ID,
  TREAT_CONFIG_BY_ID,
} from '../data/shopCatalog';
import { systemClock } from '../engine/clock';
import { calculateDailyStreakBonus } from '../engine/economy';
import { computeAllFactStats } from '../engine/mastery';
import {
  getBondLevelForQuestions,
  getUnlockedPetVariants,
  PET_VARIANTS,
} from '../engine/petVariants';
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
  SavedCustomPreset,
  SpeciesId,
} from '../engine/types';
import { LocalStorageAdapter } from '../storage/LocalStorageAdapter';
import { createDefaultProfile } from '../storage/migrations';
import {
  AppScreen,
  SanctuaryContext,
  SanctuaryState,
  SessionSummaryData,
  ShopTab,
} from './SanctuaryContext';

const SCREEN_PATHS: Record<AppScreen, string> = {
  sanctuary: '/sanctuary',
  practice: '/quests',
  atlas: '/trophies',
  parents: '/parents',
  custom_setup: '/quest-manager',
  active_practice: '/play',
  session_summary: '/summary',
};

function parseRouteFromPath(rawPathname: string): { screen: AppScreen; shopOpen: boolean } {
  const pathname = rawPathname.replace(/\/+$/, '') || '/';
  if (pathname === '/shop') return { screen: 'sanctuary', shopOpen: true };
  if (pathname === '/atlas') return { screen: 'atlas', shopOpen: false };
  if (pathname === '/practice') return { screen: 'practice', shopOpen: false };
  for (const [screen, path] of Object.entries(SCREEN_PATHS)) {
    if (pathname === path || pathname.startsWith(`${path}/`)) {
      return { screen: screen as AppScreen, shopOpen: false };
    }
  }
  return { screen: 'sanctuary', shopOpen: false };
}

type Action =
  | {
      type: 'INIT_LOADED';
      profile: LearnerProfile;
      attempts: AttemptRecord[];
      sessions: PracticeSession[];
      everFluentMap: Record<string, boolean>;
      factStats: Record<string, FactStatsSummary>;
      dailyBonusCoins: number;
    }
  | { type: 'SET_PROFILE'; profile: LearnerProfile }
  | { type: 'NAVIGATE'; screen: AppScreen }
  | { type: 'SET_SHOP_OPEN'; open: boolean; tab?: ShopTab }
  | { type: 'SET_SHOP_TAB'; tab: ShopTab }
  | { type: 'DISMISS_DAILY_BONUS' }
  | { type: 'TRIGGER_DEBUG_DAILY_BONUS'; profile: LearnerProfile; dailyBonusCoins: number }
  | { type: 'CLEAR_JUST_HATCHED' }
  | { type: 'CLEAR_JUST_UNLOCKED_VARIANTS' }
  | { type: 'SET_PARENT_UNLOCKED'; unlocked: boolean }
  | { type: 'SYNC_HISTORY'; screen: AppScreen; shopOpen: boolean }
  | { type: 'START_QUEST'; config: CustomPracticeConfig; label: string; presetId?: string }
  | {
      type: 'SESSION_FINISHED';
      profile: LearnerProfile;
      attempts: AttemptRecord[];
      sessions: PracticeSession[];
      everFluentMap: Record<string, boolean>;
      factStats: Record<string, FactStatsSummary>;
      summary: SessionSummaryData;
      justHatchedPetId?: SpeciesId | null;
      justUnlockedVariants?: PetVariant[];
      dailyBonusCoins?: number;
    };

function getInitialState(): SanctuaryState {
  const initial =
    typeof window !== 'undefined'
      ? parseRouteFromPath(window.location.pathname)
      : { screen: 'sanctuary' as AppScreen, shopOpen: false };
  return {
    isLoading: true,
    profile: null,
    attempts: [],
    sessions: [],
    everFluentMap: {},
    factStats: {},
    dailyBonusCoins: 0,
    activeScreen: initial.screen,
    shopOpen: initial.shopOpen,
    shopTab: 'treats',
    activeQuestConfig: null,
    activeQuestLabel: 'Custom Quest',
    lastSessionSummary: null,
    parentUnlocked: false,
    justHatchedPetId: null,
    justUnlockedVariants: [],
  };
}

const CHILD_SCREENS: ReadonlySet<AppScreen> = new Set([
  'sanctuary',
  'practice',
  'atlas',
  'active_practice',
  'session_summary',
]);

function reducer(state: SanctuaryState, action: Action): SanctuaryState {
  switch (action.type) {
    case 'INIT_LOADED':
      return {
        ...state,
        isLoading: false,
        profile: action.profile,
        attempts: action.attempts,
        sessions: action.sessions,
        everFluentMap: action.everFluentMap,
        factStats: action.factStats,
        dailyBonusCoins: action.dailyBonusCoins,
      };
    case 'SET_PROFILE':
      return { ...state, profile: action.profile };
    case 'SET_PARENT_UNLOCKED':
      return { ...state, parentUnlocked: action.unlocked };
    case 'NAVIGATE':
      return {
        ...state,
        activeScreen: action.screen,
        shopOpen: false,
        parentUnlocked: CHILD_SCREENS.has(action.screen) ? false : state.parentUnlocked,
      };
    case 'SET_SHOP_OPEN':
      return {
        ...state,
        shopOpen: action.open,
        shopTab: action.open ? action.tab ?? 'treats' : state.shopTab,
      };
    case 'SET_SHOP_TAB':
      return {
        ...state,
        shopTab: action.tab,
      };
    case 'SYNC_HISTORY':
      return {
        ...state,
        activeScreen: action.screen,
        shopOpen: action.shopOpen,
        parentUnlocked: CHILD_SCREENS.has(action.screen) ? false : state.parentUnlocked,
      };
    case 'DISMISS_DAILY_BONUS':
      return { ...state, dailyBonusCoins: 0 };
    case 'TRIGGER_DEBUG_DAILY_BONUS':
      return {
        ...state,
        profile: action.profile,
        dailyBonusCoins: action.dailyBonusCoins,
        activeScreen: 'sanctuary',
        shopOpen: false,
      };
    case 'CLEAR_JUST_HATCHED':
      return { ...state, justHatchedPetId: null };
    case 'CLEAR_JUST_UNLOCKED_VARIANTS':
      return { ...state, justUnlockedVariants: [] };
    case 'START_QUEST':
      return {
        ...state,
        activeQuestConfig: action.config,
        activeQuestLabel: action.label,
        activePresetId: action.presetId,
        activeScreen: 'active_practice',
        shopOpen: false,
      };
    case 'SESSION_FINISHED':
      return {
        ...state,
        profile: action.profile,
        attempts: action.attempts,
        sessions: action.sessions,
        everFluentMap: action.everFluentMap,
        factStats: action.factStats,
        justHatchedPetId: action.justHatchedPetId ?? state.justHatchedPetId,
        justUnlockedVariants:
          action.justUnlockedVariants && action.justUnlockedVariants.length > 0
            ? action.justUnlockedVariants
            : state.justUnlockedVariants,
        dailyBonusCoins: action.dailyBonusCoins ?? state.dailyBonusCoins,
        lastSessionSummary: action.summary,
        activeScreen: 'session_summary',
      };
    default:
      return state;
  }
}

export const SanctuaryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);
  const adapter = useMemo(() => new LocalStorageAdapter(systemClock), []);
  const profileRef = React.useRef<LearnerProfile | null>(null);
  profileRef.current = state.profile;

  const loadAllFromStorage = useCallback(async () => {
    const [profile, attempts, sessions, everFluentMap] = await Promise.all([
      adapter.loadProfile(),
      adapter.getAllAttempts(),
      adapter.getAllSessions(),
      adapter.getEverFluentMap(),
    ]);

    const today = systemClock.todayDateString();
    const now = systemClock.nowMs();
    let updatedProfile = profile;
    const dailyBonusCoins = profile.pendingDailyBonusCoins ?? 0;

    if (profile.lastLoginDate !== today) {
      updatedProfile = {
        ...profile,
        lastLoginDate: today,
        lastActiveTimestamp: now,
      };
      await adapter.saveProfile(updatedProfile);
    }

    soundEngine.setEnabled(updatedProfile.settings.soundEnabled);

    const factStats = computeAllFactStats(attempts, {
      rollingWindowSize: updatedProfile.settings.rollingWindowSize,
      fluencyThresholdMs: updatedProfile.settings.fluencyThresholdMs,
      everFluentMap,
    });

    dispatch({
      type: 'INIT_LOADED',
      profile: updatedProfile,
      attempts,
      sessions,
      everFluentMap,
      factStats,
      dailyBonusCoins,
    });
  }, [adapter]);

  useEffect(() => {
    loadAllFromStorage();
  }, [loadAllFromStorage]);

  // Sync browser history (Back / Forward buttons on mobile & desktop)
  useEffect(() => {
    if (typeof window === 'undefined' || !state.profile?.onboardingCompleted) return;
    const initial = parseRouteFromPath(window.location.pathname);
    const isKnownSubpath =
      initial.shopOpen ||
      initial.screen !== 'sanctuary' ||
      window.location.pathname === '/sanctuary';
    const targetPath = isKnownSubpath ? window.location.pathname : '/sanctuary';
    if (!window.history.state || window.history.state.screen !== initial.screen) {
      window.history.replaceState(
        {
          ...(window.history.state ?? {}),
          screen: initial.screen,
          shopOpen: initial.shopOpen,
        },
        '',
        targetPath
      );
      dispatch({ type: 'SYNC_HISTORY', screen: initial.screen, shopOpen: initial.shopOpen });
    }
    const onPopState = (e: PopStateEvent) => {
      if (e.state?.screen) {
        dispatch({
          type: 'SYNC_HISTORY',
          screen: e.state.screen as AppScreen,
          shopOpen: Boolean(e.state.shopOpen),
        });
      } else {
        const parsed = parseRouteFromPath(window.location.pathname);
        dispatch({ type: 'SYNC_HISTORY', screen: parsed.screen, shopOpen: parsed.shopOpen });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [state.profile?.onboardingCompleted]);

  const persistProfile = useCallback(
    async (next: LearnerProfile) => {
      profileRef.current = next;
      await adapter.saveProfile(next);
      dispatch({ type: 'SET_PROFILE', profile: next });
    },
    [adapter]
  );

  const setParentUnlocked = useCallback((unlocked: boolean) => {
    dispatch({ type: 'SET_PARENT_UNLOCKED', unlocked });
  }, []);

  const navigate = useCallback((screen: AppScreen) => {
    if (typeof window !== 'undefined') {
      const current = window.history.state;
      if (current?.screen !== screen || current?.shopOpen) {
        window.history.pushState({ screen, shopOpen: false }, '', SCREEN_PATHS[screen]);
      }
    }
    dispatch({ type: 'NAVIGATE', screen });
  }, []);

  const setShopOpen = useCallback(
    (open: boolean, tab?: ShopTab) => {
      if (typeof window !== 'undefined') {
        if (open) {
          window.history.pushState(
            { screen: state.activeScreen, shopOpen: true },
            '',
            '/shop'
          );
        } else if (window.history.state?.shopOpen) {
          window.history.back();
          return;
        }
      }
      dispatch({ type: 'SET_SHOP_OPEN', open, tab });
    },
    [state.activeScreen]
  );

  const setShopTab = useCallback((tab: ShopTab) => {
    dispatch({ type: 'SET_SHOP_TAB', tab });
  }, []);

  const dismissDailyBonus = useCallback(() => {
    const current = profileRef.current;
    const pending = current?.pendingDailyBonusCoins ?? 0;
    if (current && pending > 0) {
      soundEngine.playPurchase();
      void persistProfile({
        ...current,
        coins: current.coins + pending,
        lifetimeCoinsEarned: current.lifetimeCoinsEarned + pending,
        pendingDailyBonusCoins: 0,
      });
    }
    dispatch({ type: 'DISMISS_DAILY_BONUS' });
  }, [persistProfile]);

  const completeOnboarding = useCallback(
    async (params: {
      speciesId: SpeciesId;
      petName: string;
      firstQuestName?: string;
      firstQuestConfig?: CustomPracticeConfig | null;
      firstQuests?: Array<{ name: string; config: CustomPracticeConfig }>;
      parentPin?: string | null;
      accentColor?: AccentColor;
    }) => {
      const now = systemClock.nowMs();
      const today = systemClock.todayDateString();
      const base = createDefaultProfile(today, now, params.speciesId, params.petName);
      const savedPresets: SavedCustomPreset[] =
        params.firstQuests && params.firstQuests.length > 0
          ? params.firstQuests.map((q, idx) => ({
              id: `quest-${now}-${idx}`,
              name: q.name.slice(0, 60),
              createdAt: now + idx,
              config: q.config,
            }))
          : params.firstQuestConfig
          ? [
              {
                id: `quest-${now}`,
                name: (params.firstQuestName ?? 'First Maths').slice(0, 60),
                createdAt: now,
                config: params.firstQuestConfig,
              },
            ]
          : [];
      const completed: LearnerProfile = {
        ...base,
        settings: {
          ...base.settings,
          theme: state.profile?.settings.theme ?? 'dark',
          accentColor: params.accentColor ?? state.profile?.settings.accentColor ?? 'orange',
          parentPin: params.parentPin ?? base.settings.parentPin,
        },
        savedCustomPresets: savedPresets,
        onboardingCompleted: true,
        lastActiveTimestamp: now,
      };
      await persistProfile(completed);
      if (typeof window !== 'undefined') {
        window.history.replaceState({ screen: 'sanctuary', shopOpen: false }, '', '/sanctuary');
      }
      dispatch({ type: 'NAVIGATE', screen: 'sanctuary' });
    },
    [persistProfile, state.profile?.settings.accentColor, state.profile?.settings.theme]
  );

  const startQuest = useCallback(
    (config: CustomPracticeConfig, label: string, presetId?: string) => {
      if (typeof window !== 'undefined') {
        window.history.pushState(
          { screen: 'active_practice', shopOpen: false },
          '',
          '/play'
        );
      }
      dispatch({ type: 'START_QUEST', config, label, presetId });
    },
    []
  );

  const finishPracticeSession = useCallback(
    async (params: {
      sessionAttempts: AttemptRecord[];
      session: PracticeSession;
      newlyEarnedRelics: string[];
      newlyFluentKeys: string[];
      upgradedFactKeys: string[];
      coinsBreakdown: SessionSummaryData['coinsBreakdown'];
    }) => {
      if (!state.profile) return;

      for (const att of params.sessionAttempts) {
        await adapter.recordAttempt(att);
      }
      await adapter.recordSession(params.session);

      const nextEverFluent = { ...state.everFluentMap };
      for (const key of params.newlyFluentKeys) {
        if (!nextEverFluent[key]) {
          nextEverFluent[key] = true;
          const [a, b] = key.split('x').map(Number);
          await adapter.markFactEverFluent(a, b);
        }
      }

      const activePet = state.profile.pets[state.profile.activePetId];
      const prevVariants = getUnlockedPetVariants({
        factStats: state.factStats,
        attempts: state.attempts,
        earnedRelics: state.profile.earnedRelics,
        pet: activePet,
      }).unlocked;

      const activeBoost = activePet.wellFedBoost;
      const wellFedBonus =
        activeBoost &&
        activeBoost.questsRemaining > 0 &&
        params.session.completionBonus > 0 &&
        params.session.totalQuestions > 0
          ? params.session.totalQuestions >= 5
            ? activeBoost.bonusPerQuest
            : Math.max(
                1,
                Math.round(activeBoost.bonusPerQuest * (params.session.totalQuestions / 5))
              )
          : 0;
      const nextWellFedBoost =
        activeBoost && wellFedBonus > 0
          ? activeBoost.questsRemaining > 1
            ? { ...activeBoost, questsRemaining: activeBoost.questsRemaining - 1 }
            : undefined
          : activeBoost;

      const allAttempts = [...state.attempts, ...params.sessionAttempts];
      const allSessions = [...state.sessions, params.session];
      const totalEarned =
        params.session.coinsEarned + params.session.completionBonus + wellFedBonus;
      const updatedQuestionsWithPet =
        activePet.totalQuestionsWithPet + params.session.totalQuestions;
      const newBondLevel = getBondLevelForQuestions(updatedQuestionsWithPet);
      const prevHatchQuests = activePet.hatchQuestsCompleted ?? 3;
      const nextHatchQuests =
        params.session.totalQuestions > 0 && prevHatchQuests < 3
          ? Math.min(3, prevHatchQuests + 1)
          : prevHatchQuests;
      const updatedPet = {
        ...activePet,
        totalQuestionsWithPet: updatedQuestionsWithPet,
        bondLevel: newBondLevel,
        hatchQuestsCompleted: nextHatchQuests,
        wellFedBoost: nextWellFedBoost,
      };

      const mergedRelics = Array.from(
        new Set([...state.profile.earnedRelics, ...params.newlyEarnedRelics])
      );

      const factStats = computeAllFactStats(allAttempts, {
        rollingWindowSize: state.profile.settings.rollingWindowSize,
        fluencyThresholdMs: state.profile.settings.fluencyThresholdMs,
        everFluentMap: nextEverFluent,
      });

      const nextVariants = getUnlockedPetVariants({
        factStats,
        attempts: allAttempts,
        earnedRelics: mergedRelics,
        pet: updatedPet,
      }).unlocked;

      const newlyUnlockedVariants: PetVariant[] = PET_VARIANTS.filter(
        (v) => v.id !== 'base' && !prevVariants[v.id] && nextVariants[v.id]
      ).map((v) => v.id);

      const today = systemClock.todayDateString();
      const petWasAlreadyHatched = prevHatchQuests >= 3;
      const lastChestDate = state.profile.lastDailyChestDate;
      let earnedDailyChestCoins = 0;
      let nextDailyStreak = state.profile.dailyBonusStreak ?? 0;
      let nextLastDailyChestDate = lastChestDate;

      if (
        state.profile.onboardingCompleted &&
        petWasAlreadyHatched &&
        params.session.totalQuestions > 0 &&
        lastChestDate !== today
      ) {
        const streakResult = calculateDailyStreakBonus({
          lastLoginDate: lastChestDate || '1970-01-01',
          todayDate: today,
          currentStreak: state.profile.dailyBonusStreak ?? 0,
        });
        if (streakResult.coins > 0) {
          earnedDailyChestCoins = streakResult.coins;
          nextDailyStreak = streakResult.nextStreak;
          nextLastDailyChestDate = today;
        }
      }

      const nextPendingDaily =
        earnedDailyChestCoins > 0
          ? earnedDailyChestCoins
          : state.profile.pendingDailyBonusCoins;

      const nextProfile: LearnerProfile = {
        ...state.profile,
        coins: state.profile.coins + totalEarned,
        lifetimeCoinsEarned: state.profile.lifetimeCoinsEarned + totalEarned,
        earnedRelics: mergedRelics,
        unlockedElementalVariants: Array.from(
          new Set([...(state.profile.unlockedElementalVariants ?? []), ...newlyUnlockedVariants])
        ),
        pets: {
          ...state.profile.pets,
          [state.profile.activePetId]: updatedPet,
        },
        pendingDailyBonusCoins: nextPendingDaily,
        dailyBonusStreak: nextDailyStreak,
        lastDailyChestDate: nextLastDailyChestDate,
        lastActiveTimestamp: systemClock.nowMs(),
      };

      await adapter.saveProfile(nextProfile);

      if (typeof window !== 'undefined') {
        window.history.replaceState(
          { screen: 'session_summary', shopOpen: false },
          '',
          '/summary'
        );
      }

      dispatch({
        type: 'SESSION_FINISHED',
        profile: nextProfile,
        attempts: allAttempts,
        sessions: allSessions,
        everFluentMap: nextEverFluent,
        factStats,
        justHatchedPetId:
          prevHatchQuests < 3 && nextHatchQuests === 3
            ? state.profile.activePetId
            : null,
        justUnlockedVariants: newlyUnlockedVariants,
        dailyBonusCoins: nextPendingDaily ?? 0,
        summary: {
          session: params.session,
          questLabel: state.activeQuestLabel,
          newlyEarnedRelics: params.newlyEarnedRelics,
          newlyUnlockedVariants,
          earnedDailyKey: earnedDailyChestCoins > 0,
          upgradedFactKeys: params.upgradedFactKeys,
          coinsBreakdown: {
            ...params.coinsBreakdown,
            wellFedBonus,
          },
        },
      });
    },
    [adapter, state.activeQuestLabel, state.attempts, state.everFluentMap, state.factStats, state.profile, state.sessions]
  );

  const saveCustomPreset = useCallback(
    async (name: string, config: CustomPracticeConfig, existingId?: string): Promise<boolean> => {
      const currentProfile = profileRef.current;
      if (!currentProfile) return false;
      const cleanName = name.trim().slice(0, 60) || 'My Quest';
      const existing = currentProfile.savedCustomPresets;

      const duplicate = existing.some(
        (p) => p.id !== existingId && p.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) return false;

      let nextPresets: SavedCustomPreset[];
      if (existingId) {
        nextPresets = existing.map((p) =>
          p.id === existingId ? { ...p, name: cleanName, config } : p
        );
      } else {
        const suffix = Math.random().toString(36).slice(2, 6);
        nextPresets = [
          ...existing,
          {
            id: `quest-${systemClock.nowMs()}-${suffix}`,
            name: cleanName,
            createdAt: systemClock.nowMs(),
            config,
          },
        ];
      }

      await persistProfile({ ...currentProfile, savedCustomPresets: nextPresets });
      return true;
    },
    [persistProfile]
  );

  const deleteCustomPreset = useCallback(
    async (id: string) => {
      if (!state.profile) return;
      const nextPresets = state.profile.savedCustomPresets.filter((p) => p.id !== id);
      await persistProfile({ ...state.profile, savedCustomPresets: nextPresets });
    },
    [persistProfile, state.profile]
  );

  const switchActivePen = useCallback(
    async (penId: PenId) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const speciesId = PENS[penId].speciesId;
      await persistProfile({
        ...state.profile,
        activePenId: penId,
        activePetId: speciesId,
      });
    },
    [persistProfile, state.profile]
  );

  const buyShopItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      if (!state.profile) return false;
      const item = SHOP_ITEMS_BY_ID[itemId];
      if (!item || item.slot === 'pen_unlock') return false;
      if (item.slot === 'sky_backdrop' && item.tier === 1) return false;

      const activePen = state.profile.pens[state.profile.activePenId];
      const isTreat = isConsumableTreat(itemId);
      const penOwned = activePen.ownedItems ?? [];

      if (!isTreat && penOwned.includes(itemId)) return true;
      if (state.profile.coins < item.price) return false;

      if (isTreat) {
        const prevInv = activePen.treatInventory ?? {};
        const nextInv = {
          ...prevInv,
          [itemId]: (prevInv[itemId] ?? 0) + 1,
        };
        const nextProfile: LearnerProfile = {
          ...state.profile,
          coins: state.profile.coins - item.price,
          pens: {
            ...state.profile.pens,
            [state.profile.activePenId]: {
              ...activePen,
              treatInventory: nextInv,
            },
          },
        };
        await persistProfile(nextProfile);
        soundEngine.playPurchase();
        return true;
      }

      const nextEquipped = activePen.equippedSlots;

      const hotspotCount = Object.values(nextEquipped.placedHotspots ?? {}).filter(Boolean).length;
      const decorCount = (nextEquipped.placedDecor ?? []).length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;

      const nextProfile: LearnerProfile = {
        ...state.profile,
        coins: state.profile.coins - item.price,
        pens: {
          ...state.profile.pens,
          [state.profile.activePenId]: {
            ...activePen,
            ownedItems: [...penOwned, itemId],
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
      };
      await persistProfile(nextProfile);
      soundEngine.playPurchase();
      return true;
    },
    [persistProfile, state.profile]
  );

  const equipShopItem = useCallback(
    async (penId: PenId, slot: keyof EquippedSlots, itemId: string | undefined) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const nextEquipped: EquippedSlots = { ...pen.equippedSlots };
      if (
        slot !== 'placedHotspots' &&
        slot !== 'placedHotspotsFlipped' &&
        slot !== 'placedDecor'
      ) {
        if (itemId) {
          nextEquipped[slot] = itemId;
        } else {
          delete nextEquipped[slot];
        }
      }
      const hotspotCount = Object.values(nextEquipped.placedHotspots ?? {}).filter(Boolean).length;
      const decorCount = (nextEquipped.placedDecor ?? []).length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const placeHotspotItem = useCallback(
    async (penId: PenId, hotspotId: HotspotId, itemId: string | undefined) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const nextHotspots = { ...(pen.equippedSlots.placedHotspots ?? {}) };
      if (itemId) {
        (Object.keys(nextHotspots) as HotspotId[]).forEach((key) => {
          if (nextHotspots[key] === itemId) {
            delete nextHotspots[key];
          }
        });
        nextHotspots[hotspotId] = itemId;
      } else {
        delete nextHotspots[hotspotId];
      }
      const nextEquipped: EquippedSlots = {
        ...pen.equippedSlots,
        placedHotspots: nextHotspots,
      };
      const hotspotCount = Object.values(nextHotspots).filter(Boolean).length;
      const decorCount = (nextEquipped.placedDecor ?? []).length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const setPlacedHotspots = useCallback(
    async (
      penId: PenId,
      placedHotspots: Partial<Record<HotspotId, string>>,
      placedHotspotsFlipped?: Partial<Record<HotspotId, boolean>>
    ) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const cleaned: Partial<Record<HotspotId, string>> = {};
      const cleanedFlipped: Partial<Record<HotspotId, boolean>> = {};
      (Object.entries(placedHotspots) as Array<[HotspotId, string | undefined]>).forEach(
        ([k, v]) => {
          if (v) {
            cleaned[k] = v;
            if (placedHotspotsFlipped?.[k]) {
              cleanedFlipped[k] = true;
            }
          }
        }
      );
      const nextEquipped: EquippedSlots = {
        ...pen.equippedSlots,
        placedHotspots: cleaned,
        placedHotspotsFlipped: cleanedFlipped,
      };
      delete nextEquipped.interactive_toy;
      delete nextEquipped.foreground_prop;
      const hotspotCount = Object.keys(cleaned).length;
      const decorCount = (nextEquipped.placedDecor ?? []).length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const setPlacedDecor = useCallback(
    async (penId: PenId, placedDecor: PlacedDecorItem[]) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      // Also strip any legacy floor_rug or standing-decor hotspot entries so they don't duplicate
      const nextHotspots = { ...(pen.equippedSlots.placedHotspots ?? {}) };
      const nextFlipped = { ...(pen.equippedSlots.placedHotspotsFlipped ?? {}) };
      (['left_front', 'left_mid', 'left_back', 'right_back', 'right_mid', 'right_front', 'floor_rug'] as HotspotId[]).forEach(
        (hid) => {
          const itemId = nextHotspots[hid];
          const slot = itemId ? SHOP_ITEMS_BY_ID[itemId]?.slot : undefined;
          if (slot === 'standing_decor' || slot === 'floor_rug') {
            delete nextHotspots[hid];
            delete nextFlipped[hid];
          }
        }
      );
      const nextEquipped: EquippedSlots = {
        ...pen.equippedSlots,
        placedHotspots: nextHotspots,
        placedHotspotsFlipped: nextFlipped,
        placedDecor,
      };
      const hotspotCount = Object.values(nextHotspots).filter(Boolean).length;
      const decorCount = placedDecor.length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const consumeTreat = useCallback(
    async (
      penId: PenId,
      treatId: string
    ): Promise<{ isFavourite: boolean; bonusPerQuest: number; questsRemaining: number } | null> => {
      if (!state.profile) return null;
      const pen = state.profile.pens[penId];
      const treatCfg = TREAT_CONFIG_BY_ID[treatId];
      if (!pen?.unlocked || !treatCfg) return null;

      const speciesId = PENS[penId].speciesId;
      const pet = state.profile.pets[speciesId];
      if (!pet) return null;

      const isFavourite = treatCfg.favouriteSpecies === speciesId;
      const questsRemaining = isFavourite ? treatCfg.favouriteQuests : treatCfg.baseQuests;

      if (pet.wellFedBoost && pet.wellFedBoost.questsRemaining >= questsRemaining) {
        return null;
      }

      // Also clear any legacy treat placed on hotspots
      const nextHotspots = { ...(pen.equippedSlots.placedHotspots ?? {}) };
      const nextFlipped = { ...(pen.equippedSlots.placedHotspotsFlipped ?? {}) };
      for (const [hid, itemId] of Object.entries(nextHotspots) as Array<[HotspotId, string | undefined]>) {
        if (itemId && itemId.startsWith('treat_')) {
          delete nextHotspots[hid];
          delete nextFlipped[hid];
        }
      }

      const prevInv = pen.treatInventory ?? {};
      const nextQty = Math.max(0, (prevInv[treatId] ?? 1) - 1);
      const nextInv = { ...prevInv };
      if (nextQty > 0) {
        nextInv[treatId] = nextQty;
      } else {
        delete nextInv[treatId];
      }

      const nextEquipped: EquippedSlots = {
        ...pen.equippedSlots,
        placedHotspots: nextHotspots,
        placedHotspotsFlipped: nextFlipped,
      };
      const hotspotCount = Object.values(nextHotspots).filter(Boolean).length;
      const decorCount = (nextEquipped.placedDecor ?? []).length;
      const slotCount = Object.entries(nextEquipped).filter(
        ([k, v]) =>
          k !== 'placedHotspots' &&
          k !== 'placedHotspotsFlipped' &&
          k !== 'placedDecor' &&
          Boolean(v)
      ).length;

      const nextDiscovered = isFavourite
        ? Array.from(new Set([...(pet.discoveredFavouriteTreats ?? []), treatId]))
        : pet.discoveredFavouriteTreats;

      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            treatInventory: nextInv,
            equippedSlots: nextEquipped,
            cozyLevel: 1 + slotCount + hotspotCount + decorCount,
          },
        },
        pets: {
          ...state.profile.pets,
          [speciesId]: {
            ...pet,
            wellFedBoost: {
              treatId,
              bonusPerQuest: treatCfg.bonusPerQuest,
              questsRemaining,
              isFavourite,
            },
            discoveredFavouriteTreats: nextDiscovered,
          },
        },
      });

      return {
        isFavourite,
        bonusPerQuest: treatCfg.bonusPerQuest,
        questsRemaining,
      };
    },
    [persistProfile, state.profile]
  );

  const setToyPosition = useCallback(
    async (penId: PenId, itemId: string, x: number, y: number, rotation?: number) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const prev = pen.activeToys ?? [];
      const next = [...prev.filter((t) => t.itemId !== itemId), { itemId, x, y, rotation }];
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            activeToys: next,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const putToyAway = useCallback(
    async (penId: PenId, itemId: string) => {
      if (!state.profile) return;
      const pen = state.profile.pens[penId];
      if (!pen?.unlocked) return;
      const prev = pen.activeToys ?? [];
      const next = prev.filter((t) => t.itemId !== itemId);
      await persistProfile({
        ...state.profile,
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...pen,
            activeToys: next,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const unlockPen = useCallback(
    async (penId: PenId, customName: string): Promise<boolean> => {
      if (!state.profile) return false;
      if (state.profile.pens[penId]?.unlocked) return true;
      const prices = getLockedPenUnlockPrices(state.profile.pens);
      const price = prices[penId];
      if (state.profile.coins < price) return false;

      const speciesId = PENS[penId].speciesId;
      const now = systemClock.nowMs();
      const defaultBg = getDefaultPenBackgroundId(penId);
      const existingPen = state.profile.pens[penId];
      const nextProfile: LearnerProfile = {
        ...state.profile,
        coins: state.profile.coins - price,
        activePenId: penId,
        activePetId: speciesId,
        unlockedItems: Array.from(new Set([...state.profile.unlockedItems, defaultBg])),
        pens: {
          ...state.profile.pens,
          [penId]: {
            ...existingPen,
            unlocked: true,
            equippedSlots: {
              ...existingPen.equippedSlots,
              sky_backdrop: defaultBg,
            },
          },
        },
        pets: {
          ...state.profile.pets,
          [speciesId]: {
            ...state.profile.pets[speciesId],
            customName: customName.trim().slice(0, 16) || state.profile.pets[speciesId].customName,
            adoptedAtTimestamp: now,
            hatchQuestsCompleted: 0,
            activeVariant: 'base',
          },
        },
      };
      await persistProfile(nextProfile);
      soundEngine.playCelebration();
      return true;
    },
    [persistProfile, state.profile]
  );

  const setPetVariant = useCallback(
    async (speciesId: SpeciesId, variant: PetVariant) => {
      if (!state.profile) return;
      const pet = state.profile.pets[speciesId];
      if (!pet) return;
      await persistProfile({
        ...state.profile,
        pets: {
          ...state.profile.pets,
          [speciesId]: {
            ...pet,
            activeVariant: variant,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const unlockPetVariant = useCallback(
    async (speciesId: SpeciesId, variant: PetVariant) => {
      if (!state.profile) return;
      const pet = state.profile.pets[speciesId];
      if (!pet) return;
      const existing = state.profile.unlockedElementalVariants ?? [];
      await persistProfile({
        ...state.profile,
        unlockedElementalVariants: Array.from(new Set([...existing, variant])),
        pets: {
          ...state.profile.pets,
          [speciesId]: {
            ...pet,
            activeVariant: variant,
          },
        },
      });
    },
    [persistProfile, state.profile]
  );

  const clearJustHatched = useCallback(() => {
    dispatch({ type: 'CLEAR_JUST_HATCHED' });
  }, []);

  const clearJustUnlockedVariants = useCallback(() => {
    dispatch({ type: 'CLEAR_JUST_UNLOCKED_VARIANTS' });
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<LearnerSettings>) => {
      if (!state.profile) return;
      const nextSettings: LearnerSettings = {
        ...state.profile.settings,
        ...partial,
      };
      soundEngine.setEnabled(nextSettings.soundEnabled);
      await persistProfile({ ...state.profile, settings: nextSettings });
    },
    [persistProfile, state.profile]
  );

  const exportDataJson = useCallback(() => adapter.exportJson(), [adapter]);

  const importDataJson = useCallback(
    async (json: string) => {
      await adapter.importJson(json);
      await loadAllFromStorage();
    },
    [adapter, loadAllFromStorage]
  );

  const resetAllData = useCallback(async () => {
    await adapter.resetAllData();
    await loadAllFromStorage();
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        { screen: 'sanctuary', shopOpen: false, onboardingStep: 1 },
        '',
        '/onboarding/1'
      );
    }
    dispatch({ type: 'NAVIGATE', screen: 'sanctuary' });
  }, [adapter, loadAllFromStorage]);

  const setDebugCoins = useCallback(
    async (amount: number) => {
      const isDev = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV;
      if (!isDev || !state.profile) return;
      const nextCoins = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0;
      const diff = nextCoins - state.profile.coins;
      const nextProfile: LearnerProfile = {
        ...state.profile,
        coins: nextCoins,
        lifetimeCoinsEarned:
          diff > 0
            ? state.profile.lifetimeCoinsEarned + diff
            : state.profile.lifetimeCoinsEarned,
      };
      await persistProfile(nextProfile);
    },
    [persistProfile, state.profile]
  );

  const triggerDebugDailyBonus = useCallback(async () => {
    const isDev = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV;
    if (!isDev || !state.profile) return;
    const nextStreak = Math.min(7, (state.profile.dailyBonusStreak ?? 0) + 1);
    const rewards = [15, 20, 25, 30, 40, 50, 60];
    const bonus = rewards[nextStreak - 1] ?? 15;
    const nextProfile: LearnerProfile = {
      ...state.profile,
      pendingDailyBonusCoins: bonus,
      dailyBonusStreak: nextStreak,
    };
    await adapter.saveProfile(nextProfile);
    dispatch({
      type: 'TRIGGER_DEBUG_DAILY_BONUS',
      profile: nextProfile,
      dailyBonusCoins: bonus,
    });
  }, [adapter, state.profile]);

  const value = useMemo(
    () => ({
      state,
      navigate,
      setParentUnlocked,
      setShopOpen,
      setShopTab,
      dismissDailyBonus,
      completeOnboarding,
      startQuest,
      finishPracticeSession,
      saveCustomPreset,
      deleteCustomPreset,
      switchActivePen,
      buyShopItem,
      equipShopItem,
      placeHotspotItem,
      setPlacedHotspots,
      setPlacedDecor,
      consumeTreat,
      setToyPosition,
      putToyAway,
      unlockPen,
      setPetVariant,
      unlockPetVariant,
      clearJustHatched,
      clearJustUnlockedVariants,
      updateSettings,
      exportDataJson,
      importDataJson,
      resetAllData,
      setDebugCoins,
      triggerDebugDailyBonus,
    }),
    [
      state,
      navigate,
      setParentUnlocked,
      setShopOpen,
      setShopTab,
      dismissDailyBonus,
      completeOnboarding,
      startQuest,
      finishPracticeSession,
      saveCustomPreset,
      deleteCustomPreset,
      switchActivePen,
      buyShopItem,
      equipShopItem,
      placeHotspotItem,
      setPlacedHotspots,
      setPlacedDecor,
      consumeTreat,
      setToyPosition,
      putToyAway,
      unlockPen,
      setPetVariant,
      unlockPetVariant,
      clearJustHatched,
      clearJustUnlockedVariants,
      updateSettings,
      exportDataJson,
      importDataJson,
      resetAllData,
      setDebugCoins,
      triggerDebugDailyBonus,
    ]
  );

  return <SanctuaryContext.Provider value={value}>{children}</SanctuaryContext.Provider>;
};
