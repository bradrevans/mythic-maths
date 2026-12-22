import { PenId, SpeciesId } from '../engine/types';

export interface CreatureDefinition {
  speciesId: SpeciesId;
  displayName: string;
  starterPenId: PenId;
  tagline: string;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  toyReactionStyle: string;
}

export const CREATURES: Record<SpeciesId, CreatureDefinition> = {
  dragon: {
    speciesId: 'dragon',
    displayName: 'Ember Dragon',
    starterPenId: 'ember_nest',
    tagline: 'Cozy volcano hatchling who puffs harmless golden stardust.',
    palette: {
      primary: '#D94E41',
      secondary: '#F4B860',
      accent: '#FFF3DB',
    },
    toyReactionStyle: 'Pounces enthusiastically toward floating sparks and warm cushions.',
  },
  gryphon: {
    speciesId: 'gryphon',
    displayName: 'Breeze Gryphon',
    starterPenId: 'windspire_roost',
    tagline: 'Alert alpine flyer with a musical chirp and fluffy crest.',
    palette: {
      primary: '#C99A4E',
      secondary: '#F7F9FC',
      accent: '#3BA99C',
    },
    toyReactionStyle: 'Swoops onto elevated timber perches and swishes feather wands.',
  },
  unicorn: {
    speciesId: 'unicorn',
    displayName: 'Starlight Unicorn',
    starterPenId: 'starlight_glade',
    tagline: 'Gentle woodland star-trotter with a shimmering pastel mane.',
    palette: {
      primary: '#FAF7FF',
      secondary: '#A78BFA',
      accent: '#FDE68A',
    },
    toyReactionStyle: 'Trots toward radiant crystal clusters and rolls celestial orbs.',
  },
  phoenix: {
    speciesId: 'phoenix',
    displayName: 'Solar Phoenix',
    starterPenId: 'phoenix_sanctum',
    tagline: 'Radiant firebird whose golden feathers shimmer like sunrise.',
    palette: {
      primary: '#F97316',
      secondary: '#FACC15',
      accent: '#FEF3C7',
    },
    toyReactionStyle: 'Flutters over glowing embers and chases floating sunbeams.',
  },
};

export const STARTER_CREATURE_LIST: CreatureDefinition[] = [
  CREATURES.dragon,
  CREATURES.gryphon,
  CREATURES.unicorn,
];

export const CREATURE_LIST: CreatureDefinition[] = [
  CREATURES.dragon,
  CREATURES.gryphon,
  CREATURES.unicorn,
  CREATURES.phoenix,
];
