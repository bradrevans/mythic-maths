import { PenId, ShopItem, SpeciesId } from '../engine/types';

export interface TreatConfig {
  favouriteSpecies: SpeciesId;
  baseQuests: number;
  favouriteQuests: number;
  bonusPerQuest: number;
}

export const TREAT_CONFIG_BY_ID: Record<string, TreatConfig> = {
  treat_ember_berry: { favouriteSpecies: 'dragon', baseQuests: 3, favouriteQuests: 4, bonusPerQuest: 15 },
  treat_cloud_puff: { favouriteSpecies: 'gryphon', baseQuests: 3, favouriteQuests: 4, bonusPerQuest: 15 },
  treat_star_fruit: { favouriteSpecies: 'unicorn', baseQuests: 3, favouriteQuests: 4, bonusPerQuest: 15 },
  treat_sunburst_peach: { favouriteSpecies: 'phoenix', baseQuests: 3, favouriteQuests: 4, bonusPerQuest: 15 },
  treat_honey_cake: { favouriteSpecies: 'dragon', baseQuests: 6, favouriteQuests: 7, bonusPerQuest: 15 },
  treat_skyberry_tart: { favouriteSpecies: 'gryphon', baseQuests: 6, favouriteQuests: 7, bonusPerQuest: 15 },
  treat_moonlight_melon: { favouriteSpecies: 'unicorn', baseQuests: 6, favouriteQuests: 7, bonusPerQuest: 15 },
  treat_golden_fig: { favouriteSpecies: 'phoenix', baseQuests: 6, favouriteQuests: 7, bonusPerQuest: 15 },
  treat_volcanic_cake: { favouriteSpecies: 'dragon', baseQuests: 10, favouriteQuests: 12, bonusPerQuest: 15 },
  treat_zephyr_macarons: { favouriteSpecies: 'gryphon', baseQuests: 10, favouriteQuests: 12, bonusPerQuest: 15 },
  treat_ambrosia_tart: { favouriteSpecies: 'unicorn', baseQuests: 10, favouriteQuests: 12, bonusPerQuest: 15 },
  treat_solar_platter: { favouriteSpecies: 'phoenix', baseQuests: 10, favouriteQuests: 12, bonusPerQuest: 15 },
};

export function isConsumableTreat(itemId: string): boolean {
  return Boolean(TREAT_CONFIG_BY_ID[itemId]);
}

export function getToyCategoryLabel(itemId: string): 'Ball Toy' | 'Stick Toy' | null {
  if (
    itemId === 'toy_acorn_ball' ||
    itemId === 'toy_ember_ball' ||
    itemId === 'toy_celestial_orb' ||
    itemId === 'toy_bouncy_orb'
  ) {
    return 'Ball Toy';
  }
  if (itemId === 'toy_feather_wand' || itemId === 'toy_spark_ribbon') {
    return 'Stick Toy';
  }
  return null;
}

export function getDecorCategoryLabel(
  itemId: string
): 'Floor Rug' | 'Standing Decor' | 'Hanging Decor' | 'Background' | null {
  const item = SHOP_ITEMS_BY_ID[itemId];
  if (!item) return null;
  if (item.slot === 'floor_rug') return 'Floor Rug';
  if (item.slot === 'standing_decor') return 'Standing Decor';
  if (item.slot === 'hanging_decor') return 'Hanging Decor';
  if (item.slot === 'sky_backdrop') return 'Background';
  return null;
}

export function isDecorationItem(item: ShopItem): boolean {
  return (
    item.slot === 'floor_rug' ||
    item.slot === 'standing_decor' ||
    item.slot === 'hanging_decor'
  );
}

export const SHOP_CATALOG: ShopItem[] = [
  // Illustrated Toys & Treats (Accessories)
  {
    id: 'toy_feather_wand',
    displayName: 'Flutter Feather Wand',
    slot: 'interactive_toy',
    scope: 'universal',
    tier: 1,
    price: 60,
    svgAssetId: 'toy_feather_wand',
    imageUrl: '/assets/props/toy_feather_wand.png',
    description: 'Companion leaps and swats at a fluttering feather wand.',
  },
  {
    id: 'toy_acorn_ball',
    displayName: 'Acorn Ball',
    slot: 'interactive_toy',
    scope: 'universal',
    tier: 1,
    price: 45,
    svgAssetId: 'toy_acorn_ball',
    imageUrl: '/assets/props/toy_acorn_ball.png',
    description: 'A sturdy woodland ball that bounces playfully across the habitat.',
  },
  {
    id: 'toy_ember_ball',
    displayName: 'Ember Ball',
    slot: 'interactive_toy',
    scope: 'universal',
    tier: 1,
    price: 85,
    svgAssetId: 'toy_ember_ball',
    imageUrl: '/assets/props/toy_ember_ball.png',
    description: 'A fiery glowing ball that ricochets in high-energy hops.',
  },
  {
    id: 'toy_spark_ribbon',
    displayName: 'Spark Ribbon',
    slot: 'interactive_toy',
    scope: 'universal',
    tier: 1,
    price: 110,
    svgAssetId: 'toy_spark_ribbon',
    imageUrl: '/assets/props/toy_spark_ribbon.png',
    description: 'A dazzling ribbon stick that twirls and whips through the air.',
  },
  {
    id: 'toy_celestial_orb',
    displayName: 'Celestial Orb',
    slot: 'interactive_toy',
    scope: 'universal',
    tier: 2,
    price: 180,
    svgAssetId: 'toy_celestial_orb',
    imageUrl: '/assets/props/toy_celestial_orb.png',
    description: 'A luminous starry orb that levitates and shimmers when tapped.',
  },
  // Tier 1 Consumable Treats (30 coins · +15 bonus coins/quest for 3 quests, or 4 if favourite)
  {
    id: 'treat_ember_berry',
    displayName: 'Ember Berry',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 1,
    price: 30,
    svgAssetId: 'treat_ember_berry',
    imageUrl: '/assets/props/treat_ember_berry.png',
    description: 'Consumable snack: +15 coins/quest for 3 quests (4 if favourite!).',
  },
  {
    id: 'treat_cloud_puff',
    displayName: 'Cloud Puff',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 1,
    price: 30,
    svgAssetId: 'treat_cloud_puff',
    imageUrl: '/assets/props/treat_cloud_puff.png',
    description: 'Consumable snack: +15 coins/quest for 3 quests (4 if favourite!).',
  },
  {
    id: 'treat_star_fruit',
    displayName: 'Star Fruit',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 1,
    price: 30,
    svgAssetId: 'treat_star_fruit',
    imageUrl: '/assets/props/treat_star_fruit.png',
    description: 'Consumable snack: +15 coins/quest for 3 quests (4 if favourite!).',
  },
  {
    id: 'treat_sunburst_peach',
    displayName: 'Sunburst Peach',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 1,
    price: 30,
    svgAssetId: 'treat_sunburst_peach',
    imageUrl: '/assets/props/treat_sunburst_peach.png',
    description: 'Consumable snack: +15 coins/quest for 3 quests (4 if favourite!).',
  },
  // Tier 2 Consumable Treats (60 coins · +15 bonus coins/quest for 6 quests, or 7 if favourite)
  {
    id: 'treat_honey_cake',
    displayName: 'Mythic Honeycake',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 2,
    price: 60,
    svgAssetId: 'treat_honey_cake',
    imageUrl: '/assets/props/treat_honey_cake.png',
    description: 'Consumable treat: +15 coins/quest for 6 quests (7 if favourite!).',
  },
  {
    id: 'treat_skyberry_tart',
    displayName: 'Skyberry Tart',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 2,
    price: 60,
    svgAssetId: 'treat_skyberry_tart',
    imageUrl: '/assets/props/treat_skyberry_tart.png',
    description: 'Consumable treat: +15 coins/quest for 6 quests (7 if favourite!).',
  },
  {
    id: 'treat_moonlight_melon',
    displayName: 'Moonlight Melon',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 2,
    price: 60,
    svgAssetId: 'treat_moonlight_melon',
    imageUrl: '/assets/props/treat_moonlight_melon.png',
    description: 'Consumable treat: +15 coins/quest for 6 quests (7 if favourite!).',
  },
  {
    id: 'treat_golden_fig',
    displayName: 'Golden Sun-Fig',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 2,
    price: 60,
    svgAssetId: 'treat_golden_fig',
    imageUrl: '/assets/props/treat_golden_fig.png',
    description: 'Consumable treat: +15 coins/quest for 6 quests (7 if favourite!).',
  },
  // Tier 3 Consumable Treats (100 coins · +15 bonus coins/quest for 10 quests, or 12 if favourite)
  {
    id: 'treat_volcanic_cake',
    displayName: 'Volcanic Crown Cake',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 3,
    price: 100,
    svgAssetId: 'treat_volcanic_cake',
    imageUrl: '/assets/props/treat_volcanic_cake.png',
    description: 'Deluxe treat: +15 coins/quest for 10 quests (12 if favourite!).',
  },
  {
    id: 'treat_zephyr_macarons',
    displayName: 'Zephyr Macaron Tower',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 3,
    price: 100,
    svgAssetId: 'treat_zephyr_macarons',
    imageUrl: '/assets/props/treat_zephyr_macarons.png',
    description: 'Deluxe treat: +15 coins/quest for 10 quests (12 if favourite!).',
  },
  {
    id: 'treat_ambrosia_tart',
    displayName: 'Astral Ambrosia Tart',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 3,
    price: 100,
    svgAssetId: 'treat_ambrosia_tart',
    imageUrl: '/assets/props/treat_ambrosia_tart.png',
    description: 'Deluxe treat: +15 coins/quest for 10 quests (12 if favourite!).',
  },
  {
    id: 'treat_solar_platter',
    displayName: 'Solar Dawn Platter',
    slot: 'foreground_prop',
    scope: 'universal',
    tier: 3,
    price: 100,
    svgAssetId: 'treat_solar_platter',
    imageUrl: '/assets/props/treat_solar_platter.png',
    description: 'Deluxe treat: +15 coins/quest for 10 quests (12 if favourite!).',
  },
  // Decorations (Floor Rugs, Standing Decor, Top Hanging)
  {
    id: 'decor_rug_starwoven',
    displayName: 'Starwoven Sanctuary Rug',
    slot: 'floor_rug',
    scope: 'universal',
    tier: 1,
    price: 75,
    svgAssetId: 'decor_rug_starwoven',
    imageUrl: '/assets/props/decor_rug_starwoven.png',
    description: 'A cozy twilight-blue woven rug for the center of your habitat floor.',
  },
  {
    id: 'decor_rug_moss',
    displayName: 'Cozy Leaf & Moss Mat',
    slot: 'floor_rug',
    scope: 'universal',
    tier: 2,
    price: 165,
    svgAssetId: 'decor_rug_moss',
    imageUrl: '/assets/props/decor_rug_moss.png',
    description: 'A plush sage-green leaf mat that softens the center floor.',
  },
  {
    id: 'decor_glowshrooms',
    displayName: 'Glowshroom Cluster',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 1,
    price: 55,
    svgAssetId: 'decor_glowshrooms',
    imageUrl: '/assets/props/decor_glowshrooms.png',
    description: 'Cute bioluminescent mushrooms that cast a gentle habitat glow.',
  },
  {
    id: 'decor_cushion_cloud',
    displayName: 'Plush Cloud Cushion',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 1,
    price: 80,
    svgAssetId: 'decor_cushion_cloud',
    imageUrl: '/assets/props/decor_cushion_cloud.png',
    description: 'A puffy cream-and-gold tufted cushion for cozy sanctuary corners.',
  },
  {
    id: 'decor_bonsai',
    displayName: 'Blossom Bonsai Planter',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 2,
    price: 175,
    svgAssetId: 'decor_bonsai',
    imageUrl: '/assets/props/decor_bonsai.png',
    description: 'A miniature cherry-blossom tree in a cheerful terracotta pot.',
  },
  {
    id: 'decor_birdbath',
    displayName: 'Sunstone Birdbath',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 3,
    price: 360,
    svgAssetId: 'decor_birdbath',
    imageUrl: '/assets/props/decor_birdbath.png',
    description: 'A carved stone basin filled with shimmering sky-blue water.',
  },
  {
    id: 'decor_bunting_starlight',
    displayName: 'Starlight Bunting Banner',
    slot: 'hanging_decor',
    scope: 'universal',
    tier: 1,
    price: 95,
    svgAssetId: 'decor_bunting_starlight',
    imageUrl: '/assets/props/decor_bunting_starlight.png',
    description: 'Pastel pennants and golden stars draped across the top of your habitat.',
  },
  {
    id: 'decor_lanterns_hanging',
    displayName: 'Floating Paper Lanterns',
    slot: 'hanging_decor',
    scope: 'universal',
    tier: 2,
    price: 190,
    svgAssetId: 'decor_lanterns_hanging',
    imageUrl: '/assets/props/decor_lanterns_hanging.png',
    description: 'Warm glowing paper lanterns strung across the upper sky.',
  },
  {
    id: 'decor_ivy_garland',
    displayName: 'Enchanted Ivy Garland',
    slot: 'hanging_decor',
    scope: 'universal',
    tier: 3,
    price: 300,
    svgAssetId: 'decor_ivy_garland',
    imageUrl: '/assets/props/decor_ivy_garland.png',
    description: 'A lush green vine swag dotted with glowing fairy blossoms.',
  },
  {
    id: 'decor_rug_sunburst',
    displayName: 'Sunburst Hearth Rug',
    slot: 'floor_rug',
    scope: 'universal',
    tier: 1,
    price: 90,
    svgAssetId: 'decor_rug_sunburst',
    imageUrl: '/assets/props/decor_rug_sunburst.png',
    description: 'A cozy braided rug in warm amber, coral, and cream.',
  },
  {
    id: 'decor_rug_moonlit',
    displayName: 'Moonlit Velvet Runner',
    slot: 'floor_rug',
    scope: 'universal',
    tier: 3,
    price: 280,
    svgAssetId: 'decor_rug_moonlit',
    imageUrl: '/assets/props/decor_rug_moonlit.png',
    description: 'A plush midnight-purple rug with silver tassels and moon embroidery.',
  },
  {
    id: 'decor_campfire',
    displayName: 'Cozy Pebble Campfire',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 1,
    price: 70,
    svgAssetId: 'decor_campfire',
    imageUrl: '/assets/props/decor_campfire.png',
    description: 'A ring of smooth river pebbles cradling a warm crackling campfire.',
  },
  {
    id: 'decor_flower_pot',
    displayName: 'Painted Flower Pot',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 1,
    price: 60,
    svgAssetId: 'decor_flower_pot',
    imageUrl: '/assets/props/decor_flower_pot.png',
    description: 'A cheerful ceramic pot bursting with daisies and lavender.',
  },
  {
    id: 'decor_storybook_stack',
    displayName: 'Storybook Stack & Candle',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 2,
    price: 135,
    svgAssetId: 'decor_storybook_stack',
    imageUrl: '/assets/props/decor_storybook_stack.png',
    description: 'A stack of colorful storybooks topped with a small brass candle.',
  },
  {
    id: 'decor_willow_basket',
    displayName: 'Woven Willow Pet Basket',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 2,
    price: 160,
    svgAssetId: 'decor_willow_basket',
    imageUrl: '/assets/props/decor_willow_basket.png',
    description: 'A cozy round wicker pet basket lined with a soft sky-blue blanket.',
  },
  {
    id: 'decor_amethyst_cluster',
    displayName: 'Amethyst Crystal Cluster',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 2,
    price: 185,
    svgAssetId: 'decor_amethyst_cluster',
    imageUrl: '/assets/props/decor_amethyst_cluster.png',
    description: 'Glowing violet and rose-quartz crystals on a mossy stone.',
  },
  {
    id: 'decor_bell_chime',
    displayName: 'Golden Bell Chime',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 2,
    price: 145,
    svgAssetId: 'decor_bell_chime',
    imageUrl: '/assets/props/decor_bell_chime.png',
    description: 'A small wooden stand holding a trio of shiny golden bells.',
  },
  {
    id: 'decor_snowglobe',
    displayName: 'Starlight Snowglobe',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 3,
    price: 260,
    svgAssetId: 'decor_snowglobe',
    imageUrl: '/assets/props/decor_snowglobe.png',
    description: 'A glass snowglobe on a wooden base with a glowing golden star inside.',
  },
  {
    id: 'decor_terrarium_jar',
    displayName: 'Terrarium Lantern Jar',
    slot: 'standing_decor',
    scope: 'universal',
    tier: 3,
    price: 330,
    svgAssetId: 'decor_terrarium_jar',
    imageUrl: '/assets/props/decor_terrarium_jar.png',
    description: 'A glass terrarium filled with tiny ferns and glowing fireflies.',
  },
  // Illustrated Habitat Backgrounds (available for all pets)
  {
    id: 'bg_daytime_mountains',
    displayName: 'Daytime Mountains',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 1,
    price: 250,
    svgAssetId: 'bg_daytime_mountains',
    imageUrl: '/assets/backgrounds/daytime_mountains.jpeg',
    description: 'Sunlit mountain ridge with warm volcanic stone.',
  },
  {
    id: 'bg_daytime_peaks',
    displayName: 'Daytime Peaks',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 1,
    price: 250,
    svgAssetId: 'bg_daytime_peaks',
    imageUrl: '/assets/backgrounds/daytime_peaks.jpeg',
    description: 'Breezy alpine peaks overlooking sunlit clouds.',
  },
  {
    id: 'bg_daytime_forest',
    displayName: 'Daytime Forest',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 1,
    price: 250,
    svgAssetId: 'bg_daytime_forest',
    imageUrl: '/assets/backgrounds/daytime_forest.jpeg',
    description: 'Sun-dappled emerald woodland clearing.',
  },
  {
    id: 'bg_morning_roost',
    displayName: 'Morning Roost',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 1,
    price: 250,
    svgAssetId: 'bg_morning_roost',
    imageUrl: '/assets/backgrounds/morning_roost.jpeg',
    description: 'Sunlit obsidian roost bathed in golden morning light.',
  },
  {
    id: 'bg_erupting_volcano',
    displayName: 'Erupting Volcano',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 2,
    price: 450,
    svgAssetId: 'bg_erupting_volcano',
    imageUrl: '/assets/backgrounds/erupting_volcano.jpeg',
    description: 'Dramatic glowing magma ridge under warm twilight.',
  },
  {
    id: 'bg_firefly_forest',
    displayName: 'Firefly Forest',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 2,
    price: 450,
    svgAssetId: 'bg_firefly_forest',
    imageUrl: '/assets/backgrounds/firefly_forest.jpeg',
    description: 'Enchanted dusk clearing sparkling with golden fireflies.',
  },
  {
    id: 'bg_moonlit_forest',
    displayName: 'Moonlit Forest',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 2,
    price: 450,
    svgAssetId: 'bg_moonlit_forest',
    imageUrl: '/assets/backgrounds/moonlit_forest.jpeg',
    description: 'Peaceful silver-lit woodland under a glowing moon.',
  },
  {
    id: 'bg_sunset_roost',
    displayName: 'Sunset Roost',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 2,
    price: 450,
    svgAssetId: 'bg_sunset_roost',
    imageUrl: '/assets/backgrounds/sunset_roost.jpeg',
    description: 'Fiery twilight cliffs overlooking a glowing sunset.',
  },
  {
    id: 'bg_aurora_peaks',
    displayName: 'Aurora Peaks',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 3,
    price: 800,
    svgAssetId: 'bg_aurora_peaks',
    imageUrl: '/assets/backgrounds/aurora_peaks.jpeg',
    description: 'Starry mountain summit lit by northern aurora ribbons.',
  },
  {
    id: 'bg_crystal_caves',
    displayName: 'Crystal Caves',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 3,
    price: 800,
    svgAssetId: 'bg_crystal_caves',
    imageUrl: '/assets/backgrounds/crystal_caves.jpeg',
    description: 'Shimmering underground cavern of amethyst and quartz.',
  },
  {
    id: 'bg_cherryblossom_peaks',
    displayName: 'Cherry Blossom Peaks',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 3,
    price: 800,
    svgAssetId: 'bg_cherryblossom_peaks',
    imageUrl: '/assets/backgrounds/cherryblossom_peaks.jpeg',
    description: 'Springtime cliffside drifted with pink sakura petals.',
  },
  {
    id: 'bg_aurora_roost',
    displayName: 'Aurora Roost',
    slot: 'sky_backdrop',
    scope: 'universal',
    tier: 3,
    price: 800,
    svgAssetId: 'bg_aurora_roost',
    imageUrl: '/assets/backgrounds/aurora_roost.jpeg',
    description: 'Highland roost beneath shimmering ribbons of aurora.',
  },

  // Pen Unlocks (3)
  {
    id: 'unlock_pen_windspire',
    displayName: 'Breeze Gryphon',
    slot: 'pen_unlock',
    scope: 'universal',
    penId: 'windspire_roost',
    tier: 4,
    price: 1000,
    svgAssetId: 'unlock_pen_windspire',
    description: 'Unlocks the Breeze Gryphon and its highland habitat.',
  },
  {
    id: 'unlock_pen_starlight',
    displayName: 'Starlight Unicorn',
    slot: 'pen_unlock',
    scope: 'universal',
    penId: 'starlight_glade',
    tier: 4,
    price: 1000,
    svgAssetId: 'unlock_pen_starlight',
    description: 'Unlocks the Starlight Unicorn and its celestial forest habitat.',
  },
  {
    id: 'unlock_pen_phoenix',
    displayName: 'Solar Phoenix',
    slot: 'pen_unlock',
    scope: 'universal',
    penId: 'phoenix_sanctum',
    tier: 4,
    price: 1800,
    svgAssetId: 'unlock_pen_phoenix',
    description: 'Tier 2 companion: unlocks the Solar Phoenix and its sunlit spire habitat.',
  },
];

export const SHOP_ITEMS_BY_ID: Record<string, ShopItem> = Object.fromEntries(
  SHOP_CATALOG.map((item) => [item.id, item])
);

export const BACKGROUND_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  SHOP_CATALOG.filter((item) => item.slot === 'sky_backdrop' && item.imageUrl).map(
    (item) => [item.id, item.imageUrl!]
  )
);

export function getDefaultPenBackgroundId(penId: PenId): string {
  switch (penId) {
    case 'ember_nest':
      return 'bg_daytime_mountains';
    case 'windspire_roost':
      return 'bg_daytime_peaks';
    case 'starlight_glade':
      return 'bg_daytime_forest';
    case 'phoenix_sanctum':
      return 'bg_morning_roost';
  }
}
