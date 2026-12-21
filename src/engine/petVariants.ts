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
  getBandTrophyTier,
  getDivisionTableTier,
  getTableTrophyTier,
  TrophyTier,
} from '../pen/MasteryRelicShelf';

export interface PetVariantMeta {
  id: PetVariant;
  label: string;
  requiredPoints: number;
  unlockHint: string;
  dotColor: string;
}

export const TROPHY_TIER_POINTS: Record<TrophyTier, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
  diamond: 5,
};

export const MAX_TROPHY_POINTS = 170;

export const PET_VARIANTS: PetVariantMeta[] = [
  {
    id: 'base',
    label: 'Classic',
    requiredPoints: 0,
    unlockHint: 'Starter look',
    dotColor: '#F59E0B',
  },
  {
    id: 'frost',
    label: 'Frost',
    requiredPoints: 5,
    unlockHint: '5 Trophy Points',
    dotColor: '#0EA5E9',
  },
  {
    id: 'solar',
    label: 'Solar',
    requiredPoints: 20,
    unlockHint: '20 Trophy Points',
    dotColor: '#EA580C',
  },
  {
    id: 'storm',
    label: 'Storm',
    requiredPoints: 50,
    unlockHint: '50 Trophy Points',
    dotColor: '#7C3AED',
  },
  {
    id: 'celestial',
    label: 'Celestial',
    requiredPoints: 100,
    unlockHint: '100 Trophy Points',
    dotColor: '#4338CA',
  },
  {
    id: 'prismatic',
    label: 'Prismatic',
    requiredPoints: 150,
    unlockHint: '150 Trophy Points',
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
  trophyPoints: number;
  nextVariant: PetVariantMeta | null;
} {
  const { factStats, attempts, earnedRelics = [] } = params;
  const attemptedKeys = new Set(attempts.map((a) => getAttemptFactKey(a)));
  const relicSet = new Set(earnedRelics);

  const addStats = computeOperationBandStats(attempts, 'addition');
  const subStats = computeOperationBandStats(attempts, 'subtraction');
  const divStats = computeAllDivisionStats(attempts);

  const attemptCountsByFact: Record<string, number> = {};
  for (const a of attempts) {
    const k = getAttemptFactKey(a);
    attemptCountsByFact[k] = (attemptCountsByFact[k] ?? 0) + 1;
  }

  let trophyPoints = 0;

  for (const band of NUMBER_RANGE_BANDS) {
    const addKey = `add:${band}`;
    trophyPoints +=
      TROPHY_TIER_POINTS[
        getBandTrophyTier(addStats[addKey], attemptCountsByFact[addKey] ?? 0, band)
      ];
    const subKey = `sub:${band}`;
    trophyPoints +=
      TROPHY_TIER_POINTS[
        getBandTrophyTier(subStats[subKey], attemptCountsByFact[subKey] ?? 0, band)
      ];
  }

  for (const t of CORE_TABLES) {
    trophyPoints +=
      TROPHY_TIER_POINTS[getTableTrophyTier(t, relicSet, factStats, attemptedKeys)];
    trophyPoints +=
      TROPHY_TIER_POINTS[getDivisionTableTier(t, divStats, attemptedKeys)];
  }

  const unlocked: Record<PetVariant, boolean> = {
    base: true,
    frost: trophyPoints >= 5,
    solar: trophyPoints >= 20,
    storm: trophyPoints >= 50,
    celestial: trophyPoints >= 100,
    prismatic: trophyPoints >= 150,
  };

  const nextVariant =
    PET_VARIANTS.find((v) => !unlocked[v.id]) ?? null;

  return {
    unlocked,
    trophyPoints,
    nextVariant,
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
