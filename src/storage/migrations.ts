import { getDefaultPenBackgroundId } from '../data/shopCatalog';
import {
  DEFAULT_ADD_SUB_BAND_FLUENCY_MS,
  DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS,
  DEFAULT_FLUENCY_THRESHOLD_MS,
  DEFAULT_ROLLING_WINDOW_SIZE,
  LearnerProfile,
  PenId,
  SpeciesId,
} from '../engine/types';

export const CURRENT_SCHEMA_VERSION = 1;

export function getSystemDefaultTheme(): 'light' | 'dark' {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function createDefaultProfile(
  todayDate: string,
  nowMs: number,
  starterSpecies: SpeciesId = 'dragon',
  starterPetName = 'Spark'
): LearnerProfile {
  const starterPen: PenId =
    starterSpecies === 'dragon'
      ? 'ember_nest'
      : starterSpecies === 'gryphon'
      ? 'windspire_roost'
      : starterSpecies === 'unicorn'
      ? 'starlight_glade'
      : 'phoenix_sanctum';

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profileId: `learner-${nowMs}`,
    coins: 0,
    lifetimeCoinsEarned: 0,
    activePetId: starterSpecies,
    activePenId: starterPen,
    pets: {
      dragon: {
        speciesId: 'dragon',
        displayName: 'Ember Dragon',
        customName: starterSpecies === 'dragon' ? starterPetName : 'Spark',
        bondLevel: 1,
        totalQuestionsWithPet: 0,
        adoptedAtTimestamp: starterSpecies === 'dragon' ? nowMs : 0,
        hatchQuestsCompleted: 0,
        activeVariant: 'base',
      },
      gryphon: {
        speciesId: 'gryphon',
        displayName: 'Breeze Gryphon',
        customName: starterSpecies === 'gryphon' ? starterPetName : 'Gust',
        bondLevel: 1,
        totalQuestionsWithPet: 0,
        adoptedAtTimestamp: starterSpecies === 'gryphon' ? nowMs : 0,
        hatchQuestsCompleted: 0,
        activeVariant: 'base',
      },
      unicorn: {
        speciesId: 'unicorn',
        displayName: 'Starlight Unicorn',
        customName: starterSpecies === 'unicorn' ? starterPetName : 'Luma',
        bondLevel: 1,
        totalQuestionsWithPet: 0,
        adoptedAtTimestamp: starterSpecies === 'unicorn' ? nowMs : 0,
        hatchQuestsCompleted: 0,
        activeVariant: 'base',
      },
      phoenix: {
        speciesId: 'phoenix',
        displayName: 'Solar Phoenix',
        customName: starterSpecies === 'phoenix' ? starterPetName : 'Blaze',
        bondLevel: 1,
        totalQuestionsWithPet: 0,
        adoptedAtTimestamp: starterSpecies === 'phoenix' ? nowMs : 0,
        hatchQuestsCompleted: 0,
        activeVariant: 'base',
      },
    },
    pens: {
      ember_nest: {
        penId: 'ember_nest',
        unlocked: starterPen === 'ember_nest',
        equippedSlots: { sky_backdrop: getDefaultPenBackgroundId('ember_nest') },
        cozyLevel: 1,
      },
      windspire_roost: {
        penId: 'windspire_roost',
        unlocked: starterPen === 'windspire_roost',
        equippedSlots: { sky_backdrop: getDefaultPenBackgroundId('windspire_roost') },
        cozyLevel: 1,
      },
      starlight_glade: {
        penId: 'starlight_glade',
        unlocked: starterPen === 'starlight_glade',
        equippedSlots: { sky_backdrop: getDefaultPenBackgroundId('starlight_glade') },
        cozyLevel: 1,
      },
      phoenix_sanctum: {
        penId: 'phoenix_sanctum',
        unlocked: starterPen === 'phoenix_sanctum',
        equippedSlots: { sky_backdrop: getDefaultPenBackgroundId('phoenix_sanctum') },
        cozyLevel: 1,
      },
    },
    unlockedItems: [],
    unlockedElementalVariants: [],
    earnedRelics: [],
    savedCustomPresets: [],
    settings: {
      soundEnabled: true,
      reducedMotion: false,
      autoSubmitOnMatch: false,
      fluencyThresholdMs: DEFAULT_FLUENCY_THRESHOLD_MS,
      addSubFluencyThresholdMs: DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS,
      addSubBandFluencyMs: { ...DEFAULT_ADD_SUB_BAND_FLUENCY_MS },
      rollingWindowSize: DEFAULT_ROLLING_WINDOW_SIZE,
      lockCustomSetupBehindGate: true,
      showTemplatesOnPracticeHub: false,
      parentPin: null,
      theme: 'dark',
      accentColor: 'orange',
    },
    lastLoginDate: todayDate,
    lastActiveTimestamp: nowMs,
    pendingDailyBonusCoins: 0,
    onboardingCompleted: false,
  };
}

function cleanLegacyEquippedSlots(
  slots: LearnerProfile['pens']['ember_nest']['equippedSlots']
): LearnerProfile['pens']['ember_nest']['equippedSlots'] {
  const next = { ...slots };
  delete next.interactive_toy;
  if (next.placedHotspots) {
    const cleanedHotspots = { ...next.placedHotspots };
    const cleanedFlipped = next.placedHotspotsFlipped
      ? { ...next.placedHotspotsFlipped }
      : undefined;
    for (const [hid, itemId] of Object.entries(cleanedHotspots)) {
      if (itemId && (itemId.startsWith('toy_') || itemId.startsWith('treat_'))) {
        delete cleanedHotspots[hid as keyof typeof cleanedHotspots];
        if (cleanedFlipped) {
          delete cleanedFlipped[hid as keyof typeof cleanedFlipped];
        }
      }
    }
    next.placedHotspots = cleanedHotspots;
    if (cleanedFlipped) {
      next.placedHotspotsFlipped = cleanedFlipped;
    }
  }
  return next;
}

/**
 * Safely migrates a parsed profile object from older or partial schemas to schemaVersion 1.
 */
export function migrateProfile(
  raw: unknown,
  todayDate: string,
  nowMs: number
): LearnerProfile {
  const base = createDefaultProfile(todayDate, nowMs);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const candidate = raw as Partial<LearnerProfile>;

  const merged: LearnerProfile = {
    ...base,
    ...candidate,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    coins: typeof candidate.coins === 'number' && candidate.coins >= 0 ? candidate.coins : 0,
    lifetimeCoinsEarned:
      typeof candidate.lifetimeCoinsEarned === 'number' && candidate.lifetimeCoinsEarned >= 0
        ? candidate.lifetimeCoinsEarned
        : 0,
    pets: {
      dragon: {
        ...base.pets.dragon,
        ...(candidate.pets?.dragon ?? {}),
        hatchQuestsCompleted:
          candidate.pets?.dragon?.hatchQuestsCompleted ??
          (candidate.onboardingCompleted ? 3 : 0),
      },
      gryphon: {
        ...base.pets.gryphon,
        ...(candidate.pets?.gryphon ?? {}),
        hatchQuestsCompleted:
          candidate.pets?.gryphon?.hatchQuestsCompleted ??
          (candidate.onboardingCompleted ? 3 : 0),
      },
      unicorn: {
        ...base.pets.unicorn,
        ...(candidate.pets?.unicorn ?? {}),
        hatchQuestsCompleted:
          candidate.pets?.unicorn?.hatchQuestsCompleted ??
          (candidate.onboardingCompleted ? 3 : 0),
      },
      phoenix: {
        ...base.pets.phoenix,
        ...(candidate.pets?.phoenix ?? {}),
        hatchQuestsCompleted:
          candidate.pets?.phoenix?.hatchQuestsCompleted ?? 0,
      },
    },
    pens: {
      ember_nest: {
        ...base.pens.ember_nest,
        ...(candidate.pens?.ember_nest ?? {}),
        ownedItems:
          candidate.pens?.ember_nest?.ownedItems ??
          (candidate.pens?.ember_nest?.unlocked ? candidate.unlockedItems ?? [] : []),
        equippedSlots: cleanLegacyEquippedSlots({
          sky_backdrop: getDefaultPenBackgroundId('ember_nest'),
          ...(candidate.pens?.ember_nest?.equippedSlots ?? {}),
        }),
      },
      windspire_roost: {
        ...base.pens.windspire_roost,
        ...(candidate.pens?.windspire_roost ?? {}),
        ownedItems:
          candidate.pens?.windspire_roost?.ownedItems ??
          (candidate.pens?.windspire_roost?.unlocked ? candidate.unlockedItems ?? [] : []),
        equippedSlots: cleanLegacyEquippedSlots({
          sky_backdrop: getDefaultPenBackgroundId('windspire_roost'),
          ...(candidate.pens?.windspire_roost?.equippedSlots ?? {}),
        }),
      },
      starlight_glade: {
        ...base.pens.starlight_glade,
        ...(candidate.pens?.starlight_glade ?? {}),
        ownedItems:
          candidate.pens?.starlight_glade?.ownedItems ??
          (candidate.pens?.starlight_glade?.unlocked ? candidate.unlockedItems ?? [] : []),
        equippedSlots: cleanLegacyEquippedSlots({
          sky_backdrop: getDefaultPenBackgroundId('starlight_glade'),
          ...(candidate.pens?.starlight_glade?.equippedSlots ?? {}),
        }),
      },
      phoenix_sanctum: {
        ...base.pens.phoenix_sanctum,
        ...(candidate.pens?.phoenix_sanctum ?? {}),
        ownedItems:
          candidate.pens?.phoenix_sanctum?.ownedItems ??
          (candidate.pens?.phoenix_sanctum?.unlocked ? candidate.unlockedItems ?? [] : []),
        equippedSlots: cleanLegacyEquippedSlots({
          ...(candidate.pens?.phoenix_sanctum?.equippedSlots ?? {}),
          sky_backdrop:
            !candidate.pens?.phoenix_sanctum?.unlocked ||
            !candidate.pens?.phoenix_sanctum?.equippedSlots?.sky_backdrop
              ? getDefaultPenBackgroundId('phoenix_sanctum')
              : candidate.pens.phoenix_sanctum.equippedSlots.sky_backdrop,
        }),
      },
    },
    unlockedItems: Array.isArray(candidate.unlockedItems)
      ? Array.from(new Set(candidate.unlockedItems))
      : [],
    unlockedElementalVariants: Array.isArray(candidate.unlockedElementalVariants)
      ? Array.from(new Set(candidate.unlockedElementalVariants))
      : [],
    earnedRelics: Array.isArray(candidate.earnedRelics)
      ? Array.from(new Set(candidate.earnedRelics))
      : [],
    savedCustomPresets: Array.isArray(candidate.savedCustomPresets)
      ? candidate.savedCustomPresets
      : [],
    settings: {
      ...base.settings,
      ...(candidate.settings ?? {}),
      lockCustomSetupBehindGate:
        candidate.settings?.lockCustomSetupBehindGate !== undefined
          ? Boolean(candidate.settings.lockCustomSetupBehindGate)
          : true,
      showTemplatesOnPracticeHub:
        candidate.settings?.showTemplatesOnPracticeHub !== undefined
          ? Boolean(candidate.settings.showTemplatesOnPracticeHub)
          : false,
      theme:
        candidate.settings?.theme === 'dark' || candidate.settings?.theme === 'light'
          ? candidate.settings.theme
          : 'dark',
      accentColor: candidate.settings?.accentColor ?? 'orange',
      addSubBandFluencyMs: {
        ...DEFAULT_ADD_SUB_BAND_FLUENCY_MS,
        ...(candidate.settings?.addSubBandFluencyMs ?? {}),
      },
    },
    lastLoginDate:
      typeof candidate.lastLoginDate === 'string' && candidate.lastLoginDate.length > 0
        ? candidate.lastLoginDate
        : todayDate,
    pendingDailyBonusCoins:
      typeof candidate.pendingDailyBonusCoins === 'number' && candidate.pendingDailyBonusCoins > 0
        ? candidate.pendingDailyBonusCoins
        : 0,
    onboardingCompleted: Boolean(candidate.onboardingCompleted),
  };

  return merged;
}
