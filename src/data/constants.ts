import { AccentColor, ErrorPattern } from '../engine/types';

export const APP_TITLE = 'Mythic Maths';

export const ACCENT_COLOR_OPTIONS: Array<{
  id: AccentColor;
  label: string;
  hex500: string;
  hex600: string;
  hex700: string;
}> = [
  { id: 'red', label: 'Crimson Red', hex500: '#DC2626', hex600: '#B91C1C', hex700: '#991B1B' },
  { id: 'orange', label: 'Flame Orange', hex500: '#EA580C', hex600: '#C2410C', hex700: '#9A3412' },
  { id: 'amber', label: 'Golden Amber', hex500: '#D97706', hex600: '#B45309', hex700: '#92400E' },
  { id: 'lime', label: 'Leaf Green', hex500: '#65A30D', hex600: '#4D7C0F', hex700: '#3F6212' },
  { id: 'emerald', label: 'Emerald', hex500: '#059669', hex600: '#047857', hex700: '#065F46' },
  { id: 'teal', label: 'Ocean Teal', hex500: '#0D9488', hex600: '#0F766E', hex700: '#115E59' },
  { id: 'sky', label: 'Sky Blue', hex500: '#0284C7', hex600: '#0369A1', hex700: '#075985' },
  { id: 'blue', label: 'Cobalt Blue', hex500: '#2563EB', hex600: '#1D4ED8', hex700: '#1E40AF' },
  { id: 'indigo', label: 'Twilight Indigo', hex500: '#4F46E5', hex600: '#4338CA', hex700: '#3730A3' },
  { id: 'violet', label: 'Royal Purple', hex500: '#7C3AED', hex600: '#6D28D9', hex700: '#5B21B6' },
  { id: 'fuchsia', label: 'Plum Berry', hex500: '#C026D3', hex600: '#A21CAF', hex700: '#86198F' },
  { id: 'pink', label: 'Bubblegum Pink', hex500: '#DB2777', hex600: '#BE185D', hex700: '#9D174D' },
];

export const PRESET_PET_NAMES = [
  'Aurelia', 'Zephyr', 'Ignis', 'Celestia', 'Draco', 'Luma', 'Nimbus', 'Lyra', 'Orion', 'Ember',
  'Sylph', 'Fenrir', 'Astrid', 'Solis', 'Vesper', 'Nova', 'Talon', 'Cinder', 'Thalassa', 'Lumina',
  'Bramble', 'Spark', 'Pebble', 'Clover', 'Aether', 'Alaric', 'Amara', 'Apollo', 'Aria', 'Artemis',
  'Atlas', 'Aurora', 'Avalon', 'Azura', 'Balthazar', 'Banshee', 'Basilisk', 'Boreal', 'Briar', 'Calypso',
  'Caspian', 'Cassiopeia', 'Chimaera', 'Circe', 'Comet', 'Coralia', 'Cosmos', 'Cygnus', 'Daphne', 'Dusk',
  'Echo', 'Eirwen', 'Eldritch', 'Elara', 'Elysia', 'Eos', 'Evander', 'Fable', 'Fae', 'Falcon',
  'Fiora', 'Flint', 'Freya', 'Frost', 'Gaia', 'Galatea', 'Gale', 'Glimmer', 'Griffin', 'Halcyon',
  'Helios', 'Hera', 'Hyperion', 'Icarus', 'Iris', 'Jade', 'Juno', 'Kestrel', 'Kitsune', 'Lark',
  'Leander', 'Loki', 'Lorelei', 'Luna', 'Marigold', 'Merlin', 'Misty', 'Moonbeam', 'Morpheus', 'Nyx',
  'Oberon', 'Onyx', 'Opal', 'Pandora', 'Pegasus', 'Perseus', 'Phoenix', 'Pixie', 'Runa', 'Seraphina',
] as const;

const BASIC_PROFANITY_BLOCKLIST = [
  'damn',
  'hell',
  'crap',
  'shit',
  'fuck',
  'bitch',
  'ass',
  'bastard',
  'dick',
  'cock',
  'pussy',
  'slut',
  'whore',
];

export function sanitizePetNickname(raw: string): { valid: boolean; cleaned: string; reason?: string } {
  const cleaned = raw.replace(/[^a-zA-Z0-9 ]/g, '').trim().slice(0, 16);
  if (cleaned.length < 1) {
    return { valid: false, cleaned, reason: 'Please enter at least 1 letter or number.' };
  }
  const lower = cleaned.toLowerCase();
  if (BASIC_PROFANITY_BLOCKLIST.some((word) => lower.includes(word))) {
    return { valid: false, cleaned, reason: 'Please choose a friendly sanctuary name.' };
  }
  return { valid: true, cleaned };
}

export const FLUENCY_THRESHOLD_PRESETS = [
  { label: 'Quick Recall', ms: 4500, description: '4.5s per fact' },
  { label: 'Balanced (Default)', ms: 6000, description: '6.0s per fact (UK MTC standard)' },
  { label: 'Steady / KS1', ms: 8000, description: '8.0s per fact' },
  { label: 'Supportive', ms: 10000, description: '10.0s per fact' },
] as const;

export const ERROR_PATTERN_LABELS: Record<
  ErrorPattern,
  { title: string; tip: string }
> = {
  ADDITION_CONFUSION: {
    title: 'Addition Instead of Multiplication',
    tip: 'Use Helper Dots or skip-counting strips to show equal groups rather than adding the two numbers.',
  },
  OFF_BY_ONE_FACTOR: {
    title: 'Off by One Group',
    tip: 'Practice anchoring from a known nearby fact (e.g. 7×7 = 49, so 7×8 is just one more 7).',
  },
  DIGIT_REVERSAL: {
    title: 'Digit Reversal',
    tip: 'Slow down slightly in Untimed or Soft Ring mode and say the tens digit aloud before typing.',
  },
  TENS_PLACE_ERROR: {
    title: 'Ten Off (Place Value Slip)',
    tip: 'Check the tens column using 10× anchors or a quick estimation check.',
  },
  CLASSIC_TRAP_NEIGHBOUR: {
    title: 'Close Neighbour Guess',
    tip: 'Focus on a single tricky table in a short 8-question quest with Wrong-Answer Hints enabled.',
  },
  WRONG_MULTIPLE: {
    title: 'Wrong Multiple in Same Table',
    tip: 'Try Sequential order with Helper Dots on to lock in the skip-counting rhythm.',
  },
  OTHER: {
    title: 'Other Slip',
    tip: 'Short, calm 8-question quests help build steady recall without rushing.',
  },
};

export const FUTURE_PEN_HOOKS = [
  { penId: 'coral_lagoon', speciesName: 'Hippocamp', price: 3000 },
  { penId: 'moonlit_tundra', speciesName: 'Frost Kitsune', price: 4500 },
] as const;
