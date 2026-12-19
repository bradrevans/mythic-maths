import { OwnedPen, PenId, SpeciesId } from '../engine/types';

export interface PenDefinition {
  penId: PenId;
  displayName: string;
  speciesId: SpeciesId;
  description: string;
  themeGradient: string;
}

export const PENS: Record<PenId, PenDefinition> = {
  ember_nest: {
    penId: 'ember_nest',
    displayName: 'Ember Nest',
    speciesId: 'dragon',
    description: 'Warm volcanic shelf glowing with amber hearthlight.',
    themeGradient: 'from-orange-100 via-amber-50 to-rose-100',
  },
  windspire_roost: {
    penId: 'windspire_roost',
    displayName: 'Windspire Roost',
    speciesId: 'gryphon',
    description: 'Breezy mountain ledge overlooking sunlit clouds.',
    themeGradient: 'from-sky-100 via-teal-50 to-amber-50',
  },
  starlight_glade: {
    penId: 'starlight_glade',
    displayName: 'Starlight Glade',
    speciesId: 'unicorn',
    description: 'Mossy twilight clearing dusted with starlight.',
    themeGradient: 'from-violet-100 via-indigo-50 to-emerald-50',
  },
};

export const PEN_LIST: PenDefinition[] = [
  PENS.ember_nest,
  PENS.windspire_roost,
  PENS.starlight_glade,
];

/**
 * All locked pens cost 1,500 coins uniformly (your first starter pen is free at onboarding).
 */
export const PEN_UNLOCK_PRICE = 1500;

export function getLockedPenUnlockPrices(pens: Record<PenId, OwnedPen>): Record<PenId, number> {
  return {
    ember_nest: pens.ember_nest?.unlocked ? 0 : PEN_UNLOCK_PRICE,
    windspire_roost: pens.windspire_roost?.unlocked ? 0 : PEN_UNLOCK_PRICE,
    starlight_glade: pens.starlight_glade?.unlocked ? 0 : PEN_UNLOCK_PRICE,
  };
}
