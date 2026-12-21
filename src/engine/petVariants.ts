import {
  AttemptRecord,
  CORE_TABLES,
  FactStatsSummary,
  NUMBER_RANGE_BANDS,
  OwnedPet,
  PetPose,
  PetVariant,
  SpeciesId,
} from './types';
import {
  computeAllDivisionStats,
  computeOperationBandStats,
  getAttemptFactKey,
} from '../engine/mastery';
import {
  aggregateTrophyTiers,
  getBandTrophyTier,
  getDivisionTableTier,
  getTableTrophyTier,
} from '../pen/MasteryRelicShelf';

export interface PetVariantMeta {
  id: PetVariant;
  label: string;
  unlockHint: string;
  dotColor: string;
}

export const CHOICE_ELEMENTAL_VARIANTS: PetVariant[] = [
  'solar',
  'frost',
  'storm',
  'celestial',
];

export const PET_VARIANTS: PetVariantMeta[] = [
  {
    id: 'base',
    label: 'Classic',
    unlockHint: 'Starter look',
    dotColor: '#F59E0B',
  },
  {
    id: 'solar',
    label: 'Solar',
    unlockHint: 'Diamond Trophy choice',
    dotColor: '#EA580C',
  },
  {
    id: 'frost',
    label: 'Frost',
    unlockHint: 'Diamond Trophy choice',
    dotColor: '#0EA5E9',
  },
  {
    id: 'storm',
    label: 'Storm',
    unlockHint: 'Diamond Trophy choice',
    dotColor: '#7C3AED',
  },
  {
    id: 'celestial',
    label: 'Celestial',
    unlockHint: 'Diamond Trophy choice',
    dotColor: '#4338CA',
  },
  {
    id: 'prismatic',
    label: 'Prismatic',
    unlockHint: 'Diamond in all 4 categories',
    dotColor: '#EC4899',
  },
];

export function getUnlockedPetVariants(params: {
  factStats: Record<string, FactStatsSummary>;
  attempts: AttemptRecord[];
  earnedRelics?: string[];
  chosenVariants?: PetVariant[];
}): {
  unlocked: Record<PetVariant, boolean>;
  diamondCount: number;
  availableVariantChoices: number;
} {
  const { factStats, attempts, earnedRelics = [], chosenVariants = [] } = params;
  const attemptedKeys = new Set(attempts.map((a) => getAttemptFactKey(a)));
  const relicSet = new Set(earnedRelics);

  const addStats = computeOperationBandStats(attempts, 'addition');
  const subStats = computeOperationBandStats(attempts, 'subtraction');
  const divStats = computeAllDivisionStats(attempts);

  const addTier = aggregateTrophyTiers(
    NUMBER_RANGE_BANDS.map((band) =>
      getBandTrophyTier(addStats[band], addStats[band]?.totalAttemptsCount ?? 0, band)
    )
  );
  const subTier = aggregateTrophyTiers(
    NUMBER_RANGE_BANDS.map((band) =>
      getBandTrophyTier(subStats[band], subStats[band]?.totalAttemptsCount ?? 0, band)
    )
  );
  const mulTier = aggregateTrophyTiers(
    CORE_TABLES.map((t) => getTableTrophyTier(t, relicSet, factStats, attemptedKeys))
  );
  const divTier = aggregateTrophyTiers(
    CORE_TABLES.map((t) => getDivisionTableTier(t, divStats, attemptedKeys))
  );

  const diamondCount = [addTier, subTier, mulTier, divTier].filter(
    (t) => t === 'diamond'
  ).length;

  const chosenSet = new Set(
    chosenVariants.filter((v) => CHOICE_ELEMENTAL_VARIANTS.includes(v))
  );
  const availableVariantChoices = Math.max(0, diamondCount - chosenSet.size);

  return {
    unlocked: {
      base: true,
      solar: chosenSet.has('solar'),
      frost: chosenSet.has('frost'),
      storm: chosenSet.has('storm'),
      celestial: chosenSet.has('celestial'),
      prismatic: diamondCount === 4,
    },
    diamondCount,
    availableVariantChoices,
  };
}

export function getPetEggStage(pet?: OwnedPet | null): 1 | 2 | 3 | null {
  if (!pet) return null;
  const q = pet.hatchQuestsCompleted ?? 3;
  if (q >= 3) return null;
  return q === 0 ? 1 : 2;
}

export function getPetEggShakeLevel(pet?: OwnedPet | null): 0 | 1 | 2 {
  if (!pet) return 0;
  const q = pet.hatchQuestsCompleted ?? 3;
  if (q === 1) return 1;
  if (q === 2) return 2;
  return 0;
}

export function getPetSpritePath(params: {
  speciesId: SpeciesId;
  variant?: PetVariant;
  pose?: PetPose;
  eggStage?: 1 | 2 | 3 | null;
}): string {
  const { speciesId, variant = 'base', pose = 'idle', eggStage = null } = params;
  if (eggStage) {
    return `/assets/pets/${speciesId}/egg/egg_${speciesId}_${eggStage}.png`;
  }
  if (!variant || variant === 'base') {
    return `/assets/pets/${speciesId}/base/pet_${speciesId}_${pose}.png`;
  }
  return `/assets/pets/${speciesId}/${variant}/pet_${speciesId}_${variant}_${pose}.png`;
}
