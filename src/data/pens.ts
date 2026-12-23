import { OwnedPen, PenId, SpeciesId } from '../engine/types';

export interface PenDefinition {
  penId: PenId;
  displayName: string;
  speciesId: SpeciesId;
  description: string;
  themeGradient: string;
  tier: 1 | 2;
  unlockPrice: number;
}

export const PENS: Record<PenId, PenDefinition> = {
  ember_nest: {
    penId: 'ember_nest',
    displayName: 'Ember Dragon',
    speciesId: 'dragon',
    description: 'Warm volcanic shelf glowing with amber hearthlight.',
    themeGradient: 'from-orange-100 via-amber-50 to-rose-100',
    tier: 1,
    unlockPrice: 1000,
  },
  windspire_roost: {
    penId: 'windspire_roost',
    displayName: 'Breeze Gryphon',
    speciesId: 'gryphon',
    description: 'Breezy mountain ledge overlooking sunlit clouds.',
    themeGradient: 'from-sky-100 via-teal-50 to-amber-50',
    tier: 1,
    unlockPrice: 1000,
  },
  starlight_glade: {
    penId: 'starlight_glade',
    displayName: 'Starlight Unicorn',
    speciesId: 'unicorn',
    description: 'Mossy twilight clearing dusted with starlight.',
    themeGradient: 'from-violet-100 via-indigo-50 to-emerald-50',
    tier: 1,
    unlockPrice: 1000,
  },
  phoenix_sanctum: {
    penId: 'phoenix_sanctum',
    displayName: 'Solar Phoenix',
    speciesId: 'phoenix',
    description: 'Sunlit obsidian spire warmed by golden embers.',
    themeGradient: 'from-orange-100 via-yellow-50 to-red-100',
    tier: 2,
    unlockPrice: 1800,
  },
};

export const PEN_LIST: PenDefinition[] = [
  PENS.ember_nest,
  PENS.windspire_roost,
  PENS.starlight_glade,
  PENS.phoenix_sanctum,
];

/**
 * Tier 1 habitats cost 1,000 coins; Tier 2 habitats cost 1,800 coins (starter pen is free at onboarding).
 */
export const PEN_UNLOCK_PRICE = 1000;

export function getLockedPenUnlockPrices(pens: Record<PenId, OwnedPen>): Record<PenId, number> {
  return {
    ember_nest: pens.ember_nest?.unlocked ? 0 : PENS.ember_nest.unlockPrice,
    windspire_roost: pens.windspire_roost?.unlocked ? 0 : PENS.windspire_roost.unlockPrice,
    starlight_glade: pens.starlight_glade?.unlocked ? 0 : PENS.starlight_glade.unlockPrice,
    phoenix_sanctum: pens.phoenix_sanctum?.unlocked ? 0 : PENS.phoenix_sanctum.unlockPrice,
  };
}
