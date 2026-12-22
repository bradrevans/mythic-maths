import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { PEN_LIST } from '../data/pens';
import { systemClock } from '../engine/clock';
import { DAILY_STREAK_REWARDS } from '../engine/economy';
import {
  getPetEggShakeLevel,
  getPetEggStage,
  PET_VARIANTS,
} from '../engine/petVariants';
import { PenId, SpeciesId } from '../engine/types';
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
    (n) => `${n} bats the Acorn Ball and chases its bounce!`,
    (n) => `Boing! ${n} pounces on the Acorn Ball!`,
    (n) => `${n} nudges the Acorn Ball across the habitat!`,
  ],
  toy_ember_ball: [
    (n) => `${n} leaps after the glowing Ember Ball!`,
    (n) => `Whoosh! ${n} swats the Ember Ball into a fiery bounce!`,
    (n) => `${n} can't get enough of the bouncy Ember Ball!`,
  ],
  toy_bouncy_orb: [
    (n) => `${n} hops excitedly after the bouncing orb!`,
    (n) => `Boing! ${n} bats the bouncy orb into the air!`,
  ],
  toy_celestial_orb: [
    (n) => `${n} gazes in wonder at the floating Celestial Orb!`,
    (n) => `The Celestial Orb shimmers as ${n} bats at its starlight!`,
    (n) => `${n} chases the levitating Celestial Orb!`,
  ],
  toy_feather_wand: [
    (n) => `${n} leaps high to swat the fluttering Feather Wand!`,
    (n) => `Swish! ${n} pounces right at the Feather Wand!`,
    (n) => `${n} tracks every swoop of the Feather Wand!`,
  ],
  toy_spark_ribbon: [
    (n) => `${n} spins and leaps after the twirling Spark Ribbon!`,
    (n) => `Dazzling! ${n} tries to catch the sparkling ribbon!`,
    (n) => `${n} bounds playfully through the Spark Ribbon trails!`,
  ],
  treat_ember_berry: [
    (n) => `${n} happily munches the warm Ember Berry!`,
    (n) => `Yum! ${n} savors the spicy-sweet Ember Berry!`,
    (n) => `${n} does a joyful wiggle after tasting the Ember Berry!`,
  ],
  treat_cloud_puff: [
    (n) => `${n} nibbles the fluffy Cloud Puff!`,
    (n) => `So light and sweet! ${n} loves the Cloud Puff!`,
    (n) => `${n} bounces happily after a bite of Cloud Puff!`,
  ],
  treat_star_fruit: [
    (n) => `${n} gobbles up a sparkling bite of Star Fruit!`,
    (n) => `Cosmic crunch! ${n} beams over the Star Fruit!`,
    (n) => `${n} twinkles with delight after eating Star Fruit!`,
  ],
  default: [
    (n) => `${n} pounces playfully on its favorite toy!`,
    (n) => `${n} is having a blast playing!`,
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
  const chestSequenceRunningRef = useRef(false);
  const chestTimersRef = useRef<number[]>([]);
  const celebrateTimerRef = useRef<number | null>(null);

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
                className="inline-flex items-center leading-5 rounded-full bg-rose-50 dark:bg-rose-900/40 border border-rose-200 dark:border-rose-700 px-3 py-0.5 text-xs font-extrabold text-rose-700 dark:text-rose-200"
              >
                💖 Cozy Lv.{activePen.cozyLevel} · Decorate
              </span>
              <span
                title="Bond Level increases every 20 maths questions you practice with this companion"
                className="inline-flex items-center leading-5 rounded-full bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-700 px-3 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-200"
              >
                🤝 Bond Lv.{activePet.bondLevel} · Practice
              </span>
              {(() => {
                const eggStage = getPetEggStage(activePet);
                if (!eggStage) return null;
                const done = activePet.hatchQuestsCompleted ?? 0;
                return (
                  <button
                    type="button"
                    onClick={() => setManualEggGuideOpen(true)}
                    title="Complete 3 maths quests to hatch your companion! Tap for guide"
                    className="inline-flex items-center leading-5 rounded-full bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-600 px-3 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 hover:brightness-95 transition-colors"
                  >
                    🥚 Egg · {done}/3 Quests to Hatch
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
            ? 'relative z-50 overflow-hidden rounded-3xl'
            : 'relative'
        }
      >
        {dailyChestStage === null && hatchAnim === null && (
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
            if (phase === 'happy') {
              const texts = POST_PLAY_HAPPY_MESSAGES.map((fn) => fn(activePet.customName));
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
                    <span className="text-xs font-black">🪙 {coins}</span>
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
