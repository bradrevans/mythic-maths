import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { Modal } from '../components/common/Modal';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { PEN_LIST } from '../data/pens';
import {
  getDecorCategoryLabel,
  getDefaultPenBackgroundId,
  getToyCategoryLabel,
  isDecorationItem,
  SHOP_CATALOG,
  SHOP_ITEMS_BY_ID,
  TREAT_CONFIG_BY_ID,
} from '../data/shopCatalog';
import { systemClock } from '../engine/clock';
import { DAILY_STREAK_REWARDS } from '../engine/economy';
import {
  getPetEggShakeLevel,
  getPetEggStage,
  PET_VARIANTS,
} from '../engine/petVariants';
import { HotspotId, PenId, SpeciesId } from '../engine/types';
import { EggHatchTutorial } from '../pen/EggHatchTutorial';
import { HabitatDiorama } from '../pen/HabitatDiorama';
import { TrophyStandCard } from '../pen/MasteryRelicShelf';
import { PetStyleModal } from '../shop/PetStyleModal';
import { ShopDrawer } from '../shop/ShopDrawer';
import { useSanctuary } from '../state/SanctuaryContext';

const PET_TAP_MESSAGES: Record<SpeciesId, Array<(name: string) => string>> = {
  dragon: [
    (name) => `You scratch behind ${name}'s warm horns, and happy sparks puff out!`,
    (name) => `You pat ${name}'s scaly tummy, and they purr like a cozy campfire!`,
    (name) => `${name} leans into your hand with a happy little snort!`,
    (name) => `You tickle ${name}'s wings, and they flutter with joy!`,
    (name) => `You rub ${name}'s chin while their tail thumps happily!`,
    (name) => `${name} blows a tiny ring of golden stardust for you!`,
    (name) => `You gently boop ${name}'s snout, and they wiggle in delight!`,
    (name) => `${name} curls closer around your hand to keep warm!`,
    (name) => `You stroke ${name}'s back ridges, and they let out a happy rumble!`,
    (name) => `${name} hops up excitedly, eager for another scratch!`,
  ],
  gryphon: [
    (name) => `You ruffle ${name}'s fluffy crest, and they let out a happy chirp!`,
    (name) => `You pet ${name}'s golden feathers, and they puff up proudly!`,
    (name) => `${name} nuzzles your hand with a cheerful alpine trill!`,
    (name) => `You scratch under ${name}'s beak while their tail swishes!`,
    (name) => `You smooth down ${name}'s wingtips, and they give a joyful hop!`,
    (name) => `${name} tilts their head curiously and chirps at you!`,
    (name) => `You pat ${name}'s soft chest feathers, and they beam with pride!`,
    (name) => `${name} flaps their wings playfully to say hello!`,
    (name) => `You tickle behind ${name}'s ear tufts, and they coo softly!`,
    (name) => `${name} taps their talons in a happy little dance!`,
  ],
  unicorn: [
    (name) => `You brush ${name}'s starry mane, and it shimmers brightly!`,
    (name) => `You gently boop ${name}'s nose, and they tap their hooves!`,
    (name) => `${name} nudges your shoulder for more ear scratches!`,
    (name) => `You pet ${name}'s neck while stardust sparkles all around!`,
    (name) => `${name} tosses their pastel mane and prances happily!`,
    (name) => `You polish ${name}'s glowing horn, and it twinkles softly!`,
    (name) => `${name} leans against you with a gentle, happy sigh!`,
    (name) => `You stroke ${name}'s velvety muzzle, and they nuzzle right back!`,
    (name) => `${name} trots in a happy little circle around you!`,
    (name) => `You pat ${name}'s side, and tiny starlight motes float upward!`,
  ],
  phoenix: [
    (name) => `You stroke ${name}'s warm sun-feathers, and they glow brighter!`,
    (name) => `You tickle under ${name}'s chin, and they sing a cheerful trill!`,
    (name) => `${name} spreads their golden wings happily for you!`,
    (name) => `You pat ${name}'s crest while tiny embers dance in the air!`,
    (name) => `${name} bobs up and down with a bright musical whistle!`,
    (name) => `You gently preen ${name}'s tail plumes, and they shimmer like sunrise!`,
    (name) => `${name} hops onto your hand, radiating cozy warmth!`,
    (name) => `You scratch behind ${name}'s head feathers, and they chirp with joy!`,
    (name) => `${name} does a joyful little flutter spin in place!`,
    (name) => `You pet ${name}'s chest, and golden sparks swirl around them!`,
  ],
};

const EGG_TAP_MESSAGES: Record<0 | 1 | 2, string[]> = {
  0: [
    'It looks like this egg will take a while to hatch. Complete 3 quests!',
    "It's warm and cozy, but hasn't started moving yet.",
    'The egg sits peacefully in its nest, waiting for your first quest!',
  ],
  1: [
    'It moves occasionally! Complete 2 more quests to hatch it.',
    'You hear a soft rustle inside! Getting closer to hatching!',
    'The egg gave a gentle wobble! Keep practicing!',
  ],
  2: [
    'Sounds can be heard coming from inside! It looks about to hatch!',
    'The egg is rocking eagerly! Just 1 more quest to hatch!',
    'It might hatch any moment now! One more quest!',
  ],
};

const ITEM_INTERACT_MESSAGES: Record<string, Array<(name: string) => string>> = {
  toy_acorn_ball: [
    (n) => `${n} bats the Acorn Ball and chases its woody bounce!`,
    (n) => `Boing! ${n} pounces right onto the Acorn Ball!`,
    (n) => `${n} nudges the Acorn Ball rolling across the grass!`,
    (n) => `Clack-clack! ${n} loves batting the Acorn Ball around!`,
  ],
  toy_ember_ball: [
    (n) => `${n} leaps after the glowing Ember Ball!`,
    (n) => `Whoosh! ${n} swats the Ember Ball into a fiery bounce!`,
    (n) => `Sparks trail behind as ${n} chases the Ember Ball!`,
    (n) => `${n} can't get enough of the warm, bouncy Ember Ball!`,
  ],
  toy_celestial_orb: [
    (n) => `${n} gazes in wonder at the swirling Celestial Orb!`,
    (n) => `The Celestial Orb shimmers as ${n} bats its starlight!`,
    (n) => `${n} bounds after the glittering Celestial Orb!`,
    (n) => `Starlight trails across the grass as ${n} nudges the Celestial Orb!`,
  ],
  toy_feather_wand: [
    (n) => `${n} leaps high to swat the fluttering Feather Wand!`,
    (n) => `Swish! ${n} pounces right at the Feather Wand!`,
    (n) => `${n} tracks every swoop of the jingling Feather Wand!`,
    (n) => `Jingle-jingle! ${n} can't resist those shimmering feathers!`,
  ],
  toy_spark_ribbon: [
    (n) => `${n} spins and leaps after the twirling Spark Ribbon!`,
    (n) => `Dazzling! ${n} tries to catch the rainbow Spark Ribbon!`,
    (n) => `${n} bounds playfully through the Spark Ribbon trails!`,
    (n) => `Shimmering arcs! ${n} swats at the dancing Spark Ribbon!`,
  ],
  treat_ember_berry: [
    (n) => `${n} happily munches the warm Ember Berry!`,
    (n) => `Yum! ${n} savors the spicy-sweet Ember Berry!`,
    (n) => `Toasty and sweet! ${n} gobbles up the Ember Berry!`,
  ],
  treat_cloud_puff: [
    (n) => `${n} nibbles the fluffy Cloud Puff!`,
    (n) => `So light and airy! ${n} loves the Cloud Puff!`,
    (n) => `Like biting into a sweet sky cloud, ${n} devours the Cloud Puff!`,
  ],
  treat_star_fruit: [
    (n) => `${n} gobbles up a sparkling bite of Star Fruit!`,
    (n) => `Cosmic crunch! ${n} beams over the Star Fruit!`,
    (n) => `Juicy stardust! ${n} munches the Star Fruit with delight!`,
  ],
  treat_sunburst_peach: [
    (n) => `${n} takes a juicy bite of Sunburst Peach!`,
    (n) => `Sweet golden nectar! ${n} loves the Sunburst Peach!`,
    (n) => `Warm as sunshine, ${n} happily munches the Sunburst Peach!`,
  ],
  treat_honey_cake: [
    (n) => `${n} munches a rich slice of Mythic Honey Cake!`,
    (n) => `Sticky-sweet perfection! ${n} savors the Honey Cake!`,
    (n) => `Golden honey goodness! ${n} licks every crumb of the Honey Cake!`,
  ],
  treat_skyberry_tart: [
    (n) => `${n} nibbles the flaky Skyberry Tart!`,
    (n) => `Crisp pastry and sweet berries! ${n} adores the Skyberry Tart!`,
    (n) => `${n} happily crunches into the Skyberry Tart!`,
  ],
  treat_moonlight_melon: [
    (n) => `${n} takes a cool, glowing bite of Moonlight Melon!`,
    (n) => `Refreshing and sweet! ${n} savors the Moonlight Melon!`,
    (n) => `Silvery-sweet juice! ${n} gobbles up the Moonlight Melon!`,
  ],
  treat_golden_fig: [
    (n) => `${n} nibbles the honeyed Golden Sun Fig!`,
    (n) => `Caramel-sweet and warm! ${n} loves the Golden Sun Fig!`,
    (n) => `${n} munches every bite of the shimmering Golden Sun Fig!`,
  ],
  treat_volcanic_cake: [
    (n) => `${n} takes a bold bite of the Volcanic Crown Cake!`,
    (n) => `Rich cocoa and warm spice! ${n} devours the Volcanic Crown Cake!`,
    (n) => `A royal feast! ${n} gobbles up the Volcanic Crown Cake!`,
  ],
  treat_zephyr_macarons: [
    (n) => `${n} crunches happily into the Zephyr Macaron Tower!`,
    (n) => `Pastel clouds of sweetness! ${n} adores the Zephyr Macarons!`,
    (n) => `Delicate and dreamy! ${n} nibbles through the Zephyr Macarons!`,
  ],
  treat_ambrosia_tart: [
    (n) => `${n} savors the celestial Astral Ambrosia Tart!`,
    (n) => `Fit for a myth! ${n} feasts on the Astral Ambrosia Tart!`,
    (n) => `Starry glaze and sweet cream! ${n} loves the Ambrosia Tart!`,
  ],
  treat_solar_platter: [
    (n) => `${n} dives into the dazzling Solar Dawn Platter!`,
    (n) => `A legendary banquet! ${n} devours the Solar Dawn Platter!`,
    (n) => `Radiant fruits and treats! ${n} feasts on the Solar Dawn Platter!`,
  ],
  default: [
    (n) => `${n} pounces playfully on its favorite toy!`,
    (n) => `${n} is having a blast playing!`,
  ],
};

const ITEM_HAPPY_MESSAGES: Record<string, Array<(name: string) => string>> = {
  toy_acorn_ball: [
    (n) => `${n} beams proudly after batting the Acorn Ball around!`,
    (n) => `What a bounce! ${n} loves chasing that Acorn Ball!`,
    (n) => `${n} does a happy hop - Acorn Ball playtime is the best!`,
  ],
  toy_ember_ball: [
    (n) => `${n} glows with excitement after swatting the Ember Ball!`,
    (n) => `Fiery fun! ${n} is thrilled after chasing the Ember Ball!`,
    (n) => `${n} hops joyfully - that Ember Ball never gets old!`,
  ],
  toy_celestial_orb: [
    (n) => `${n} twinkles with joy after batting the Celestial Orb!`,
    (n) => `Starry fun! ${n} is beaming over the Celestial Orb!`,
    (n) => `${n} lets out a happy chirp after playing with the Celestial Orb!`,
  ],
  toy_feather_wand: [
    (n) => `${n} proudly drops the Feather Wand like a prized catch!`,
    (n) => `All that feather-pouncing made ${n} super happy!`,
    (n) => `${n} chirps with delight - the Feather Wand is a huge hit!`,
  ],
  toy_spark_ribbon: [
    (n) => `${n} prances happily after chasing the Spark Ribbon!`,
    (n) => `Rainbow ribbons and happy hops! ${n} is over the moon!`,
    (n) => `${n} beams brightly after twirling with the Spark Ribbon!`,
  ],
};

const POST_PLAY_HAPPY_MESSAGES: Array<(name: string) => string> = [
  (n) => `${n} is beaming with happiness after playing!`,
  (n) => `Playtime made ${n} super happy!`,
  (n) => `${n} lets out a joyful chirp! That was fun!`,
  (n) => `${n} looks so cheerful and content now!`,
];

export const SanctuaryScreen: React.FC = () => {
  const {
    state,
    navigate,
    setShopOpen,
    switchActivePen,
    dismissDailyBonus,
    clearJustHatched,
    clearJustUnlockedVariants,
    updateSettings,
    consumeTreat,
    setToyPosition,
    putToyAway,
    setPlacedHotspots,
    setPlacedDecor,
    equipShopItem,
  } = useSanctuary();

  const [isPetCelebrating, setIsPetCelebrating] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dioramaContainerRef = useRef<HTMLDivElement | null>(null);
  const [petTapToasts, setPetTapToasts] = useState<
    Array<{ id: number; text: string; leaving?: boolean }>
  >([]);
  const toastIdRef = useRef(0);
  const [dailyChestStage, setDailyChestStage] = useState<
    | null
    | 'entering_start'
    | 'entering'
    | 'looking'
    | 'flash_in'
    | 'opening'
    | 'celebrating'
    | 'fading'
  >(null);
  const [dailyChestCoins, setDailyChestCoins] = useState(0);
  const [dailyChestGuideOpen, setDailyChestGuideOpen] = useState(false);
  const [externalTreatDrag, setExternalTreatDrag] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
  } | null>(null);
  const [externalTreatDrop, setExternalTreatDrop] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
    vx: number;
    vy: number;
    id: number;
  } | null>(null);
  const [treatDragInBounds, setTreatDragInBounds] = useState(false);
  const [treatDragEating, setTreatDragEating] = useState(false);
  const [pantryOpen, setPantryOpen] = useState(false);
  const [pantryHelpOpen, setPantryHelpOpen] = useState(false);
  const [postHatchTourActive, setPostHatchTourActive] = useState(false);
  const [pantryTierFilter, setPantryTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [toyBoxOpen, setToyBoxOpen] = useState(false);
  const [toyBoxHelpOpen, setToyBoxHelpOpen] = useState(false);
  const [toyBoxTierFilter, setToyBoxTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [toyBoxTypeFilter, setToyBoxTypeFilter] = useState<'all' | 'Stick Toy' | 'Ball Toy'>('all');
  const [decorOpen, setDecorOpen] = useState(false);
  const [decorArrangeMode, setDecorArrangeMode] = useState(false);
  const [decorHelpOpen, setDecorHelpOpen] = useState(false);
  const [decorTierFilter, setDecorTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [decorTypeFilter, setDecorTypeFilter] = useState<
    'all' | 'standing_decor' | 'hanging_decor' | 'sky_backdrop'
  >('all');
  const [externalDecorDrag, setExternalDecorDrag] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
  } | null>(null);
  const [externalDecorDrop, setExternalDecorDrop] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
    id: number;
  } | null>(null);
  const [decorDragInBounds, setDecorDragInBounds] = useState(false);
  const decorDragInBoundsRef = useRef(false);
  const decorDrawerRef = useRef<HTMLDivElement | null>(null);
  const decorButtonRef = useRef<HTMLButtonElement | null>(null);
  const [isDraggingArenaDecor, setIsDraggingArenaDecor] = useState(false);
  const [isOverDecorBox, setIsOverDecorBox] = useState(false);
  const [drawerButtonsReady, setDrawerButtonsReady] = useState(true);
  const [isOverPantry, setIsOverPantry] = useState(false);
  const pantryButtonRef = useRef<HTMLButtonElement | null>(null);
  const pantryDrawerRef = useRef<HTMLDivElement | null>(null);
  const toyBoxDrawerRef = useRef<HTMLDivElement | null>(null);
  const isOverPantryRef = useRef(false);
  const [externalToyDrag, setExternalToyDrag] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
  } | null>(null);
  const [externalToyDrop, setExternalToyDrop] = useState<{
    itemId: string;
    clientX: number;
    clientY: number;
    startClientX: number;
    startClientY: number;
    vx: number;
    vy: number;
    id: number;
  } | null>(null);
  const toyStartClientRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [toyDragInBounds, setToyDragInBounds] = useState(false);
  const [isDraggingArenaToy, setIsDraggingArenaToy] = useState(false);
  const [isOverToyBox, setIsOverToyBox] = useState(false);
  const toyDragInBoundsRef = useRef(false);
  const toyBoxButtonRef = useRef<HTMLButtonElement | null>(null);
  const isOverToyBoxRef = useRef(false);
  const toyPointerHistRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const treatDragInBoundsRef = useRef(false);
  const treatDragEatingRef = useRef(false);
  const treatPointerHistRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const chestSequenceRunningRef = useRef(false);
  const chestTimersRef = useRef<number[]>([]);
  const celebrateTimerRef = useRef<number | null>(null);
  const pendingDrawerDragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      pendingDrawerDragCleanupRef.current?.();
      pendingDrawerDragCleanupRef.current = null;
    };
  }, []);

  const beginDrawerItemDrag = (
    kind: 'treat' | 'toy' | 'decor',
    itemId: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const activateDrag = (clientX: number, clientY: number) => {
      soundEngine.playTap();
      if (kind === 'treat') {
        treatDragInBoundsRef.current = false;
        treatDragEatingRef.current = false;
        treatPointerHistRef.current = [{ x: clientX, y: clientY, t: performance.now() }];
        setExternalTreatDrag({ itemId, clientX, clientY });
        setPantryOpen(false);
        setPantryHelpOpen(false);
      } else if (kind === 'toy') {
        toyDragInBoundsRef.current = false;
        isOverToyBoxRef.current = false;
        toyStartClientRef.current = { x: clientX, y: clientY };
        toyPointerHistRef.current = [{ x: clientX, y: clientY, t: performance.now() }];
        setExternalToyDrag({ itemId, clientX, clientY });
        setToyBoxOpen(false);
      } else {
        decorDragInBoundsRef.current = false;
        setExternalDecorDrag({ itemId, clientX, clientY });
        setDecorOpen(false);
      }
    };

    if (e.pointerType === 'mouse') {
      e.preventDefault();
      e.stopPropagation();
      activateDrag(e.clientX, e.clientY);
      return;
    }

    pendingDrawerDragCleanupRef.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    let lastX = startX;
    let lastY = startY;
    let finished = false;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      if (pendingDrawerDragCleanupRef.current === cleanup) {
        pendingDrawerDragCleanupRef.current = null;
      }
    };

    const onMove = (me: PointerEvent) => {
      lastX = me.clientX;
      lastY = me.clientY;
      const dx = me.clientX - startX;
      const dy = me.clientY - startY;
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
        // User is scrolling vertically inside the drawer
        cleanup();
        return;
      }
      if (dx > 12) {
        cleanup();
        activateDrag(me.clientX, me.clientY);
      }
    };

    const timerId = window.setTimeout(() => {
      cleanup();
      activateDrag(lastX, lastY);
    }, 220);

    pendingDrawerDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  useEffect(() => {
    if ((!pantryOpen && !toyBoxOpen && !decorOpen) || pantryHelpOpen || toyBoxHelpOpen || decorHelpOpen) return;
    const handleOutsideClick = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      if (target.closest?.('[data-decor-control="true"]')) return;
      if (pantryDrawerRef.current?.contains(target)) return;
      if (toyBoxDrawerRef.current?.contains(target)) return;
      if (decorDrawerRef.current?.contains(target)) return;
      soundEngine.playTap();
      setPantryOpen(false);
      setToyBoxOpen(false);
      setDecorOpen(false);
    };
    window.addEventListener('pointerdown', handleOutsideClick);
    return () => window.removeEventListener('pointerdown', handleOutsideClick);
  }, [pantryOpen, toyBoxOpen, decorOpen, pantryHelpOpen, toyBoxHelpOpen, decorHelpOpen]);

  useEffect(() => {
    if (pantryOpen || toyBoxOpen || decorOpen) {
      setDrawerButtonsReady(false);
      return;
    }
    const id = window.setTimeout(() => {
      setDrawerButtonsReady(true);
    }, 220);
    return () => window.clearTimeout(id);
  }, [pantryOpen, toyBoxOpen, decorOpen]);

  useEffect(() => {
    if (!externalDecorDrag) return;
    const itemId = externalDecorDrag.itemId;
    const handleMove = (e: PointerEvent) => {
      setExternalDecorDrag({ itemId, clientX: e.clientX, clientY: e.clientY });
    };
    const handleCancel = () => {
      setExternalDecorDrag(null);
      setDecorDragInBounds(false);
      decorDragInBoundsRef.current = false;
    };
    const handleUp = (e: PointerEvent) => {
      if (decorDragInBoundsRef.current) {
        setExternalDecorDrop({
          itemId,
          clientX: e.clientX,
          clientY: e.clientY,
          id: Date.now(),
        });
      }
      handleCancel();
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [Boolean(externalDecorDrag), externalDecorDrag?.itemId]);

  useEffect(() => {
    if (!externalTreatDrag) return;
    const itemId = externalTreatDrag.itemId;

    const handleMove = (e: PointerEvent) => {
      const now = performance.now();
      treatPointerHistRef.current.push({ x: e.clientX, y: e.clientY, t: now });
      if (treatPointerHistRef.current.length > 5) {
        treatPointerHistRef.current.shift();
      }
      const pRect = pantryButtonRef.current?.getBoundingClientRect();
      const overPantry = Boolean(
        pRect &&
          e.clientX >= pRect.left - 18 &&
          e.clientX <= pRect.right + 18 &&
          e.clientY >= pRect.top - 18 &&
          e.clientY <= pRect.bottom + 18
      );
      isOverPantryRef.current = overPantry;
      setIsOverPantry(overPantry);
      setExternalTreatDrag({ itemId, clientX: e.clientX, clientY: e.clientY });
    };

    const handleCancel = () => {
      setExternalTreatDrag(null);
      setTreatDragInBounds(false);
      setTreatDragEating(false);
      setIsOverPantry(false);
      isOverPantryRef.current = false;
      treatDragInBoundsRef.current = false;
      treatDragEatingRef.current = false;
      treatPointerHistRef.current = [];
    };

    const handleUp = (e: PointerEvent) => {
      const pRect = pantryButtonRef.current?.getBoundingClientRect();
      const overPantry = Boolean(
        isOverPantryRef.current ||
          (pRect &&
            e.clientX >= pRect.left - 18 &&
            e.clientX <= pRect.right + 18 &&
            e.clientY >= pRect.top - 18 &&
            e.clientY <= pRect.bottom + 18)
      );
      if (overPantry && !treatDragEatingRef.current) {
        soundEngine.playTap();
        handleCancel();
        return;
      }
      if (!treatDragEatingRef.current && treatDragInBoundsRef.current) {
        const hist = treatPointerHistRef.current;
        const now = performance.now();
        const oldest = hist.find((p) => now - p.t <= 110) ?? hist[0];
        let vx = 0;
        let vy = 0;
        if (oldest) {
          const dtSec = Math.max(0.016, (now - oldest.t) / 1000);
          vx = (e.clientX - oldest.x) / dtSec;
          vy = (e.clientY - oldest.y) / dtSec;
        }
        setExternalTreatDrop({
          itemId,
          clientX: e.clientX,
          clientY: e.clientY,
          vx,
          vy,
          id: Date.now(),
        });
      }
      handleCancel();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [Boolean(externalTreatDrag)]);

  useEffect(() => {
    if (!externalToyDrag) return;
    const itemId = externalToyDrag.itemId;

    const handleMove = (e: PointerEvent) => {
      const now = performance.now();
      toyPointerHistRef.current.push({ x: e.clientX, y: e.clientY, t: now });
      if (toyPointerHistRef.current.length > 5) {
        toyPointerHistRef.current.shift();
      }
      const boxRect = toyBoxButtonRef.current?.getBoundingClientRect();
      const overBox = Boolean(
        boxRect &&
          e.clientX >= boxRect.left - 16 &&
          e.clientX <= boxRect.right + 16 &&
          e.clientY >= boxRect.top - 16 &&
          e.clientY <= boxRect.bottom + 16
      );
      isOverToyBoxRef.current = overBox;
      setIsOverToyBox(overBox);
      setExternalToyDrag({ itemId, clientX: e.clientX, clientY: e.clientY });
    };

    const handleCancel = () => {
      setExternalToyDrag(null);
      setToyDragInBounds(false);
      setIsOverToyBox(false);
      isOverToyBoxRef.current = false;
      toyDragInBoundsRef.current = false;
      toyPointerHistRef.current = [];
    };

    const handleUp = (e: PointerEvent) => {
      const boxRect = toyBoxButtonRef.current?.getBoundingClientRect();
      const overBox = Boolean(
        isOverToyBoxRef.current ||
          (boxRect &&
            e.clientX >= boxRect.left - 18 &&
            e.clientX <= boxRect.right + 18 &&
            e.clientY >= boxRect.top - 18 &&
            e.clientY <= boxRect.bottom + 18)
      );
      if (overBox) {
        soundEngine.playTap();
        if (state.profile) {
          void putToyAway(state.profile.activePenId, itemId);
        }
      } else if (toyDragInBoundsRef.current) {
        const hist = toyPointerHistRef.current;
        const now = performance.now();
        const oldest = hist.find((p) => now - p.t <= 110) ?? hist[0];
        let vx = 0;
        let vy = 0;
        if (oldest) {
          const dtSec = Math.max(0.016, (now - oldest.t) / 1000);
          vx = (e.clientX - oldest.x) / dtSec;
          vy = (e.clientY - oldest.y) / dtSec;
        }
        setExternalToyDrop({
          itemId,
          clientX: e.clientX,
          clientY: e.clientY,
          startClientX: toyStartClientRef.current.x,
          startClientY: toyStartClientRef.current.y,
          vx,
          vy,
          id: Date.now(),
        });
      }
      handleCancel();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [Boolean(externalToyDrag), externalToyDrag?.itemId, state.profile?.activePenId, putToyAway]);

  useEffect(() => {
    const handleFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        try {
          (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
        } catch {
          // ignore orientation unlock errors
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleFullscreen = async () => {
    soundEngine.playTap();
    if (!isFullscreen) {
      const el = dioramaContainerRef.current as
        | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
        | null;
      try {
        if (el?.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el?.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
      } catch {
        // Fallback to CSS fixed fullscreen
      }
      setIsFullscreen(true);
      const isMobile =
        window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      if (isMobile) {
        try {
          const orientation = screen.orientation as
            | { lock?: (mode: string) => Promise<void> }
            | undefined;
          await orientation?.lock?.('landscape');
        } catch {
          // Orientation lock not supported on all browsers
        }
      }
    } else {
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // ignore
      }
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    if (!pantryHelpOpen && !toyBoxHelpOpen && !decorHelpOpen) return;
    if (!document.fullscreenElement) return;
    try {
      (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
    } catch {
      // ignore
    }
    void document.exitFullscreen().catch(() => {
      // ignore
    });
    setIsFullscreen(false);
  }, [pantryHelpOpen, toyBoxHelpOpen, decorHelpOpen]);

  useEffect(() => {
    return () => {
      chestTimersRef.current.forEach((id) => window.clearTimeout(id));
      chestTimersRef.current = [];
      chestSequenceRunningRef.current = false;
    };
  }, []);
  const [manualEggGuideOpen, setManualEggGuideOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [customUnlockedOrder, setCustomUnlockedOrder] = useState<PenId[]>(() => {
    if (typeof window === 'undefined' || !state.profile?.profileId) return [];
    try {
      const raw = localStorage.getItem(`mythic_maths_pen_order_${state.profile.profileId}`);
      return raw ? (JSON.parse(raw) as PenId[]) : [];
    } catch {
      return [];
    }
  });
  const [hatchAnim, setHatchAnim] = useState<
    null | 'stage2' | 'stage3' | 'flash_in' | 'flash_out'
  >(null);

  const pushFlavorToast = (text: string) => {
    const id = ++toastIdRef.current;
    setPetTapToasts((prev) => {
      const next = [...prev, { id, text }];
      return next.map((item, idx) =>
        idx < next.length - 3 ? { ...item, leaving: true } : item
      );
    });

    window.setTimeout(() => {
      setPetTapToasts((prev) => prev.filter((item) => !item.leaving));
    }, 320);

    window.setTimeout(() => {
      setPetTapToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, leaving: true } : item))
      );
      window.setTimeout(() => {
        setPetTapToasts((prev) => prev.filter((item) => item.id !== id));
      }, 320);
    }, 4500);
  };

  const triggerHappyPet = (speciesId: SpeciesId, petName: string) => {
    soundEngine.playToyChime();
    const pool = PET_TAP_MESSAGES[speciesId] ?? PET_TAP_MESSAGES.dragon;
    const allTexts = pool.map((fn) => fn(petName));
    const latestText = petTapToasts[petTapToasts.length - 1]?.text;
    const choices = allTexts.filter((t) => t !== latestText);
    const chosen = choices[Math.floor(Math.random() * choices.length)] ?? allTexts[0];

    pushFlavorToast(chosen);

    setIsPetCelebrating(true);
    if (celebrateTimerRef.current) {
      window.clearTimeout(celebrateTimerRef.current);
    }
    celebrateTimerRef.current = window.setTimeout(() => {
      setIsPetCelebrating(false);
      celebrateTimerRef.current = null;
    }, 1500);
  };

  useEffect(() => {
    const pet = state.profile ? state.profile.pets[state.profile.activePetId] : null;
    if (!pet || getPetEggStage(pet) !== null) return;
    if (hatchAnim !== null || state.justHatchedPetId !== null) return;
    if (state.dailyBonusCoins <= 0 || chestSequenceRunningRef.current) return;

    chestSequenceRunningRef.current = true;
    chestTimersRef.current.forEach((id) => window.clearTimeout(id));
    setDailyChestCoins(state.dailyBonusCoins);
    setDailyChestStage('entering_start');

    const t0 = window.setTimeout(() => {
      setDailyChestStage('entering');
    }, 60);
    const t1 = window.setTimeout(() => {
      setDailyChestStage('looking');
    }, 2460);
    const t2 = window.setTimeout(() => {
      soundEngine.playChestCreak();
      setDailyChestStage('flash_in');
    }, 3160);
    const t3 = window.setTimeout(() => {
      soundEngine.playPurchase();
      setDailyChestStage('opening');
    }, 3860);
    const t4 = window.setTimeout(() => {
      soundEngine.playCelebration();
      setDailyChestStage('celebrating');
      dismissDailyBonus();
    }, 4560);
    const t5 = window.setTimeout(() => {
      setDailyChestStage('fading');
    }, 6260);
    const t6 = window.setTimeout(() => {
      setDailyChestStage(null);
      setDailyChestCoins(0);
      chestSequenceRunningRef.current = false;
      chestTimersRef.current = [];
      if (state.profile && !state.profile.settings.dailyChestGuideSeen) {
        setDailyChestGuideOpen(true);
      }
    }, 7460);

    chestTimersRef.current = [t0, t1, t2, t3, t4, t5, t6];
  }, [dismissDailyBonus, hatchAnim, state.dailyBonusCoins, state.justHatchedPetId, state.profile]);

  useEffect(() => {
    if (!state.profile || state.justHatchedPetId !== state.profile.activePetId) return;
    setHatchAnim('stage2');
    const t1 = setTimeout(() => {
      soundEngine.playEggCrack();
    }, 420);
    const t2 = setTimeout(() => {
      soundEngine.playEggCrack();
    }, 1420);
    const t3 = setTimeout(() => {
      soundEngine.playEggCrack();
      setHatchAnim('stage3');
    }, 2420);
    const t4 = setTimeout(() => {
      soundEngine.playCelebration();
      setHatchAnim('flash_in');
    }, 3300);
    const t5 = setTimeout(() => {
      setHatchAnim('flash_out');
    }, 3850);
    const t6 = setTimeout(() => {
      setHatchAnim(null);
      clearJustHatched();
      try {
        if (localStorage.getItem('mythic_maths_post_hatch_guides_seen') !== '1') {
          localStorage.setItem('mythic_maths_post_hatch_guides_seen', '1');
          setPostHatchTourActive(true);
          setPantryHelpOpen(true);
        }
      } catch {
        // ignore storage errors
      }
    }, 4850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
    };
  }, [clearJustHatched, state.justHatchedPetId, state.profile]);

  useEffect(() => {
    if (!state.profile || isFullscreen || dailyChestStage !== null || hatchAnim !== null || state.justHatchedPetId) {
      return;
    }
    const pet = state.profile.pets[state.profile.activePetId];
    if (!pet || getPetEggStage(pet) !== null) return;
    try {
      if (localStorage.getItem('mythic_maths_post_hatch_guides_seen') !== '1') {
        localStorage.setItem('mythic_maths_post_hatch_guides_seen', '1');
        setPostHatchTourActive(true);
        setPantryHelpOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [dailyChestStage, hatchAnim, isFullscreen, state.justHatchedPetId, state.profile]);

  const profile = state.profile;

  const orderedPens = useMemo(() => {
    if (!profile) return PEN_LIST;
    const unlocked = PEN_LIST.filter((p) => profile.pens[p.penId]?.unlocked);
    const locked = PEN_LIST.filter((p) => !profile.pens[p.penId]?.unlocked);

    unlocked.sort((a, b) => {
      const ia = customUnlockedOrder.indexOf(a.penId);
      const ib = customUnlockedOrder.indexOf(b.penId);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      const ta = profile.pets[a.speciesId]?.adoptedAtTimestamp ?? 0;
      const tb = profile.pets[b.speciesId]?.adoptedAtTimestamp ?? 0;
      return ta - tb;
    });

    return [...unlocked, ...locked];
  }, [customUnlockedOrder, profile]);

  const [draggedPenId, setDraggedPenId] = useState<PenId | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const tabBarRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<PenId, HTMLButtonElement | null>>>({});
  const suppressClickRef = useRef(false);
  const dragMetaRef = useRef<{
    penId: PenId;
    desiredLeft: number;
  } | null>(null);
  const prevTabLeftsRef = useRef<Partial<Record<PenId, number>> | null>(null);

  if (!profile) return null;

  const activePet = profile.pets[profile.activePetId];
  const activePen = profile.pens[profile.activePenId];

  const reorderUnlockedPen = (sourcePenId: PenId, targetPenId: PenId) => {
    if (sourcePenId === targetPenId) return;
    const currentUnlockedIds = unlockedPenIdsRef.current;
    const fromIdx = currentUnlockedIds.indexOf(sourcePenId);
    const toIdx = currentUnlockedIds.indexOf(targetPenId);
    if (fromIdx === -1 || toIdx === -1) return;

    const snapshot: Partial<Record<PenId, number>> = {};
    for (const id of currentUnlockedIds) {
      const el = tabRefs.current[id];
      if (el) snapshot[id] = el.offsetLeft;
    }
    prevTabLeftsRef.current = snapshot;

    const next = [...currentUnlockedIds];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    unlockedPenIdsRef.current = next;
    setCustomUnlockedOrder(next);
    try {
      localStorage.setItem(`mythic_maths_pen_order_${profile.profileId}`, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const unlockedPens = orderedPens.filter((pen) => profile.pens[pen.penId]?.unlocked);
  const unlockedPenIdsRef = useRef<PenId[]>([]);
  unlockedPenIdsRef.current = unlockedPens.map((p) => p.penId);

  useLayoutEffect(() => {
    const meta = dragMetaRef.current;
    if (meta) {
      const el = tabRefs.current[meta.penId];
      if (el) {
        setDragOffsetX(meta.desiredLeft - el.offsetLeft);
      }
    }

    const prevLefts = prevTabLeftsRef.current;
    if (prevLefts) {
      prevTabLeftsRef.current = null;
      for (const penId of unlockedPenIdsRef.current) {
        if (meta && penId === meta.penId) continue;
        const el = tabRefs.current[penId];
        const prevLeft = prevLefts[penId];
        if (!el || prevLeft === undefined) continue;
        const delta = prevLeft - el.offsetLeft;
        if (delta === 0) continue;

        el.style.transition = 'none';
        el.style.transform = `translateX(${delta}px)`;
        void el.offsetWidth;
        el.style.transition = 'transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1)';
        el.style.transform = 'translateX(0px)';

        const cleanup = () => {
          el.style.transition = '';
          el.style.transform = '';
          el.removeEventListener('transitionend', cleanup);
        };
        el.addEventListener('transitionend', cleanup);
      }
    }
  }, [orderedPens]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
          Sanctuary
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          Welcome to your Sanctuary! Tap your pet&apos;s toy to play, or visit the Shop to buy fun decorations.
        </p>
      </div>

      {/* Companion Header Bar with Slimline Pet Tabs */}
      <div>
        {unlockedPens.length > 0 && (
          <div
            ref={tabBarRef}
            className="flex flex-wrap items-end gap-1.5 pl-6 -mb-[2px] relative z-10"
          >
            {unlockedPens.map((pen) => {
              const pet = profile.pets[pen.speciesId];
              const isCurrent = profile.activePenId === pen.penId;
              const isDragging = draggedPenId === pen.penId;
              return (
                <button
                  key={pen.penId}
                  ref={(el) => {
                    tabRefs.current[pen.penId] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (suppressClickRef.current) {
                      suppressClickRef.current = false;
                      return;
                    }
                    switchActivePen(pen.penId);
                  }}
                  onPointerDown={(e) => {
                    if (unlockedPens.length <= 1 || e.button !== 0) return;
                    const tabEl = tabRefs.current[pen.penId];
                    const barEl = tabBarRef.current;
                    if (!tabEl || !barEl) return;

                    const ids = unlockedPenIdsRef.current;
                    const firstEl = tabRefs.current[ids[0]];
                    const lastEl = tabRefs.current[ids[ids.length - 1]];
                    if (!firstEl || !lastEl) return;

                    const startClientX = e.clientX;
                    const barLeft = barEl.getBoundingClientRect().left;
                    const grabOffsetInBar = startClientX - (barLeft + tabEl.offsetLeft);
                    const minLeft = firstEl.offsetLeft;
                    const maxLeft = lastEl.offsetLeft + lastEl.offsetWidth - tabEl.offsetWidth;
                    let hasMoved = false;

                    const handlePointerMove = (moveEvent: PointerEvent) => {
                      const rawDx = moveEvent.clientX - startClientX;
                      if (!hasMoved && Math.abs(rawDx) > 4) {
                        hasMoved = true;
                        suppressClickRef.current = true;
                        setDraggedPenId(pen.penId);
                      }
                      if (!hasMoved) return;

                      const currentEl = tabRefs.current[pen.penId];
                      if (!currentEl) return;

                      const desiredLeft = Math.max(
                        minLeft,
                        Math.min(maxLeft, moveEvent.clientX - barLeft - grabOffsetInBar)
                      );
                      dragMetaRef.current = { penId: pen.penId, desiredLeft };
                      setDragOffsetX(desiredLeft - currentEl.offsetLeft);

                      const desiredLeftEdge = desiredLeft;
                      const desiredRightEdge = desiredLeft + currentEl.offsetWidth;
                      const currentIds = unlockedPenIdsRef.current;
                      const currentIdx = currentIds.indexOf(pen.penId);
                      if (currentIdx === -1) return;

                      // Real-time auto-shuffle when leading edge crosses neighbor midpoint
                      if (currentIdx > 0) {
                        const leftId = currentIds[currentIdx - 1];
                        const leftEl = tabRefs.current[leftId];
                        if (leftEl && desiredLeftEdge < leftEl.offsetLeft + leftEl.offsetWidth / 2) {
                          reorderUnlockedPen(pen.penId, leftId);
                          return;
                        }
                      }
                      if (currentIdx < currentIds.length - 1) {
                        const rightId = currentIds[currentIdx + 1];
                        const rightEl = tabRefs.current[rightId];
                        if (rightEl && desiredRightEdge > rightEl.offsetLeft + rightEl.offsetWidth / 2) {
                          reorderUnlockedPen(pen.penId, rightId);
                        }
                      }
                    };

                    const handlePointerUp = () => {
                      window.removeEventListener('pointermove', handlePointerMove);
                      window.removeEventListener('pointerup', handlePointerUp);
                      window.removeEventListener('pointercancel', handlePointerUp);
                      dragMetaRef.current = null;
                      setDraggedPenId(null);
                      setDragOffsetX(0);
                      window.setTimeout(() => {
                        suppressClickRef.current = false;
                      }, 0);
                    };

                    window.addEventListener('pointermove', handlePointerMove);
                    window.addEventListener('pointerup', handlePointerUp);
                    window.addEventListener('pointercancel', handlePointerUp);
                  }}
                  style={{
                    ...(isCurrent
                      ? {
                          backgroundColor: 'var(--accent-500)',
                          borderColor: 'var(--accent-600)',
                        }
                      : {}),
                    ...(isDragging
                      ? {
                          transform: `translateX(${dragOffsetX}px)`,
                          zIndex: 20,
                        }
                      : {}),
                    touchAction: unlockedPens.length > 1 ? 'pan-y' : undefined,
                  }}
                  title={unlockedPens.length > 1 ? 'Click to switch or drag left/right to reorder' : undefined}
                  className={`inline-flex items-center rounded-t-2xl border-2 border-b-0 px-4 py-2 text-sm font-black tracking-tight select-none ${
                    isDragging ? 'shadow-lg transition-none' : 'transition-colors'
                  } ${
                    unlockedPens.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${
                    isCurrent
                      ? 'text-white shadow-xs'
                      : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                  }`}
                >
                  {pet.customName}
                </button>
              );
            })}
            {unlockedPens.length < PEN_LIST.length && (
              <button
                type="button"
                onClick={() => setShopOpen(true, 'new_pens')}
                title="Adopt a new creature"
                aria-label="Adopt a new creature"
                className="inline-flex items-center justify-center rounded-t-2xl border-2 border-b-0 border-amber-300 dark:border-amber-700 bg-amber-100 dark:bg-amber-950/60 px-3.5 py-2 text-sm font-black text-amber-800 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/60 transition-colors"
              >
                +
              </button>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-100 dark:border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100">
              {activePet.customName}{' '}
              <span className="text-sm font-bold text-neutral-500 dark:text-neutral-400">({activePet.displayName})</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 min-h-[26px]">
              <span
                title="Cozy Level increases as you equip decorations in this habitat"
                className="inline-flex items-center gap-1.5 leading-5 rounded-full bg-rose-50 dark:bg-rose-900/40 border border-rose-200 dark:border-rose-700 px-3 py-0.5 text-xs font-extrabold text-rose-700 dark:text-rose-200"
              >
                <GameIcon name="sparkle" className="w-3.5 h-3.5" />
                <span>Cozy Lv.{activePen.cozyLevel} · Decorate</span>
              </span>
              <span
                title="Bond Level increases every 20 maths questions you practice with this companion"
                className="inline-flex items-center gap-1.5 leading-5 rounded-full bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-700 px-3 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-200"
              >
                <GameIcon name="bond" className="w-3.5 h-3.5" />
                <span>Bond Lv.{activePet.bondLevel} · Practice</span>
              </span>
              {activePet.wellFedBoost && activePet.wellFedBoost.questsRemaining > 0 && (
                <span
                  title="Feeding treats gives extra bonus coins on each completed maths quest!"
                  className="inline-flex items-center gap-1.5 leading-5 rounded-full bg-amber-50 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-600 px-3 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200"
                >
                  <GameIcon name="coin" className="w-3.5 h-3.5" />
                  <span>
                    Well-Fed · +{activePet.wellFedBoost.bonusPerQuest} coins (
                    {activePet.wellFedBoost.questsRemaining}{' '}
                    {activePet.wellFedBoost.questsRemaining === 1 ? 'quest' : 'quests'} left)
                  </span>
                </span>
              )}
              {(() => {
                const eggStage = getPetEggStage(activePet);
                if (!eggStage) return null;
                const done = activePet.hatchQuestsCompleted ?? 0;
                return (
                  <button
                    type="button"
                    onClick={() => setManualEggGuideOpen(true)}
                    title="Complete 3 maths quests to hatch your companion! Tap for guide"
                    className="inline-flex items-center gap-1.5 leading-5 rounded-full bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-600 px-3 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 hover:brightness-95 transition-colors"
                  >
                    <GameIcon name="egg" className="w-3.5 h-3.5" />
                    <span>Egg · {done}/3 Quests to Hatch</span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="amber" onClick={() => setShopOpen(true)}>
            Shop
          </Button>
          <Button variant="primary" size="lg" onClick={() => navigate('practice')}>
            Practice
          </Button>
        </div>
      </div>
      </div>

      {/* Spotlight backdrop during egg hatch or daily chest discovery */}
      {(hatchAnim !== null || dailyChestStage !== null) && (
        <div
          aria-hidden="true"
          className={`!mt-0 fixed inset-0 z-40 bg-black/75 backdrop-blur-[2px] transition-opacity duration-700 ${
            hatchAnim === 'flash_out' ||
            dailyChestStage === 'entering_start' ||
            dailyChestStage === 'fading'
              ? 'opacity-0'
              : 'opacity-100'
          }`}
        />
      )}

      {/* 9-Layer Habitat Diorama */}
      <div
        ref={dioramaContainerRef}
        className={
          isFullscreen
            ? '!mt-0 fixed inset-0 z-50 bg-neutral-950 flex items-center justify-center p-2 sm:p-4'
            : hatchAnim !== null || dailyChestStage !== null
            ? 'relative z-50 rounded-3xl'
            : 'relative rounded-3xl'
        }
      >
        {dailyChestStage === null && hatchAnim === null && (
          <>
            {/* Left-edge Treat Pantry icon button & full-height slide-out overlay */}
            {(() => {
              const isEgg = getPetEggStage(activePet) !== null;
              const allPantryEntries = Object.entries(activePen.treatInventory ?? {})
                .filter(([id, qty]) => qty > 0 && Boolean(SHOP_ITEMS_BY_ID[id]))
                .sort(([idA], [idB]) => {
                  const a = SHOP_ITEMS_BY_ID[idA]!;
                  const b = SHOP_ITEMS_BY_ID[idB]!;
                  return a.tier - b.tier || a.displayName.localeCompare(b.displayName);
                });
              const pantryEntries = allPantryEntries.filter(([id]) => {
                if (pantryTierFilter === 0) return true;
                return SHOP_ITEMS_BY_ID[id]?.tier === pantryTierFilter;
              });

              return (
                <>
                  {!pantryOpen && !toyBoxOpen && !decorOpen && (
                    <button
                      ref={pantryButtonRef}
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setPantryOpen(true);
                      }}
                      aria-label="Open Treat Pantry"
                      title={
                        externalTreatDrag && !treatDragEating
                          ? 'Drop here to put treat back in Pantry'
                          : 'Treat Pantry'
                      }
                      className={`absolute top-4 left-4 sm:top-5 sm:left-5 z-30 h-12 w-12 rounded-xl text-white border backdrop-blur-xs shadow-md flex items-center justify-center transition-all duration-200 ${
                        !drawerButtonsReady || isDraggingArenaDecor
                          ? 'opacity-0 pointer-events-none'
                          : externalTreatDrag && !treatDragEating
                          ? isOverPantry
                            ? 'opacity-100 scale-125 bg-emerald-500/90 border-emerald-200 ring-4 ring-emerald-300/60'
                            : 'opacity-100 scale-110 bg-neutral-900/85 border-amber-300 ring-2 ring-amber-400/50'
                          : 'opacity-100 bg-neutral-900/75 hover:bg-neutral-900/90 border-white/25 active:scale-95'
                      }`}
                    >
                      <GameIcon name="pantry" className="w-8 h-8" />
                    </button>
                  )}

                  <div
                    ref={pantryDrawerRef}
                    className={`${
                      isFullscreen
                        ? 'absolute inset-y-0 left-0 z-30'
                        : 'fixed inset-y-0 left-0 z-50'
                    } w-72 sm:w-80 flex flex-col bg-neutral-900/95 text-white border-r-2 border-neutral-600/90 backdrop-blur-md shadow-[8px_0_32px_rgba(0,0,0,0.65)] transition-all duration-200 ease-out ${
                      pantryOpen
                        ? 'translate-x-0 opacity-100 pointer-events-auto'
                        : '-translate-x-full opacity-0 pointer-events-none'
                    }`}
                    aria-hidden={!pantryOpen}
                  >
                    <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
                          Treat Pantry
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setPantryHelpOpen(true);
                          }}
                          aria-label="How to feed treats"
                          title="How to feed treats"
                          className="h-8 w-8 shrink-0 rounded-full bg-white/15 hover:bg-white/25 text-sm font-black text-white flex items-center justify-center transition-all"
                        >
                          ?
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setPantryOpen(false);
                        }}
                        aria-label="Close Treat Pantry"
                        className="h-9 w-9 shrink-0 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-base flex items-center justify-center shadow-sm transition-all"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="flex gap-1.5 px-3.5 pb-2">
                      {([0, 1, 2, 3] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setPantryTierFilter(tier);
                          }}
                          style={
                            pantryTierFilter === tier
                              ? { backgroundColor: 'var(--accent-500)' }
                              : undefined
                          }
                          className={`flex-1 rounded-full py-1.5 text-xs font-black transition-colors ${
                            pantryTierFilter === tier
                              ? 'text-white'
                              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
                          }`}
                        >
                          {tier === 0 ? 'All' : `T${tier}`}
                        </button>
                      ))}
                    </div>

                    <div className="px-3.5 pb-2">
                      <div className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 text-center">
                        Hold &amp; drag a treat onto your habitat
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-3.5 pb-3.5 space-y-2.5">
                      {pantryEntries.length === 0 ? (
                        <div className="px-2 py-8 text-center text-xs font-semibold text-neutral-300">
                          {isEgg
                            ? 'Hatch your egg to feed treats!'
                            : allPantryEntries.length > 0
                            ? `No Tier ${pantryTierFilter} treats in your pantry.`
                            : 'No treats in your pantry yet.'}
                        </div>
                      ) : (
                        pantryEntries.map(([treatId, qty]) => {
                          const item = SHOP_ITEMS_BY_ID[treatId];
                          if (!item) return null;
                          const isFav = Boolean(
                            activePet?.discoveredFavouriteTreats?.includes(treatId)
                          );
                          return (
                            <div
                              key={treatId}
                              onContextMenu={(e) => e.preventDefault()}
                              onPointerDown={
                                isEgg
                                  ? undefined
                                  : (e) => beginDrawerItemDrag('treat', treatId, e)
                              }
                              style={{ touchAction: isEgg ? undefined : 'pan-y' }}
                              title={
                                isEgg
                                  ? 'Hatch your egg first to feed treats!'
                                  : `Drag ${item.displayName} into the habitat`
                              }
                              className={`select-none flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                                isFav
                                  ? 'border-amber-300/60 bg-amber-400/15'
                                  : 'border-white/15 bg-white/10'
                              } ${
                                isEgg
                                  ? 'opacity-60 cursor-not-allowed'
                                  : 'cursor-grab active:cursor-grabbing hover:bg-white/20'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {item.imageUrl && (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.displayName}
                                    draggable={false}
                                    className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 pointer-events-none"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="text-sm font-extrabold truncate">
                                    {item.displayName}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1">
                                    <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-neutral-200 leading-none">
                                      Tier {item.tier}
                                    </span>
                                    {isFav && (
                                      <span className="inline-block rounded-full bg-amber-400/90 px-2 py-0.5 text-[11px] font-black text-amber-950 leading-none">
                                        ★ Favorite
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span
                                  style={{ backgroundColor: 'var(--accent-500)' }}
                                  className="rounded-full text-white px-2.5 py-0.5 text-xs font-black leading-none"
                                >
                                  ×{qty}
                                </span>
                                {!isEgg && (
                                  <span className="text-[10px] font-bold text-white/60">
                                    Drag
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                  </div>
                </>
              );
            })()}

            {/* Left-edge Toy Box icon button & full-height slide-out overlay */}
            {(() => {
              const isEgg = getPetEggStage(activePet) !== null;
              const outToyIds = new Set((activePen.activeToys ?? []).map((t) => t.itemId));
              const allOwnedToyItems = (activePen.ownedItems ?? [])
                .map((id) => SHOP_ITEMS_BY_ID[id])
                .filter(
                  (item): item is NonNullable<typeof item> =>
                    Boolean(item && item.slot === 'interactive_toy' && !outToyIds.has(item.id))
                )
                .sort((a, b) => a.tier - b.tier || a.displayName.localeCompare(b.displayName));
              const ownedToyItems = allOwnedToyItems.filter(
                (item) =>
                  (toyBoxTierFilter === 0 || item.tier === toyBoxTierFilter) &&
                  (toyBoxTypeFilter === 'all' ||
                    getToyCategoryLabel(item.id) === toyBoxTypeFilter)
              );

              return (
                <>
                  {!toyBoxOpen && !pantryOpen && !decorOpen && (
                    <button
                      ref={toyBoxButtonRef}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playTap();
                        if (externalToyDrag) {
                          void putToyAway(profile.activePenId, externalToyDrag.itemId);
                          setExternalToyDrag(null);
                          setToyDragInBounds(false);
                          setIsOverToyBox(false);
                          isOverToyBoxRef.current = false;
                          return;
                        }
                        setToyBoxOpen(true);
                      }}
                      aria-label="Open Toy Box"
                      title={
                        externalToyDrag || isDraggingArenaToy
                          ? 'Click to put toy away'
                          : 'Toy Box'
                      }
                      className={`absolute top-[74px] left-4 sm:top-[80px] sm:left-5 z-30 h-12 w-12 rounded-xl text-white border backdrop-blur-xs shadow-md flex items-center justify-center transition-all duration-200 ${
                        !drawerButtonsReady || isDraggingArenaDecor
                          ? 'opacity-0 pointer-events-none'
                          : externalToyDrag || isDraggingArenaToy
                          ? isOverToyBox
                            ? 'opacity-100 scale-125 bg-emerald-500/90 border-emerald-200 ring-4 ring-emerald-300/60'
                            : 'opacity-100 scale-110 bg-neutral-900/85 border-amber-300 ring-2 ring-amber-400/50'
                          : 'opacity-100 bg-neutral-900/75 hover:bg-neutral-900/90 border-white/25 active:scale-95'
                      }`}
                    >
                      {(externalToyDrag || isDraggingArenaToy) && isOverToyBox ? (
                        <img
                          src="/assets/props/toy_box_open.png"
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className="w-8 h-8 object-contain select-none pointer-events-none"
                        />
                      ) : (
                        <GameIcon name="toybox" className="w-8 h-8" />
                      )}
                    </button>
                  )}

                  <div
                    ref={toyBoxDrawerRef}
                    className={`${
                      isFullscreen
                        ? 'absolute inset-y-0 left-0 z-30'
                        : 'fixed inset-y-0 left-0 z-50'
                    } w-72 sm:w-80 flex flex-col bg-neutral-900/95 text-white border-r-2 border-neutral-600/90 backdrop-blur-md shadow-[8px_0_32px_rgba(0,0,0,0.65)] transition-all duration-200 ease-out ${
                      toyBoxOpen
                        ? 'translate-x-0 opacity-100 pointer-events-auto'
                        : '-translate-x-full opacity-0 pointer-events-none'
                    }`}
                    aria-hidden={!toyBoxOpen}
                  >
                    <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
                          Toy Box
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setToyBoxHelpOpen(true);
                          }}
                          aria-label="How the Toy Box works"
                          title="How the Toy Box works"
                          className="h-8 w-8 shrink-0 rounded-full bg-white/15 hover:bg-white/25 text-sm font-black text-white flex items-center justify-center transition-all"
                        >
                          ?
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setToyBoxOpen(false);
                        }}
                        aria-label="Close Toy Box"
                        className="h-9 w-9 shrink-0 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-base flex items-center justify-center shadow-sm transition-all"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="flex gap-1.5 px-3.5 pb-2">
                      {([0, 1, 2, 3] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setToyBoxTierFilter(tier);
                          }}
                          style={
                            toyBoxTierFilter === tier
                              ? { backgroundColor: 'var(--accent-500)' }
                              : undefined
                          }
                          className={`flex-1 rounded-full py-1.5 text-xs font-black transition-colors ${
                            toyBoxTierFilter === tier
                              ? 'text-white'
                              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
                          }`}
                        >
                          {tier === 0 ? 'All' : `T${tier}`}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-1.5 px-3.5 pb-2">
                      {(
                        [
                          { id: 'all', label: 'All Toys' },
                          { id: 'Stick Toy', label: 'Stick' },
                          { id: 'Ball Toy', label: 'Ball' },
                        ] as const
                      ).map((tt) => (
                        <button
                          key={tt.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setToyBoxTypeFilter(tt.id);
                          }}
                          style={
                            toyBoxTypeFilter === tt.id
                              ? { backgroundColor: 'var(--accent-500)' }
                              : undefined
                          }
                          className={`flex-1 rounded-full py-1.5 text-xs font-black transition-colors ${
                            toyBoxTypeFilter === tt.id
                              ? 'text-white'
                              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
                          }`}
                        >
                          {tt.label}
                        </button>
                      ))}
                    </div>

                    <div className="px-3.5 pb-2">
                      <div className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 text-center">
                        Hold &amp; drag a toy onto your habitat
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-3.5 pb-3.5 space-y-2.5">
                      {ownedToyItems.length === 0 ? (
                        <div className="px-2 py-8 text-center text-xs font-semibold text-neutral-300">
                          {allOwnedToyItems.length > 0
                            ? 'No matching toys in your Toy Box.'
                            : (activePen.activeToys ?? []).length > 0
                            ? 'All your toys are out in the habitat! Drag a toy back to the Toy Box icon to put it away.'
                            : 'No toys in your Toy Box yet.'}
                        </div>
                      ) : (
                        ownedToyItems.map((item) => (
                          <div
                            key={item.id}
                            onContextMenu={(e) => e.preventDefault()}
                            onPointerDown={
                              isEgg
                                ? undefined
                                : (e) => beginDrawerItemDrag('toy', item.id, e)
                            }
                            style={{ touchAction: isEgg ? undefined : 'pan-y' }}
                            title={
                              isEgg
                                ? 'Hatch your egg first to play with toys!'
                                : `Drag ${item.displayName} into the habitat`
                            }
                            className={`select-none flex items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 transition-colors ${
                              isEgg
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-grab active:cursor-grabbing hover:bg-white/20'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {item.imageUrl && (
                                <img
                                  src={item.imageUrl}
                                  alt={item.displayName}
                                  draggable={false}
                                  className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 pointer-events-none"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold truncate">
                                  {item.displayName}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  {(() => {
                                    const toyLabel = getToyCategoryLabel(item.id);
                                    if (!toyLabel) return null;
                                    return (
                                      <span
                                        style={{ backgroundColor: 'var(--accent-500)' }}
                                        className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold text-white leading-none"
                                      >
                                        {toyLabel}
                                      </span>
                                    );
                                  })()}
                                  <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-neutral-200 leading-none">
                                    Tier {item.tier}
                                  </span>
                                </div>
                              </div>
                            </div>
                            {!isEgg && (
                              <span className="shrink-0 text-[10px] font-bold text-white/60">
                                Drag
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              );
            })()}

            {/* Left-edge Decorations icon button & full-height slide-out overlay */}
            {(() => {
              const placedIds = new Set([
                ...Object.values(activePen.equippedSlots.placedHotspots ?? {}).filter(
                  (v): v is string => Boolean(v)
                ),
                ...(activePen.equippedSlots.placedDecor ?? []).map((d) => d.itemId),
              ]);
              const ownedBackdropItems = SHOP_CATALOG.filter((item) => {
                if (item.slot !== 'sky_backdrop') return false;
                if (item.tier === 1) {
                  const isStarterBg = (
                    ['ember_nest', 'windspire_roost', 'starlight_glade', 'phoenix_sanctum'] as const
                  ).some(
                    (p) => profile.pens[p]?.unlocked && getDefaultPenBackgroundId(p) === item.id
                  );
                  return profile.unlockedItems.includes(item.id) || isStarterBg;
                }
                return (activePen.ownedItems ?? []).includes(item.id);
              });
              const ownedRegularDecor = (activePen.ownedItems ?? [])
                .map((id) => SHOP_ITEMS_BY_ID[id])
                .filter(
                  (item): item is NonNullable<typeof item> =>
                    Boolean(item && isDecorationItem(item))
                );
              const allOwnedDecorItems = [...ownedRegularDecor, ...ownedBackdropItems].sort(
                (a, b) => a.tier - b.tier || a.displayName.localeCompare(b.displayName)
              );
              const decorItems = allOwnedDecorItems.filter(
                (item) =>
                  (decorTierFilter === 0 || item.tier === decorTierFilter) &&
                  (decorTypeFilter === 'all' ||
                    (decorTypeFilter === 'standing_decor'
                      ? item.slot === 'standing_decor' || item.slot === 'floor_rug'
                      : item.slot === decorTypeFilter))
              );

              return (
                <>
                  {!decorOpen && !pantryOpen && !toyBoxOpen && (
                    <button
                      ref={decorButtonRef}
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        if (decorArrangeMode) {
                          setDecorArrangeMode(false);
                        } else {
                          setDecorOpen(true);
                        }
                      }}
                      aria-label="Open Decorations"
                      title={
                        isDraggingArenaDecor
                          ? 'Drop here to put decoration away'
                          : 'Decorations'
                      }
                      className={`absolute top-[132px] left-4 sm:top-[140px] sm:left-5 z-30 h-12 w-12 rounded-xl text-white border backdrop-blur-xs shadow-md flex items-center justify-center transition-all duration-200 ${
                        !drawerButtonsReady
                          ? 'opacity-0 pointer-events-none'
                          : isDraggingArenaDecor
                          ? isOverDecorBox
                            ? 'opacity-100 pointer-events-none scale-125 bg-emerald-500/90 border-emerald-200 ring-4 ring-emerald-300/60'
                            : 'opacity-100 pointer-events-none scale-110 bg-neutral-900/85 border-amber-300 ring-2 ring-amber-400/50'
                          : 'opacity-100 bg-neutral-900/75 hover:bg-neutral-900/90 border-white/25 active:scale-95'
                      }`}
                    >
                      <GameIcon name="decor" className="w-8 h-8" />
                    </button>
                  )}

                  {decorArrangeMode && !decorOpen && !pantryOpen && !toyBoxOpen && !isDraggingArenaDecor && (
                    <div
                      aria-live="polite"
                      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 sm:top-4 z-30 whitespace-nowrap rounded-full bg-rose-600/95 border-2 border-rose-300 px-4 py-1.5 text-xs font-black text-white shadow-lg"
                    >
                      Tap anywhere empty to exit Edit Mode
                    </div>
                  )}

                  <div
                    ref={decorDrawerRef}
                    className={`${
                      isFullscreen
                        ? 'absolute inset-y-0 left-0 z-30'
                        : 'fixed inset-y-0 left-0 z-50'
                    } w-72 sm:w-80 flex flex-col bg-neutral-900/95 text-white border-r-2 border-neutral-600/90 backdrop-blur-md shadow-[8px_0_32px_rgba(0,0,0,0.65)] transition-all duration-200 ease-out ${
                      decorOpen
                        ? 'translate-x-0 opacity-100 pointer-events-auto'
                        : '-translate-x-full opacity-0 pointer-events-none'
                    }`}
                    aria-hidden={!decorOpen}
                  >
                    <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
                          Decorations
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setDecorHelpOpen(true);
                          }}
                          aria-label="How Decorations work"
                          title="How Decorations work"
                          className="h-8 w-8 shrink-0 rounded-full bg-white/15 hover:bg-white/25 text-sm font-black text-white flex items-center justify-center transition-all"
                        >
                          ?
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setDecorOpen(false);
                        }}
                        aria-label="Close Decorations"
                        className="h-9 w-9 shrink-0 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-base flex items-center justify-center shadow-sm transition-all"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="flex gap-1.5 px-3.5 pb-2">
                      {([0, 1, 2, 3] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setDecorTierFilter(tier);
                          }}
                          style={
                            decorTierFilter === tier
                              ? { backgroundColor: 'var(--accent-500)' }
                              : undefined
                          }
                          className={`flex-1 rounded-full py-1.5 text-xs font-black transition-colors ${
                            decorTierFilter === tier
                              ? 'text-white'
                              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
                          }`}
                        >
                          {tier === 0 ? 'All' : `T${tier}`}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5 px-3.5 pb-2">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'standing_decor', label: 'Standing' },
                          { id: 'hanging_decor', label: 'Hanging' },
                          { id: 'sky_backdrop', label: 'Backdrops' },
                        ] as const
                      ).map((dt) => (
                        <button
                          key={dt.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setDecorTypeFilter(dt.id);
                          }}
                          style={
                            decorTypeFilter === dt.id
                              ? { backgroundColor: 'var(--accent-500)' }
                              : undefined
                          }
                          className={`rounded-full px-2.5 py-1.5 text-xs font-black transition-colors ${
                            decorTypeFilter === dt.id
                              ? 'text-white'
                              : 'bg-white/10 hover:bg-white/20 text-neutral-300'
                          }`}
                        >
                          {dt.label}
                        </button>
                      ))}
                    </div>

                    <div className="px-3.5 pb-2">
                      <div className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 text-center">
                        Hold &amp; drag decor · Hold placed decor to edit
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-3.5 pb-3.5 space-y-2.5">
                      {decorItems.length === 0 ? (
                        <div className="px-2 py-8 text-center text-xs font-semibold text-neutral-300">
                          {allOwnedDecorItems.length > 0
                            ? 'No matching decorations owned.'
                            : 'Buy decorations in the Shop to spruce up your habitat!'}
                        </div>
                      ) : (
                        decorItems.map((item) => {
                          const isBackdrop = item.slot === 'sky_backdrop';
                          const isPlaced = isBackdrop
                            ? activePen.equippedSlots.sky_backdrop === item.id
                            : placedIds.has(item.id);
                          const catLabel = getDecorCategoryLabel(item.id);
                          return (
                            <div
                              key={item.id}
                              onContextMenu={(e) => e.preventDefault()}
                              onClick={
                                isBackdrop
                                  ? () => {
                                      soundEngine.playToyChime();
                                      void equipShopItem(
                                        profile.activePenId,
                                        'sky_backdrop',
                                        item.id
                                      );
                                    }
                                  : undefined
                              }
                              onPointerDown={
                                isBackdrop
                                  ? undefined
                                  : (e) => beginDrawerItemDrag('decor', item.id, e)
                              }
                              style={isBackdrop ? undefined : { touchAction: 'pan-y' }}
                              title={
                                isBackdrop
                                  ? `Tap to apply ${item.displayName}`
                                  : `Drag ${item.displayName} into the habitat to place it`
                              }
                              className={`${
                                isBackdrop
                                  ? 'cursor-pointer'
                                  : 'cursor-grab active:cursor-grabbing'
                              } select-none flex items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2.5 transition-colors`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {item.imageUrl && (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.displayName}
                                    draggable={false}
                                    className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 pointer-events-none"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="text-sm font-extrabold truncate">
                                    {item.displayName}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1">
                                    {catLabel && (
                                      <span
                                        style={{ backgroundColor: 'var(--accent-500)' }}
                                        className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold text-white leading-none"
                                      >
                                        {catLabel}
                                      </span>
                                    )}
                                    <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-neutral-200 leading-none">
                                      Tier {item.tier}
                                    </span>
                                    {isPlaced && (
                                      <span className="inline-block rounded-full bg-emerald-500/80 px-2 py-0.5 text-[11px] font-bold text-white leading-none">
                                        Placed
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <span className="shrink-0 text-[10px] font-bold text-white/60">
                                {isBackdrop ? 'Tap' : 'Drag'}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              );
            })()}

            <button
              type="button"
              onClick={() => {
                void toggleFullscreen();
              }}
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              title={isFullscreen ? 'Exit full screen' : 'Full screen'}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 z-30 h-10 w-10 rounded-xl bg-neutral-900/75 hover:bg-neutral-900/90 text-white border border-white/25 backdrop-blur-xs shadow-md flex items-center justify-center transition-all active:scale-95"
            >
              {isFullscreen ? (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                  <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6" />
                  <path d="M9 21H3v-6" />
                  <path d="M21 3l-7 7" />
                  <path d="M3 21l7-7" />
                </svg>
              )}
            </button>
          </>
        )}
        <div className={isFullscreen ? 'relative w-full max-w-[166.67vh]' : 'relative w-full'}>
        {petTapToasts.length > 0 && !dailyChestStage && hatchAnim === null && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 w-full max-w-[92%] flex flex-col items-center">
            {petTapToasts.map((toast, idx) => {
              const activeCount = petTapToasts.filter((t) => !t.leaving).length;
              const activeIdx = petTapToasts
                .slice(0, idx)
                .filter((t) => !t.leaving).length;
              const distFromBottom = toast.leaving ? 3 : activeCount - 1 - activeIdx;
              const isExiting = Boolean(toast.leaving) || distFromBottom >= 3;
              const styleClass = isExiting
                ? 'opacity-0 -translate-y-3 scale-90 max-h-0 mb-0 overflow-hidden'
                : distFromBottom === 2
                ? 'opacity-45 scale-[0.94] max-h-16 mb-1.5'
                : distFromBottom === 1
                ? 'opacity-75 scale-[0.97] max-h-16 mb-1.5'
                : 'opacity-100 scale-100 max-h-16 mb-1.5';
              return (
                <div
                  key={toast.id}
                  className={`transition-all duration-300 ease-out ${styleClass}`}
                >
                  <div className="rounded-full bg-neutral-900/90 border-2 border-amber-500 px-4 py-1.5 text-xs sm:text-sm font-black text-white shadow-lg text-center">
                    {toast.text}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <HabitatDiorama
          key={profile.activePenId}
          penId={profile.activePenId}
          speciesId={profile.activePetId}
          equippedSlots={activePen.equippedSlots}
          earnedRelics={profile.earnedRelics}
          factStats={state.factStats}
          attempts={state.attempts}
          isCelebrating={isPetCelebrating}
          onTapPet={() => {
            triggerHappyPet(activePet.speciesId, activePet.customName);
          }}
          onTapEgg={() => {
            soundEngine.playTap();
            const done = Math.min(2, Math.max(0, activePet.hatchQuestsCompleted ?? 0)) as 0 | 1 | 2;
            const pool = EGG_TAP_MESSAGES[done];
            const latestText = petTapToasts[petTapToasts.length - 1]?.text;
            const choices = pool.filter((m) => m !== latestText);
            const chosen = choices[Math.floor(Math.random() * choices.length)] ?? pool[0];
            pushFlavorToast(chosen);
          }}
          variant={activePet.activeVariant ?? 'base'}
          eggStage={
            hatchAnim === 'stage2'
              ? 2
              : hatchAnim === 'stage3' || hatchAnim === 'flash_in'
              ? 3
              : getPetEggStage(activePet)
          }
          eggShakeLevel={
            hatchAnim === 'stage2' || hatchAnim === 'stage3'
              ? 2
              : getPetEggShakeLevel(activePet)
          }
          dailyChestStage={dailyChestStage}
          dailyBonusCoins={dailyChestCoins}
          dailyChestClaimedToday={
            profile.lastDailyChestDate === systemClock.todayDateString()
          }
          onTapChest={(isOpen) => {
            if (!isOpen) {
              soundEngine.playChestRattle();
              pushFlavorToast("I wonder what's inside?");
            } else {
              soundEngine.playTap();
              pushFlavorToast("Today's treasure chest is already open!");
            }
          }}
          onInteractItem={(itemId, phase) => {
            if (itemId.startsWith('treat_')) {
              if (phase === 'play') {
                const pool = ITEM_INTERACT_MESSAGES[itemId] ?? ITEM_INTERACT_MESSAGES.default;
                const texts = pool.map((fn) => fn(activePet.customName));
                const latest = petTapToasts[petTapToasts.length - 1]?.text;
                const choices = texts.filter((t) => t !== latest);
                const chosen = choices[Math.floor(Math.random() * choices.length)] ?? texts[0];
                pushFlavorToast(chosen);
              }
              return;
            }
            if (phase === 'happy') {
              const pool = ITEM_HAPPY_MESSAGES[itemId] ?? POST_PLAY_HAPPY_MESSAGES;
              const texts = pool.map((fn) => fn(activePet.customName));
              const latest = petTapToasts[petTapToasts.length - 1]?.text;
              const choices = texts.filter((t) => t !== latest);
              const chosen = choices[Math.floor(Math.random() * choices.length)] ?? texts[0];
              pushFlavorToast(chosen);
              return;
            }
            const pool = ITEM_INTERACT_MESSAGES[itemId] ?? ITEM_INTERACT_MESSAGES.default;
            const texts = pool.map((fn) => fn(activePet.customName));
            const latest = petTapToasts[petTapToasts.length - 1]?.text;
            const choices = texts.filter((t) => t !== latest);
            const chosen = choices[Math.floor(Math.random() * choices.length)] ?? texts[0];
            pushFlavorToast(chosen);
          }}
          onConsumeTreat={(itemId) => {
            void consumeTreat(profile.activePenId, itemId).then((res) => {
              if (!res) return;
              if (res.isFavourite) {
                pushFlavorToast(
                  `Favourite Treat! ${activePet.customName} is Well-Fed: +${res.bonusPerQuest} coins for ${res.questsRemaining} quests!`
                );
              } else {
                pushFlavorToast(
                  `Yum! ${activePet.customName} is Well-Fed: +${res.bonusPerQuest} coins for ${res.questsRemaining} quests!`
                );
              }
            });
          }}
          canEatTreat={(itemId) => {
            const boost = activePet.wellFedBoost;
            if (!boost || boost.questsRemaining <= 0) return true;
            const cfg = TREAT_CONFIG_BY_ID[itemId];
            if (!cfg) return false;
            const newQuests =
              cfg.favouriteSpecies === activePet.speciesId
                ? cfg.favouriteQuests
                : cfg.baseQuests;
            return newQuests > boost.questsRemaining;
          }}
          onRefuseTreat={() => {
            const rem = activePet.wellFedBoost?.questsRemaining ?? 0;
            pushFlavorToast(
              `${activePet.customName} is already Well-Fed (${rem} quests left), saving this treat for later!`
            );
          }}
          isDecorMode={decorArrangeMode}
          externalDecorDrag={externalDecorDrag}
          externalDecorDrop={externalDecorDrop}
          onExternalDecorDropHandled={() => setExternalDecorDrop(null)}
          onExternalDecorStateChange={(inBounds) => {
            decorDragInBoundsRef.current = inBounds;
            setDecorDragInBounds(inBounds);
          }}
          onPlaceDecorHotspot={(hotspotId: HotspotId, itemId: string) => {
            const nextHotspots = { ...(activePen.equippedSlots.placedHotspots ?? {}) };
            const nextFlipped = { ...(activePen.equippedSlots.placedHotspotsFlipped ?? {}) };
            // If this decoration was already placed elsewhere, move it cleanly
            for (const [k, v] of Object.entries(nextHotspots) as Array<[HotspotId, string | undefined]>) {
              if (v === itemId) {
                delete nextHotspots[k];
                delete nextFlipped[k];
              }
            }
            nextHotspots[hotspotId] = itemId;
            void setPlacedHotspots(profile.activePenId, nextHotspots, nextFlipped);
          }}
          onSwapDecorHotspot={(fromHid: HotspotId, toHid: HotspotId) => {
            const nextHotspots = { ...(activePen.equippedSlots.placedHotspots ?? {}) };
            const nextFlipped = { ...(activePen.equippedSlots.placedHotspotsFlipped ?? {}) };
            const fromItem = nextHotspots[fromHid];
            const toItem = nextHotspots[toHid];
            const fromFlip = nextFlipped[fromHid];
            const toFlip = nextFlipped[toHid];
            if (toItem) {
              nextHotspots[fromHid] = toItem;
            } else {
              delete nextHotspots[fromHid];
            }
            if (fromItem) {
              nextHotspots[toHid] = fromItem;
            } else {
              delete nextHotspots[toHid];
            }
            if (toFlip !== undefined) {
              nextFlipped[fromHid] = toFlip;
            } else {
              delete nextFlipped[fromHid];
            }
            if (fromFlip !== undefined) {
              nextFlipped[toHid] = fromFlip;
            } else {
              delete nextFlipped[toHid];
            }
            void setPlacedHotspots(profile.activePenId, nextHotspots, nextFlipped);
          }}
          onRemoveDecorHotspot={(hotspotId: HotspotId) => {
            const nextHotspots = { ...(activePen.equippedSlots.placedHotspots ?? {}) };
            const nextFlipped = { ...(activePen.equippedSlots.placedHotspotsFlipped ?? {}) };
            delete nextHotspots[hotspotId];
            delete nextFlipped[hotspotId];
            void setPlacedHotspots(profile.activePenId, nextHotspots, nextFlipped);
          }}
          onFlipDecorHotspot={(hotspotId: HotspotId) => {
            const nextHotspots = { ...(activePen.equippedSlots.placedHotspots ?? {}) };
            const nextFlipped = { ...(activePen.equippedSlots.placedHotspotsFlipped ?? {}) };
            nextFlipped[hotspotId] = !nextFlipped[hotspotId];
            void setPlacedHotspots(profile.activePenId, nextHotspots, nextFlipped);
          }}
          onPlaceFreeDecor={(itemId: string, x: number, y: number) => {
            const current = activePen.equippedSlots.placedDecor ?? [];
            const existing = current.find((d) => d.itemId === itemId);
            const next = [
              ...current.filter((d) => d.itemId !== itemId),
              { itemId, x, y, flipped: existing?.flipped ?? false },
            ];
            void setPlacedDecor(profile.activePenId, next);
          }}
          onMoveFreeDecor={(itemId: string, x: number, y: number) => {
            const current = activePen.equippedSlots.placedDecor ?? [];
            const existing = current.find((d) => d.itemId === itemId);
            if (existing) {
              const next = [
                ...current.filter((d) => d.itemId !== itemId),
                { ...existing, x, y },
              ];
              void setPlacedDecor(profile.activePenId, next);
            } else {
              // Migrating from a legacy standing/rug hotspot
              const legacyEntry = Object.entries(
                activePen.equippedSlots.placedHotspots ?? {}
              ).find(([, v]) => v === itemId);
              const legacyFlipped = legacyEntry
                ? Boolean(
                    activePen.equippedSlots.placedHotspotsFlipped?.[
                      legacyEntry[0] as HotspotId
                    ]
                  )
                : false;
              void setPlacedDecor(profile.activePenId, [
                ...current,
                { itemId, x, y, flipped: legacyFlipped },
              ]);
            }
          }}
          onRemoveFreeDecor={(itemId: string) => {
            const current = activePen.equippedSlots.placedDecor ?? [];
            const next = current.filter((d) => d.itemId !== itemId);
            void setPlacedDecor(profile.activePenId, next);
          }}
          onFlipFreeDecor={(itemId: string) => {
            const current = activePen.equippedSlots.placedDecor ?? [];
            const existing = current.find((d) => d.itemId === itemId);
            if (existing) {
              const next = [
                ...current.filter((d) => d.itemId !== itemId),
                { ...existing, flipped: !existing.flipped },
              ];
              void setPlacedDecor(profile.activePenId, next);
            } else {
              // Migrating from legacy hotspot if needed
              const legacyEntry = Object.entries(
                activePen.equippedSlots.placedHotspots ?? {}
              ).find(([, v]) => v === itemId);
              const legacyFlipped = legacyEntry
                ? Boolean(
                    activePen.equippedSlots.placedHotspotsFlipped?.[
                      legacyEntry[0] as HotspotId
                    ]
                  )
                : false;
              const isRug = SHOP_ITEMS_BY_ID[itemId]?.slot === 'floor_rug';
              void setPlacedDecor(profile.activePenId, [
                ...current,
                {
                  itemId,
                  x: 600,
                  y: isRug ? 667 : 580,
                  flipped: !legacyFlipped,
                },
              ]);
            }
          }}
          onEnterDecorMode={() => setDecorArrangeMode(true)}
          onExitDecorMode={() => {
            setDecorArrangeMode(false);
            setIsDraggingArenaDecor(false);
            setIsOverDecorBox(false);
          }}
          decorBoxDropRectRef={decorButtonRef}
          onDecorDragStateChange={(isDragging, overBox) => {
            setIsDraggingArenaDecor(isDragging);
            setIsOverDecorBox(overBox);
          }}
          externalTreatDrag={externalTreatDrag}
          externalTreatDrop={externalTreatDrop}
          onExternalTreatDropHandled={() => setExternalTreatDrop(null)}
          onExternalTreatStateChange={(inBounds, isEating) => {
            treatDragInBoundsRef.current = inBounds;
            treatDragEatingRef.current = isEating;
            setTreatDragInBounds(inBounds);
            setTreatDragEating(isEating);
          }}
          activeToys={activePen.activeToys ?? []}
          externalToyDrag={externalToyDrag}
          externalToyDrop={externalToyDrop}
          onExternalToyDropHandled={() => setExternalToyDrop(null)}
          onExternalToyStateChange={(inBounds) => {
            toyDragInBoundsRef.current = inBounds;
            setToyDragInBounds(inBounds);
          }}
          onToyDragStateChange={(isDragging, overBox) => {
            setIsDraggingArenaToy(isDragging);
            setIsOverToyBox(overBox);
          }}
          onSetToyPosition={(itemId, x, y, rotation) => {
            void setToyPosition(profile.activePenId, itemId, x, y, rotation);
          }}
          onPutToyAway={(itemId) => {
            void putToyAway(profile.activePenId, itemId);
          }}
          onPickUpToy={(itemId, clientX, clientY) => {
            soundEngine.playTap();
            toyDragInBoundsRef.current = true;
            isOverToyBoxRef.current = false;
            toyStartClientRef.current = { x: clientX, y: clientY };
            toyPointerHistRef.current = [
              { x: clientX, y: clientY, t: performance.now() },
            ];
            setExternalToyDrag({ itemId, clientX, clientY });
          }}
          toyBoxDropRectRef={toyBoxButtonRef}
        />
        {(hatchAnim !== null || dailyChestStage !== null) && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 z-20 pointer-events-none bg-white transition-opacity duration-700 ${
              hatchAnim === 'flash_in' || dailyChestStage === 'flash_in'
                ? 'opacity-100'
                : 'opacity-0'
            }`}
          />
        )}
        {/* Floating dragged treat/toy/decor previews inside dioramaContainerRef so they stay visible in fullscreen & over black side bars */}
        {externalTreatDrag && !treatDragInBounds && !treatDragEating && (() => {
          const item = SHOP_ITEMS_BY_ID[externalTreatDrag.itemId];
          if (!item?.imageUrl) return null;
          return (
            <img
              src={item.imageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none fixed z-50 w-16 h-16 object-contain drop-shadow-lg -translate-x-1/2 -translate-y-1/2"
              style={{
                left: externalTreatDrag.clientX,
                top: externalTreatDrag.clientY,
              }}
            />
          );
        })()}

        {externalToyDrag && !toyDragInBounds && (() => {
          const item = SHOP_ITEMS_BY_ID[externalToyDrag.itemId];
          if (!item?.imageUrl) return null;
          return (
            <img
              src={item.imageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none fixed z-50 w-16 h-16 object-contain drop-shadow-lg -translate-x-1/2 -translate-y-1/2"
              style={{
                left: externalToyDrag.clientX,
                top: externalToyDrag.clientY,
              }}
            />
          );
        })()}

        {externalDecorDrag && !decorDragInBounds && (() => {
          const item = SHOP_ITEMS_BY_ID[externalDecorDrag.itemId];
          if (!item?.imageUrl) return null;
          return (
            <img
              src={item.imageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none fixed z-50 w-16 h-16 object-contain drop-shadow-lg -translate-x-1/2 -translate-y-1/2"
              style={{
                left: externalDecorDrag.clientX,
                top: externalDecorDrag.clientY,
              }}
            />
          );
        })()}
        </div>
      </div>

      {/* Standalone Elemental Styles Progress */}
      <TrophyStandCard
        earnedRelics={profile.earnedRelics}
        factStats={state.factStats}
        attempts={state.attempts}
        activePet={activePet}
        onOpenStyles={() => setStylesOpen(true)}
        onOpenTrophies={() => navigate('atlas')}
      />

      {/* Daily Chest Streak */}
      {(() => {
        const currentDay = Math.max(
          1,
          Math.min(DAILY_STREAK_REWARDS.length, profile.dailyBonusStreak ?? 1)
        );
        const today = systemClock.todayDateString();
        const isChestOpeningOrOpened =
          dailyChestStage === 'opening' ||
          dailyChestStage === 'celebrating' ||
          dailyChestStage === 'fading' ||
          (dailyChestStage === null && state.dailyBonusCoins === 0);
        const claimedToday = profile.lastDailyChestDate === today && isChestOpeningOrOpened;
        const isEgg = getPetEggStage(activePet) !== null;
        return (
          <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-200/80 dark:border-neutral-800 p-3.5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <img
                  src="/assets/props/chest_open.png"
                  alt=""
                  className="w-6 h-6 object-contain shrink-0"
                />
                <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                  Daily Chest Streak
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold border ${
                    claimedToday
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : isEgg
                      ? 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {claimedToday
                    ? 'Claimed today ✓'
                    : isEgg
                    ? 'Hatch egg to unlock'
                    : 'Complete 1 quest today'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDailyChestGuideOpen(true)}
                aria-label="How Daily Chest Streak works"
                title="How Daily Chest Streak works"
                className="h-8 w-8 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-600 dark:text-neutral-300 hover:border-amber-400 flex items-center justify-center transition-colors"
              >
                ?
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAILY_STREAK_REWARDS.map((coins, idx) => {
                const day = idx + 1;
                const isReached = day < currentDay || (day === 7 && currentDay >= 7);
                const isCurrent = day === currentDay && day < 7;
                return (
                  <div
                    key={day}
                    className={`rounded-xl border py-1.5 px-1 flex flex-col items-center gap-0.5 transition-colors ${
                      isCurrent
                        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-100 shadow-xs'
                        : isReached
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                        : 'bg-neutral-50 dark:bg-neutral-800/70 border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <span className="text-[10px] font-bold">
                      {day === 7 ? 'Day 7+' : `Day ${day}`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-black">
                      <GameIcon name="coin" className="w-3.5 h-3.5" />
                      <span>{coins}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      <PetStyleModal
        isOpen={stylesOpen}
        onClose={() => setStylesOpen(false)}
      />

      <Modal
        open={pantryHelpOpen}
        onClose={() => {
          setPantryHelpOpen(false);
          if (postHatchTourActive) {
            setToyBoxHelpOpen(true);
          }
        }}
        title="Treat Pantry"
      >
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-center">
            <GameIcon name="pantry" className="w-20 h-20" />
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Buy treats in the <strong className="font-black text-neutral-900 dark:text-neutral-100">Treats</strong> tab of the Shop to stock your habitat&apos;s Pantry!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Toss to Feed:</strong> Drag a treat into the habitat and release it to toss it onto the ground for your companion to eat.
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Hand-Feed:</strong> Drag a treat into the habitat and hold it still, and your companion will walk up and eat it right out of your hand!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Well-Fed Bonus:</strong> Feeding a treat grants extra bonus coins on completed maths quests (scaled by quest length). Higher-tier treats and secret favourite treats last for more quests!
          </p>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setPantryHelpOpen(false);
              if (postHatchTourActive) {
                setToyBoxHelpOpen(true);
              }
            }}
          >
            {postHatchTourActive ? 'Next: Toy Box' : 'Got It!'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={toyBoxHelpOpen}
        onClose={() => {
          setToyBoxHelpOpen(false);
          if (postHatchTourActive) {
            setDecorHelpOpen(true);
          }
        }}
        title="Toy Box"
      >
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-center">
            <GameIcon name="toybox" className="w-20 h-20" />
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Buy toys in the <strong className="font-black text-neutral-900 dark:text-neutral-100">Toys</strong> tab of the Shop to keep them in your habitat&apos;s Toy Box!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Drag &amp; Play:</strong> Drag a toy out of the Toy Box into the habitat. Toss balls for your companion to fetch, or waggle wands &amp; ribbons to make them happy!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Put Away:</strong> Drag any toy from the habitat back onto the Toy Box icon at the top-left to tidy it away.
          </p>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setToyBoxHelpOpen(false);
              if (postHatchTourActive) {
                setDecorHelpOpen(true);
              }
            }}
          >
            {postHatchTourActive ? 'Next: Decorations' : 'Got It!'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={decorHelpOpen}
        onClose={() => {
          setDecorHelpOpen(false);
          setPostHatchTourActive(false);
        }}
        title="Decorations"
      >
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-center">
            <GameIcon name="decor" className="w-20 h-20" />
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Buy decorations in the <strong className="font-black text-neutral-900 dark:text-neutral-100">Decor</strong> tab of the Shop to boost your habitat&apos;s Cozy Level!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Drag to Place:</strong> Drag any Floor Rug or Standing Decor anywhere onto the floor (bottom 30%), or Hanging Decor across the top!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong className="font-black text-neutral-900 dark:text-neutral-100">Edit &amp; Remove:</strong> Press and hold any placed decoration to drag it around, tap <strong className="font-black text-neutral-900 dark:text-neutral-100">⇄</strong> to flip it, drag it onto the Decorations icon to put it away, or tap anywhere empty when finished!
          </p>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setDecorHelpOpen(false);
              setPostHatchTourActive(false);
            }}
          >
            Got It!
          </Button>
        </div>
      </Modal>

      <Modal
        open={dailyChestGuideOpen}
        onClose={() => {
          setDailyChestGuideOpen(false);
          if (!profile.settings.dailyChestGuideSeen) {
            void updateSettings({ dailyChestGuideSeen: true });
          }
        }}
        title="Daily Treasure Chest"
      >
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-center gap-4">
            <img
              src="/assets/props/chest_key.png"
              alt="Daily Treasure Key"
              className="w-16 h-16 object-contain -scale-x-100 -rotate-12"
            />
            <img
              src="/assets/props/chest_open.png"
              alt="Open Treasure Chest"
              className="w-28 h-28 object-contain"
            />
          </div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Complete your first maths quest each day with a hatched creature to find a golden key and unlock your Daily Treasure Chest for bonus coins!
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Come back on days in a row to build your daily streak from <strong>15 coins</strong> up to <strong>60 coins</strong> per day:
          </p>
          <div className="grid grid-cols-7 gap-1.5">
            {DAILY_STREAK_REWARDS.map((coins, idx) => {
              const day = idx + 1;
              const currentDay = Math.max(1, profile.dailyBonusStreak ?? 1);
              const isPast = day < currentDay || (day === 7 && currentDay >= 7);
              const isCurrent = day === currentDay && day < 7;
              return (
                <div
                  key={day}
                  className={`rounded-xl border py-2 px-1 flex flex-col items-center gap-0.5 ${
                    isCurrent
                      ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-100 shadow-xs'
                      : isPast
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                      : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <span className="text-[10px] font-bold opacity-80">
                    {day === 7 ? 'Day 7+' : `Day ${day}`}
                  </span>
                  <span className="text-xs font-black">{coins}</span>
                </div>
              );
            })}
          </div>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setDailyChestGuideOpen(false);
              if (!profile.settings.dailyChestGuideSeen) {
                void updateSettings({ dailyChestGuideSeen: true });
              }
            }}
          >
            Got It!
          </Button>
        </div>
      </Modal>

      <Modal
        open={
          state.justUnlockedVariants.length > 0 &&
          hatchAnim === null &&
          !state.justHatchedPetId
        }
        onClose={clearJustUnlockedVariants}
        title={
          state.justUnlockedVariants.length === 1
            ? 'New Elemental Style Unlocked!'
            : 'New Elemental Styles Unlocked!'
        }
      >
        {(() => {
          const latestVariant =
            state.justUnlockedVariants[state.justUnlockedVariants.length - 1] ?? 'base';
          return (
            <div className="space-y-4 text-center">
              <div className="flex justify-center">
                <PetActorSvg
                  speciesId={activePet.speciesId}
                  variant={latestVariant}
                  size={150}
                  isCelebrating
                />
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {state.justUnlockedVariants.map((variantId) => {
                  const meta = PET_VARIANTS.find((v) => v.id === variantId);
                  return (
                    <span
                      key={variantId}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-neutral-800 border border-amber-300 dark:border-amber-600 px-3 py-1 text-sm font-black text-neutral-900 dark:text-neutral-100"
                    >
                      {meta && (
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                      )}
                      <span>{meta?.label ?? variantId}</span>
                    </span>
                  );
                })}
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                You earned enough Trophy Points to unlock a new look for your companions!
              </p>
              <div className="flex gap-2.5 pt-1">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={clearJustUnlockedVariants}
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  className="flex-[2]"
                  onClick={() => {
                    clearJustUnlockedVariants();
                    setStylesOpen(true);
                  }}
                >
                  Open Styles
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {(manualEggGuideOpen ||
        (getPetEggStage(activePet) !== null && !profile.settings.eggHatchGuideSeen)) && (
        <EggHatchTutorial
          speciesId={activePet.speciesId}
          petName={activePet.customName}
          questsCompleted={activePet.hatchQuestsCompleted ?? 0}
          onClose={() => {
            setManualEggGuideOpen(false);
            if (!profile.settings.eggHatchGuideSeen) {
              void updateSettings({ eggHatchGuideSeen: true });
            }
          }}
          onStartPractice={() => {
            setManualEggGuideOpen(false);
            if (!profile.settings.eggHatchGuideSeen) {
              void updateSettings({ eggHatchGuideSeen: true });
            }
            navigate('practice');
          }}
        />
      )}

      <ShopDrawer />
    </div>
  );
};
