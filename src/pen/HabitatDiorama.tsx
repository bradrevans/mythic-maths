import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { isDecorationItem, SHOP_ITEMS_BY_ID } from '../data/shopCatalog';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import {
  ActiveToyPlacement,
  AttemptRecord,
  EquippedSlots,
  FactStatsSummary,
  HotspotId,
  PenId,
  PetVariant,
  PlacedDecorItem,
  SpeciesId,
} from '../engine/types';
import { LayeredSkyBackdrop } from './LayeredSkyBackdrop';
import { ToyInteractiveSlot } from './ToyInteractiveSlot';

export const HOTSPOT_COORDS: Record<
  HotspotId,
  { x: number; y: number; side: 'left' | 'right'; label: string }
> = {
  left_front: { x: 85, y: 495, side: 'left', label: 'Left Front' },
  left_mid: { x: 245, y: 545, side: 'left', label: 'Left Mid' },
  left_back: { x: 295, y: 445, side: 'left', label: 'Left Back' },
  right_back: { x: 770, y: 445, side: 'right', label: 'Right Back' },
  right_mid: { x: 820, y: 545, side: 'right', label: 'Right Mid' },
  right_front: { x: 980, y: 495, side: 'right', label: 'Right Front' },
  floor_rug: { x: 410, y: 515, side: 'left', label: 'Center Rug' },
  hanging_top: { x: 0, y: 0, side: 'left', label: 'Top Hanging' },
};

function getCompatibleHotspotsForItem(itemId: string): HotspotId[] {
  const item = SHOP_ITEMS_BY_ID[itemId];
  if (!item) return [];
  if (item.slot === 'floor_rug') return ['floor_rug'];
  if (item.slot === 'hanging_decor') return ['hanging_top'];
  if (item.slot === 'standing_decor') {
    return [
      'left_front',
      'left_mid',
      'left_back',
      'right_back',
      'right_mid',
      'right_front',
    ];
  }
  return [];
}

const DECOR_MIN_X = 75;
const DECOR_MAX_X = 1125;
const DECOR_MIN_Y = 555;
const DECOR_MAX_Y = 716;

function isRugDecor(itemId: string): boolean {
  return SHOP_ITEMS_BY_ID[itemId]?.slot === 'floor_rug';
}

function getDecorRenderBox(itemId: string): { width: number; height: number } {
  if (isRugDecor(itemId)) {
    return { width: 380, height: 152 };
  }
  const s = getDecorRenderSize(itemId);
  return { width: s, height: s };
}

function clampFreeDecorCoords(
  x: number,
  y: number,
  itemId?: string
): { x: number; y: number } {
  const isRug = itemId ? isRugDecor(itemId) : false;
  const minX = isRug ? 140 : DECOR_MIN_X;
  const maxX = isRug ? 1060 : DECOR_MAX_X;
  const minY = isRug ? 585 : DECOR_MIN_Y;
  const maxY = isRug ? 718 : DECOR_MAX_Y;
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
}

function getSvgContentRect(svg: SVGSVGElement): {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
} {
  const rect = svg.getBoundingClientRect();
  const targetAspect = 1200 / 720;
  const actualAspect = rect.width / Math.max(1, rect.height);
  if (actualAspect > targetAspect) {
    const w = rect.height * targetAspect;
    const left = rect.left + (rect.width - w) / 2;
    return {
      left,
      top: rect.top,
      right: left + w,
      bottom: rect.bottom,
      width: w,
      height: rect.height,
    };
  }
  const h = rect.width / targetAspect;
  const top = rect.top + (rect.height - h) / 2;
  return {
    left: rect.left,
    top,
    right: rect.right,
    bottom: top + h,
    width: rect.width,
    height: h,
  };
}

function getDecorRenderSize(itemId: string): number {
  if (itemId === 'decor_birdbath') return 185;
  if (itemId === 'decor_bonsai') return 165;
  if (itemId === 'decor_willow_basket') return 155;
  if (itemId === 'decor_cushion_cloud') return 145;
  if (itemId === 'decor_campfire') return 145;
  if (itemId === 'decor_amethyst_cluster') return 145;
  if (itemId === 'decor_flower_pot') return 145;
  if (itemId === 'decor_bell_chime') return 140;
  if (itemId === 'decor_glowshrooms') return 135;
  if (itemId === 'decor_storybook_stack') return 130;
  if (itemId === 'decor_terrarium_jar') return 125;
  if (itemId === 'decor_snowglobe') return 120;
  return 150;
}

function getHotspotCenter(hid: HotspotId): { x: number; y: number } {
  if (hid === 'floor_rug') return { x: 600, y: 591 };
  if (hid === 'hanging_top') return { x: 600, y: 120 };
  const c = HOTSPOT_COORDS[hid];
  return { x: c.x + 68, y: c.y + 68 };
}

function isBallToy(itemId: string): boolean {
  return (
    itemId === 'toy_acorn_ball' ||
    itemId === 'toy_ember_ball' ||
    itemId === 'toy_bouncy_orb' ||
    itemId === 'toy_celestial_orb'
  );
}

function isWandToy(itemId: string): boolean {
  return itemId === 'toy_feather_wand' || itemId === 'toy_spark_ribbon';
}

function getHotspotAnimClass(itemId: string, isActive: boolean): string {
  if (!isActive) return '';
  if (isBallToy(itemId)) {
    return 'animate-toyBallBounce';
  }
  if (itemId === 'toy_celestial_orb') return 'animate-toyOrbFloat';
  if (itemId === 'toy_feather_wand') return 'animate-toyWandFlutter';
  if (itemId === 'toy_spark_ribbon') return 'animate-toyRibbonTwirl';
  if (itemId.startsWith('treat_')) {
    return 'animate-treatNibble';
  }
  return 'animate-gentleHop';
}

function getHotspotShadowAnimClass(itemId: string, isActive: boolean): string {
  if (!isActive) return '';
  if (isBallToy(itemId)) {
    return 'animate-shadowBallBounce';
  }
  if (itemId === 'toy_celestial_orb') return 'animate-shadowOrbFloat';
  if (itemId === 'toy_feather_wand') return 'animate-shadowWandFlutter';
  if (itemId === 'toy_spark_ribbon') return 'animate-shadowRibbonTwirl';
  if (itemId.startsWith('treat_')) {
    return 'animate-shadowTreatNibble';
  }
  return 'animate-shadowHop';
}

const SPECIES_SHADOW_CONFIG: Record<
  SpeciesId,
  { cy: number; rx: number; ry: number }
> = {
  dragon: { cy: 204, rx: 82, ry: 20 },
  gryphon: { cy: 206, rx: 84, ry: 20 },
  unicorn: { cy: 208, rx: 82, ry: 20 },
  phoenix: { cy: 214, rx: 84, ry: 21 },
};

interface HabitatDioramaProps {
  penId: PenId;
  speciesId: SpeciesId;
  equippedSlots: EquippedSlots;
  earnedRelics: string[];
  factStats?: Record<string, FactStatsSummary>;
  attempts?: AttemptRecord[];
  isYawning?: boolean;
  isCelebrating?: boolean;
  onTapPet?: () => void;
  onTapEgg?: () => void;
  variant?: PetVariant;
  eggStage?: 1 | 2 | 3 | null;
  eggShakeLevel?: 0 | 1 | 2;
  dailyChestStage?:
    | null
    | 'entering_start'
    | 'entering'
    | 'looking'
    | 'flash_in'
    | 'opening'
    | 'celebrating'
    | 'fading';
  dailyBonusCoins?: number;
  dailyChestClaimedToday?: boolean;
  onTapChest?: (isOpen: boolean) => void;
  onInteractItem?: (itemId: string, phase: 'play' | 'happy') => void;
  onConsumeTreat?: (itemId: string) => void;
  canEatTreat?: (itemId: string) => boolean;
  onRefuseTreat?: (itemId: string) => void;
  externalTreatDrag?: { itemId: string; clientX: number; clientY: number } | null;
  externalTreatDrop?: {
    itemId: string;
    clientX: number;
    clientY: number;
    vx: number;
    vy: number;
    id: number;
  } | null;
  onExternalTreatDropHandled?: () => void;
  onExternalTreatStateChange?: (inBounds: boolean, isEating: boolean) => void;
  isDecorMode?: boolean;
  externalDecorDrag?: { itemId: string; clientX: number; clientY: number } | null;
  externalDecorDrop?: {
    itemId: string;
    clientX: number;
    clientY: number;
    id: number;
  } | null;
  onExternalDecorDropHandled?: () => void;
  onExternalDecorStateChange?: (inBounds: boolean) => void;
  onPlaceDecorHotspot?: (hotspotId: HotspotId, itemId: string) => void;
  onSwapDecorHotspot?: (fromHotspotId: HotspotId, toHotspotId: HotspotId) => void;
  onRemoveDecorHotspot?: (hotspotId: HotspotId) => void;
  onFlipDecorHotspot?: (hotspotId: HotspotId) => void;
  onPlaceFreeDecor?: (itemId: string, x: number, y: number) => void;
  onMoveFreeDecor?: (itemId: string, x: number, y: number) => void;
  onRemoveFreeDecor?: (itemId: string) => void;
  onFlipFreeDecor?: (itemId: string) => void;
  onEnterDecorMode?: () => void;
  onExitDecorMode?: () => void;
  decorBoxDropRectRef?: React.RefObject<HTMLButtonElement | null>;
  onDecorDragStateChange?: (isDragging: boolean, isOverDecorBox: boolean) => void;
  activeToys?: ActiveToyPlacement[];
  externalToyDrag?: { itemId: string; clientX: number; clientY: number } | null;
  externalToyDrop?: {
    itemId: string;
    clientX: number;
    clientY: number;
    startClientX?: number;
    startClientY?: number;
    vx: number;
    vy: number;
    id: number;
  } | null;
  onExternalToyDropHandled?: () => void;
  onExternalToyStateChange?: (inBounds: boolean) => void;
  onToyDragStateChange?: (isDragging: boolean, isOverToyBox: boolean) => void;
  onSetToyPosition?: (itemId: string, x: number, y: number, rotation?: number) => void;
  onPutToyAway?: (itemId: string) => void;
  onPickUpToy?: (itemId: string, clientX: number, clientY: number) => void;
  toyBoxDropRectRef?: React.RefObject<HTMLButtonElement | null>;
}

export const HabitatDiorama: React.FC<HabitatDioramaProps> = ({
  penId,
  speciesId,
  equippedSlots,
  earnedRelics,
  isYawning = false,
  isCelebrating = false,
  onTapPet,
  onTapEgg,
  variant = 'base',
  eggStage = null,
  eggShakeLevel = 0,
  dailyChestStage = null,
  dailyBonusCoins = 0,
  dailyChestClaimedToday = false,
  onTapChest,
  onInteractItem,
  onConsumeTreat,
  canEatTreat,
  onRefuseTreat,
  externalTreatDrag = null,
  externalTreatDrop = null,
  onExternalTreatDropHandled,
  onExternalTreatStateChange,
  isDecorMode = false,
  externalDecorDrag = null,
  externalDecorDrop = null,
  onExternalDecorDropHandled,
  onExternalDecorStateChange,
  onPlaceDecorHotspot,
  onSwapDecorHotspot,
  onRemoveDecorHotspot,
  onFlipDecorHotspot,
  onPlaceFreeDecor,
  onMoveFreeDecor,
  onRemoveFreeDecor,
  onFlipFreeDecor,
  onEnterDecorMode,
  onExitDecorMode,
  decorBoxDropRectRef,
  onDecorDragStateChange,
  activeToys = [],
  externalToyDrag = null,
  externalToyDrop = null,
  onExternalToyDropHandled,
  onExternalToyStateChange,
  onToyDragStateChange,
  onSetToyPosition,
  onPutToyAway,
  onPickUpToy,
  toyBoxDropRectRef,
}) => {
  const [activeInteraction, setActiveInteraction] = useState<{
    hotspotId: HotspotId | null;
    itemId: string;
    phase: 'walking' | 'playing' | 'happy';
  } | null>(null);
  const [feedingTreat, setFeedingTreat] = useState<{
    itemId: string;
    x: number;
    y: number;
    rotation: number;
    mode: 'held' | 'airborne' | 'eating';
    biteStage: 0 | 1 | 2 | 3;
    petPhase: 'walking' | 'waiting' | 'eating' | 'happy';
  } | null>(null);
  const [heldToyPreview, setHeldToyPreview] = useState<{
    itemId: string;
    x: number;
    y: number;
    rotation: number;
  } | null>(null);
  const [heldDecorPreview, setHeldDecorPreview] = useState<{
    itemId: string;
    x: number;
    y: number;
    nearestHotspot: HotspotId | null;
  } | null>(null);
  const [draggingDecor, setDraggingDecor] = useState<{
    fromHotspotId: HotspotId;
    itemId: string;
    x: number;
    y: number;
    nearestHotspot: HotspotId;
  } | null>(null);
  const draggingDecorRef = useRef(draggingDecor);
  draggingDecorRef.current = draggingDecor;
  const [draggingFreeDecor, setDraggingFreeDecor] = useState<{
    itemId: string;
    x: number;
    y: number;
  } | null>(null);
  const draggingFreeDecorRef = useRef(draggingFreeDecor);
  draggingFreeDecorRef.current = draggingFreeDecor;
  const [optimisticRemovedDecor, setOptimisticRemovedDecor] = useState<string[]>([]);
  const [optimisticMovedDecor, setOptimisticMovedDecor] = useState<
    Record<string, { x: number; y: number }>
  >({});
  useEffect(() => {
    setOptimisticRemovedDecor([]);
    setOptimisticMovedDecor({});
  }, [equippedSlots.placedDecor, equippedSlots.placedHotspots]);
  const [optimisticToyPos, setOptimisticToyPos] = useState<
    Record<string, { x: number; y: number; rotation?: number }>
  >({});
  useEffect(() => {
    setOptimisticToyPos({});
  }, [activeToys]);
  const decorLongPressRef = useRef<{
    timerId: number;
    pointerId: number;
    clientX: number;
    clientY: number;
  } | null>(null);
  const suppressNextGroundTapRef = useRef(false);
  const pendingExitDecorModeRef = useRef<{ x: number; y: number } | null>(null);
  const [draggedToy, setDraggedToy] = useState<{
    hotspotId?: HotspotId;
    fromActiveToy?: boolean;
    itemId: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    isDragging: boolean;
  } | null>(null);
  const [groundTapPhase, setGroundTapPhase] = useState<'walking' | null>(null);
  const [carriedWand, setCarriedWand] = useState<{ itemId: string; rotation: number } | null>(null);
  const [isChasingBall, setIsChasingBall] = useState(false);
  const chasingBallRef = useRef<{ x: number; y: number } | null>(null);
  const [groundTapRipple, setGroundTapRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const [petPos, setPetPos] = useState<{ x: number; y: number }>({ x: 485, y: 390 });
  const [petFacingRight, setPetFacingRight] = useState(false);
  const [isIdleWalking, setIsIdleWalking] = useState(false);
  const [chestRattling, setChestRattling] = useState(false);
  const [walkStep, setWalkStep] = useState<0 | 1>(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const petPosRef = useRef(petPos);
  petPosRef.current = petPos;
  const interactTimersRef = useRef<number[]>([]);
  const idleWalkTimerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const draggedToyRef = useRef(draggedToy);
  draggedToyRef.current = draggedToy;
  const feedingTreatRef = useRef(feedingTreat);
  feedingTreatRef.current = feedingTreat;
  const externalTreatDragRef = useRef(externalTreatDrag);
  externalTreatDragRef.current = externalTreatDrag;
  const stillAnchorRef = useRef<{ x: number; y: number } | null>(null);
  const handFeedTimerRef = useRef<number | null>(null);
  const lastHandledDropIdRef = useRef<number | null>(null);
  const lastHandledToyDropIdRef = useRef<number | null>(null);
  const lastHandledDecorDropIdRef = useRef<number | null>(null);
  const toyBoxDropRef = useRef<number | null>(null);
  const heldToyPreviewRef = useRef(heldToyPreview);
  heldToyPreviewRef.current = heldToyPreview;
  const wandFollowTimeRef = useRef(0);
  const wandSpringRef = useRef({ target: 0, rot: 0, vel: 0 });
  const treatSpringRef = useRef({ target: 0, rot: 0, vel: 0 });
  const activeToysRef = useRef(activeToys);
  activeToysRef.current = activeToys;
  const activeInteractionRef = useRef(activeInteraction);
  activeInteractionRef.current = activeInteraction;
  const draggedToyRef2 = useRef(draggedToy);
  draggedToyRef2.current = draggedToy;
  const feedTimersRef = useRef<number[]>([]);
  const feedRafRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerHistoryRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const rafPhysicsRef = useRef<number | null>(null);
  const wandTrackTimeRef = useRef<number>(0);

  const isWalking =
    dailyChestStage === 'entering' ||
    dailyChestStage === 'fading' ||
    isIdleWalking ||
    isChasingBall ||
    groundTapPhase === 'walking' ||
    activeInteraction?.phase === 'walking' ||
    feedingTreat?.petPhase === 'walking';
  useEffect(() => {
    if (!isWalking) {
      setWalkStep(0);
      return;
    }
    const id = window.setInterval(() => {
      setWalkStep((prev) => (prev === 0 ? 1 : 0));
    }, 550);
    return () => window.clearInterval(id);
  }, [isWalking]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handleTouchStart = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('[data-draggable-toy="true"], [data-draggable-decor="true"]')) {
        e.preventDefault();
      }
    };
    svg.addEventListener('touchstart', handleTouchStart, { passive: false });
    return () => {
      svg.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);

  // Gentle idle wandering & autonomous ball batting when the pet is awake
  useEffect(() => {
    if (
      eggStage !== null ||
      dailyChestStage !== null ||
      isDecorMode ||
      Boolean(heldDecorPreview) ||
      feedingTreat ||
      carriedWand ||
      externalTreatDrag ||
      externalToyDrag ||
      groundTapPhase !== null ||
      isYawning
    ) {
      return;
    }
    let loopTimerId: number | null = null;
    let cancelled = false;

    const scheduleLoop = (delayMs: number) => {
      if (cancelled) return;
      loopTimerId = window.setTimeout(() => {
        if (!cancelled) runNext();
      }, delayMs);
    };

    const runNext = () => {
      if (cancelled) return;
      if (activeInteractionRef.current || draggedToyRef2.current) {
        scheduleLoop(1800 + Math.round(Math.random() * 1400));
        return;
      }
      const balls = (activeToysRef.current ?? []).filter((t) => isBallToy(t.itemId));
      if (balls.length > 0) {
        const ball = balls[Math.floor(Math.random() * balls.length)];
        const nearLeftWall = ball.x < 240;
        const nearRightWall = ball.x > 960;
        const dir = nearLeftWall
          ? -1
          : nearRightWall
          ? 1
          : Math.random() < 0.5
          ? -1
          : 1;

        // Stand on the opposite side of the ball to the direction we're batting it
        const approachX =
          dir === 1
            ? Math.max(40, Math.min(920, Math.round(ball.x - 155)))
            : Math.max(40, Math.min(920, Math.round(ball.x + 35)));
        const approachY = Math.max(305, Math.min(435, Math.round(ball.y - 218)));
        const distToBall = Math.hypot(
          approachX - petPosRef.current.x,
          approachY - petPosRef.current.y
        );
        const walkMs = distToBall < 45 ? 180 : 1280;
        if (distToBall >= 45) {
          setPetFacingRight(ball.x >= petPosRef.current.x + 120);
          setPetPos({ x: approachX, y: approachY });
          setActiveInteraction({ hotspotId: null, itemId: ball.itemId, phase: 'walking' });
        }

        const tBat = window.setTimeout(() => {
          if (cancelled) return;
          soundEngine.playTap();
          let bx = ball.x;
          let by = ball.y;
          const rollStyle = Math.random();
          // Big energetic bats (especially near walls so it rebounds cleanly into the open arena)
          let bvx =
            nearLeftWall || nearRightWall
              ? dir * (460 + Math.random() * 220)
              : rollStyle < 0.35
              ? dir * (440 + Math.random() * 220)
              : rollStyle < 0.7
              ? dir * (310 + Math.random() * 170)
              : dir * (240 + Math.random() * 120);
          let bvy =
            nearLeftWall || nearRightWall
              ? -(290 + Math.random() * 140)
              : rollStyle < 0.35
              ? -(450 + Math.random() * 150)
              : rollStyle < 0.7
              ? -(260 + Math.random() * 110)
              : -(130 + Math.random() * 75);
          let brot = ball.rotation ?? 0;
          const groundY = Math.max(525, Math.min(585, ball.y));
          let lastTime = performance.now();

          // Celebrate right after batting while the ball rolls/bounces away
          setPetFacingRight(dir > 0);
          soundEngine.playCelebration();
          setActiveInteraction({ hotspotId: null, itemId: ball.itemId, phase: 'happy' });
          onInteractItem?.(ball.itemId, 'happy');
          const tHappyDone = window.setTimeout(() => {
            if (!cancelled) {
              setActiveInteraction(null);
            }
          }, 1200);
          interactTimersRef.current = [tHappyDone];

          const stepBat = (ts: number) => {
            const dt = Math.min(0.032, Math.max(0.004, (ts - lastTime) / 1000));
            lastTime = ts;

            bvy += 1750 * dt;
            bx += bvx * dt;
            by += bvy * dt;
            if (Math.abs(bvx) > 8) {
              brot += bvx * dt * 0.45;
            }

            if (bx < 65) {
              bx = 65;
              bvx = Math.abs(bvx) * 0.85;
            } else if (bx > 1135) {
              bx = 1135;
              bvx = -Math.abs(bvx) * 0.85;
            }
            if (by >= groundY) {
              by = groundY;
              if (Math.abs(bvy) > 120) {
                bvy = -Math.abs(bvy) * 0.52;
                bvx *= 0.86;
              } else {
                bvy = 0;
                bvx *= 0.92;
              }
            }

            setDraggedToy({
              fromActiveToy: true,
              itemId: ball.itemId,
              x: bx,
              y: by,
              vx: bvx,
              vy: bvy,
              rotation: brot,
              isDragging: false,
            });

            const settled = by >= groundY - 2 && Math.abs(bvy) < 30 && Math.abs(bvx) < 25;
            if (!settled) {
              toyBoxDropRef.current = window.requestAnimationFrame(stepBat);
              return;
            }

            toyBoxDropRef.current = null;
            setDraggedToy(null);
            onSetToyPosition?.(ball.itemId, Math.round(bx), Math.round(by), Math.round(brot));
            scheduleLoop(3500 + Math.round(Math.random() * 5000));
          };

          toyBoxDropRef.current = window.requestAnimationFrame(stepBat);
        }, walkMs);

        interactTimersRef.current = [tBat];
        return;
      }

      const targetX = 160 + Math.round(Math.random() * 640);
      const targetY = 348 + Math.round(Math.random() * 78);
      const dx = targetX - petPosRef.current.x;
      if (Math.abs(dx) > 10) {
        setPetFacingRight(dx > 0);
      }
      setIsIdleWalking(true);
      setPetPos({ x: targetX, y: targetY });
      idleWalkTimerRef.current = window.setTimeout(() => {
        setIsIdleWalking(false);
      }, 1150);
      scheduleLoop(4500 + Math.round(Math.random() * 2500));
    };

    const hasBalls = (activeToysRef.current ?? []).some((t) => isBallToy(t.itemId));
    scheduleLoop(
      hasBalls
        ? 2400 + Math.round(Math.random() * 2600)
        : 4500 + Math.round(Math.random() * 2500)
    );
    return () => {
      cancelled = true;
      if (loopTimerId) window.clearTimeout(loopTimerId);
      if (idleWalkTimerRef.current) {
        window.clearTimeout(idleWalkTimerRef.current);
        idleWalkTimerRef.current = null;
      }
      setIsIdleWalking(false);
    };
  }, [
    eggStage,
    dailyChestStage,
    feedingTreat,
    carriedWand,
    externalTreatDrag,
    externalToyDrag,
    isDecorMode,
    heldDecorPreview,
    groundTapPhase,
    isYawning,
  ]);

  useEffect(() => {
    return () => {
      interactTimersRef.current.forEach((id) => window.clearTimeout(id));
      interactTimersRef.current = [];
      feedTimersRef.current.forEach((id) => window.clearTimeout(id));
      feedTimersRef.current = [];
      if (handFeedTimerRef.current) window.clearTimeout(handFeedTimerRef.current);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
      if (rafPhysicsRef.current) window.cancelAnimationFrame(rafPhysicsRef.current);
      if (feedRafRef.current) window.cancelAnimationFrame(feedRafRef.current);
      if (toyBoxDropRef.current) window.cancelAnimationFrame(toyBoxDropRef.current);
    };
  }, []);

  useEffect(() => {
    if (!externalDecorDrag) {
      setHeldDecorPreview(null);
      onExternalDecorStateChange?.(false);
      return;
    }
    if (eggStage !== null || dailyChestStage !== null || !svgRef.current) {
      setHeldDecorPreview(null);
      onExternalDecorStateChange?.(false);
      return;
    }
    const rect = getSvgContentRect(svgRef.current);
    const inBounds =
      externalDecorDrag.clientX >= rect.left &&
      externalDecorDrag.clientX <= rect.right &&
      externalDecorDrag.clientY >= rect.top &&
      externalDecorDrag.clientY <= rect.bottom;
    if (!inBounds) {
      setHeldDecorPreview(null);
      onExternalDecorStateChange?.(false);
      return;
    }
    const svgX = Math.max(
      58,
      Math.min(1142, ((externalDecorDrag.clientX - rect.left) / rect.width) * 1200)
    );
    const svgY = Math.max(
      58,
      Math.min(695, ((externalDecorDrag.clientY - rect.top) / rect.height) * 720)
    );
    const dragItem = SHOP_ITEMS_BY_ID[externalDecorDrag.itemId];
    if (dragItem?.slot === 'standing_decor' || dragItem?.slot === 'floor_rug') {
      setHeldDecorPreview({
        itemId: externalDecorDrag.itemId,
        x: svgX,
        y: svgY,
        nearestHotspot: null,
      });
      onExternalDecorStateChange?.(true);
      return;
    }
    const compatible = getCompatibleHotspotsForItem(externalDecorDrag.itemId);
    let nearest: HotspotId | null = compatible[0] ?? null;
    let bestDist = Infinity;
    for (const hid of compatible) {
      const c = getHotspotCenter(hid);
      const d = Math.hypot(svgX - c.x, svgY - c.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = hid;
      }
    }
    setHeldDecorPreview({
      itemId: externalDecorDrag.itemId,
      x: svgX,
      y: svgY,
      nearestHotspot: nearest,
    });
    onExternalDecorStateChange?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalDecorDrag, eggStage, dailyChestStage]);

  useEffect(() => {
    if (!externalDecorDrop || !svgRef.current || eggStage !== null || dailyChestStage !== null) {
      return;
    }
    if (lastHandledDecorDropIdRef.current === externalDecorDrop.id) {
      return;
    }
    lastHandledDecorDropIdRef.current = externalDecorDrop.id;
    onExternalDecorDropHandled?.();

    const rect = getSvgContentRect(svgRef.current);
    const svgX = ((externalDecorDrop.clientX - rect.left) / rect.width) * 1200;
    const svgY = ((externalDecorDrop.clientY - rect.top) / rect.height) * 720;
    const dropItem = SHOP_ITEMS_BY_ID[externalDecorDrop.itemId];
    if (dropItem?.slot === 'standing_decor' || dropItem?.slot === 'floor_rug') {
      if (svgY < 504) {
        return;
      }
      const { height } = getDecorRenderBox(externalDecorDrop.itemId);
      const clamped = clampFreeDecorCoords(
        svgX,
        svgY + height / 2,
        externalDecorDrop.itemId
      );
      soundEngine.playToyChime();
      onPlaceFreeDecor?.(externalDecorDrop.itemId, clamped.x, clamped.y);
      return;
    }
    const compatible = getCompatibleHotspotsForItem(externalDecorDrop.itemId);
    let nearest: HotspotId | null = compatible[0] ?? null;
    let bestDist = Infinity;
    for (const hid of compatible) {
      const c = getHotspotCenter(hid);
      const d = Math.hypot(svgX - c.x, svgY - c.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = hid;
      }
    }
    if (nearest) {
      soundEngine.playToyChime();
      onPlaceDecorHotspot?.(nearest, externalDecorDrop.itemId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalDecorDrop?.id]);

  useEffect(() => {
    if (!externalToyDrag) {
      setHeldToyPreview(null);
      onExternalToyStateChange?.(false);
      return;
    }
    // Picking up a toy cancels any in-flight fetch/drop/happiness so actions never queue
    interactTimersRef.current.forEach((id) => window.clearTimeout(id));
    interactTimersRef.current = [];
    if (toyBoxDropRef.current) {
      window.cancelAnimationFrame(toyBoxDropRef.current);
      toyBoxDropRef.current = null;
    }
    chasingBallRef.current = null;
    setIsChasingBall(false);
    setCarriedWand(null);
    setDraggedToy(null);
    setActiveInteraction((prev) =>
      prev && prev.hotspotId === null ? null : prev
    );
    if (eggStage !== null || dailyChestStage !== null || !svgRef.current) {
      setHeldToyPreview(null);
      onExternalToyStateChange?.(false);
      return;
    }
    const rect = getSvgContentRect(svgRef.current);
    const inBounds =
      externalToyDrag.clientX >= rect.left &&
      externalToyDrag.clientX <= rect.right &&
      externalToyDrag.clientY >= rect.top &&
      externalToyDrag.clientY <= rect.bottom;
    if (!inBounds) {
      setHeldToyPreview(null);
      onExternalToyStateChange?.(false);
      return;
    }
    const svgX = Math.max(
      58,
      Math.min(1142, ((externalToyDrag.clientX - rect.left) / rect.width) * 1200)
    );
    const svgY = Math.max(
      58,
      Math.min(585, ((externalToyDrag.clientY - rect.top) / rect.height) * 720)
    );
    const prev = heldToyPreviewRef.current;
    const dx = prev && prev.itemId === externalToyDrag.itemId ? svgX - prev.x : 0;
    const dy = prev && prev.itemId === externalToyDrag.itemId ? svgY - prev.y : 0;
    if (isWandToy(externalToyDrag.itemId)) {
      // Moving left (dx < 0) leans the top of the wand right (+ angle), and vice versa
      wandSpringRef.current.target = Math.max(-44, Math.min(44, -dx * 2.2));
    } else {
      wandSpringRef.current.target = 0;
    }
    setHeldToyPreview({
      itemId: externalToyDrag.itemId,
      x: svgX,
      y: svgY,
      rotation: wandSpringRef.current.rot,
    });
    onExternalToyStateChange?.(true);

    // Follow the wand as you waggle it (happiness triggers on fetching!)
    const now = performance.now();
    if (Math.hypot(dx, dy) > 2) {
      setPetFacingRight(svgX >= petPosRef.current.x + 120);
    }
    if (
      isWandToy(externalToyDrag.itemId) &&
      Math.abs(svgX - (petPosRef.current.x + 120)) > 85 &&
      now - wandFollowTimeRef.current > 950
    ) {
      wandFollowTimeRef.current = now;
      const targetX = Math.max(80, Math.min(880, Math.round(svgX - 120)));
      const targetY = Math.max(335, Math.min(435, Math.round(svgY - 160)));
      setPetPos({ x: targetX, y: targetY });
      setGroundTapPhase('walking');
      window.setTimeout(() => setGroundTapPhase(null), 900);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalToyDrag, eggStage, dailyChestStage]);

  // Smooth 60fps spring-damper waggle for held wand/ribbon
  const isHoldingWand = Boolean(heldToyPreview && isWandToy(heldToyPreview.itemId));
  useEffect(() => {
    if (!isHoldingWand) {
      wandSpringRef.current = { target: 0, rot: 0, vel: 0 };
      return;
    }
    let rafId = 0;
    let lastTime = performance.now();
    const stepSpring = (ts: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;
      const s = wandSpringRef.current;
      s.target *= Math.pow(0.04, dt);
      const accel = (s.target - s.rot) * 190 - s.vel * 11;
      s.vel += accel * dt;
      s.rot += s.vel * dt;
      setHeldToyPreview((prev) =>
        prev ? { ...prev, rotation: Number(s.rot.toFixed(2)) } : null
      );
      rafId = window.requestAnimationFrame(stepSpring);
    };
    rafId = window.requestAnimationFrame(stepSpring);
    return () => window.cancelAnimationFrame(rafId);
  }, [isHoldingWand]);

  useEffect(() => {
    if (!externalToyDrop || !svgRef.current || eggStage !== null || dailyChestStage !== null) {
      return;
    }
    if (lastHandledToyDropIdRef.current === externalToyDrop.id) {
      return;
    }
    lastHandledToyDropIdRef.current = externalToyDrop.id;
    onExternalToyDropHandled?.();

    interactTimersRef.current.forEach((id) => window.clearTimeout(id));
    interactTimersRef.current = [];
    if (toyBoxDropRef.current) {
      window.cancelAnimationFrame(toyBoxDropRef.current);
      toyBoxDropRef.current = null;
    }

    const rect = getSvgContentRect(svgRef.current);
    const startSvgX =
      externalToyDrop.startClientX !== undefined
        ? ((externalToyDrop.startClientX - rect.left) / rect.width) * 1200
        : undefined;
    const startSvgY =
      externalToyDrop.startClientY !== undefined
        ? ((externalToyDrop.startClientY - rect.top) / rect.height) * 720
        : undefined;
    const releaseSpeed = Math.hypot(externalToyDrop.vx, externalToyDrop.vy);

    let bx = Math.max(
      58,
      Math.min(1142, ((externalToyDrop.clientX - rect.left) / rect.width) * 1200)
    );
    let by = Math.max(
      58,
      Math.min(575, ((externalToyDrop.clientY - rect.top) / rect.height) * 720)
    );
    let bvx = Math.max(
      -1350,
      Math.min(1350, externalToyDrop.vx * (1200 / Math.max(1, rect.width)))
    );
    let bvy = Math.max(
      -1200,
      Math.min(900, externalToyDrop.vy * (720 / Math.max(1, rect.height)))
    );
    if (Math.hypot(bvx, bvy) < 90) {
      bvy = 140;
    }

    const groundY = Math.max(520, Math.min(585, by > 520 ? by : 560));
    const dropItemId = externalToyDrop.itemId;
    const bouncy = isBallToy(dropItemId);
    const wand = isWandToy(dropItemId);
    const existingToy = (activeToysRef.current ?? []).find((t) => t.itemId === dropItemId);
    let brot = wand ? -42 : (existingToy?.rotation ?? 0);
    let lastTime = performance.now();
    const wasActuallyThrown =
      releaseSpeed >= 220 ||
      (startSvgX !== undefined &&
        startSvgY !== undefined &&
        Math.hypot(bx - startSvgX, by - startSvgY) >= 95);

    // Start chasing the ball or stick continuously as soon as it is thrown!
    if ((bouncy || wand) && wasActuallyThrown) {
      chasingBallRef.current = { x: bx, y: by };
      setIsChasingBall(true);
      setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'walking' });
    }

    setDraggedToy({
      fromActiveToy: true,
      itemId: dropItemId,
      x: bx,
      y: by,
      vx: bvx,
      vy: bvy,
      rotation: brot,
      isDragging: false,
    });

    const stepDrop = (ts: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;

      bvy += 1950 * dt;
      bx += bvx * dt;
      by += bvy * dt;
      if (bouncy && Math.abs(bvx) > 8) {
        brot += bvx * dt * 0.45;
      } else if (wand && by < groundY - 2) {
        brot += (Math.abs(bvx) > 40 ? bvx * 0.55 : 240) * dt;
      }

      if (bx < 58) {
        bx = 58;
        bvx = Math.abs(bvx) * (bouncy ? 0.68 : 0.4);
        soundEngine.playTap();
      } else if (bx > 1142) {
        bx = 1142;
        bvx = -Math.abs(bvx) * (bouncy ? 0.68 : 0.4);
        soundEngine.playTap();
      }
      if (by < 58) {
        by = 58;
        bvy = Math.abs(bvy) * 0.5;
      }
      if (by >= groundY) {
        by = groundY;
        if (Math.abs(bvy) > 140) {
          bvy = -Math.abs(bvy) * (bouncy ? 0.62 : 0.28);
          bvx *= bouncy ? 0.86 : 0.65;
          soundEngine.playTap();
        } else {
          bvy = 0;
          bvx *= bouncy ? 0.91 : 0.72;
        }
      } else {
        bvx *= 0.99;
      }

      if ((bouncy || wand) && wasActuallyThrown) {
        chasingBallRef.current = { x: bx, y: by };
      }
      setDraggedToy({
        fromActiveToy: true,
        itemId: dropItemId,
        x: bx,
        y: by,
        vx: bvx,
        vy: bvy,
        rotation: brot,
        isDragging: false,
      });

      const settled = by >= groundY - 2 && Math.abs(bvy) < 35 && Math.abs(bvx) < 28;
      if (!settled) {
        toyBoxDropRef.current = window.requestAnimationFrame(stepDrop);
        return;
      }

      toyBoxDropRef.current = null;
      chasingBallRef.current = null;
      setIsChasingBall(false);
      setDraggedToy(null);
      const finalRot = Math.round(brot);
      const finalX = Math.round(bx);
      const finalY = Math.round(by);
      setOptimisticToyPos((prev) => ({
        ...prev,
        [dropItemId]: { x: finalX, y: finalY, rotation: finalRot },
      }));
      onSetToyPosition?.(dropItemId, finalX, finalY, finalRot);

      const totalTravel =
        startSvgX !== undefined && startSvgY !== undefined
          ? Math.hypot(bx - startSvgX, by - startSvgY)
          : 0;
      const isRealThrow = wasActuallyThrown || totalTravel >= 95;

      if (!isRealThrow) {
        // Just clicked/set down gently in place: no fetch or happiness
        setActiveInteraction(null);
        return;
      }

      if (bouncy) {
        const reachX = Math.max(40, Math.min(920, Math.round(bx - 120)));
        const reachY = Math.max(345, Math.min(435, Math.round(by - 200)));
        const distLeft = Math.hypot(reachX - petPosRef.current.x, reachY - petPosRef.current.y);
        const arriveMs = distLeft > 35 ? Math.min(1250, Math.max(250, Math.round((distLeft / 340) * 1000))) : 0;
        if (arriveMs > 0) {
          setPetFacingRight(bx >= petPosRef.current.x + 120);
          setPetPos({ x: reachX, y: reachY });
          setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'walking' });
        }
        const tCelebrate = window.setTimeout(() => {
          soundEngine.playCelebration();
          setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'happy' });
          onInteractItem?.(dropItemId, 'happy');
          const tDone = window.setTimeout(() => {
            setActiveInteraction(null);
            interactTimersRef.current = [];
          }, 1300);
          interactTimersRef.current = [tDone];
        }, arriveMs);
        interactTimersRef.current = [tCelebrate];
      } else if (wand) {
        // Pet finishes reaching the thrown wand/stick, picks it up, and brings it back to the middle!
        const pickX = Math.max(60, Math.min(900, Math.round(bx + (bx < 600 ? 35 : -155))));
        const pickY = Math.max(345, Math.min(435, Math.round(by - 200)));
        const distLeft = Math.hypot(pickX - petPosRef.current.x, pickY - petPosRef.current.y);
        const arriveMs =
          distLeft > 45
            ? Math.min(1250, Math.max(250, Math.round((distLeft / 340) * 1000)))
            : 180;
        if (distLeft > 45) {
          setPetFacingRight(bx >= petPosRef.current.x + 120);
          setPetPos({ x: pickX, y: pickY });
          setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'walking' });
        }

        const carryWorldRot = 480 >= pickX ? -132 : 48;
        const tPickUp = window.setTimeout(() => {
          soundEngine.playToyChime();
          setCarriedWand({ itemId: dropItemId, rotation: carryWorldRot });
          setPetFacingRight(480 >= petPosRef.current.x);
          setPetPos({ x: 480, y: 400 });
          setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'walking' });
        }, arriveMs);

        const tDropCenter = window.setTimeout(() => {
          const dropStartX = 525;
          let wy = 532;
          let wvy = 0;
          let lastDropTs = performance.now();
          setCarriedWand(null);
          setDraggedToy({
            fromActiveToy: true,
            itemId: dropItemId,
            x: dropStartX,
            y: wy,
            vx: 0,
            vy: 0,
            rotation: carryWorldRot,
            isDragging: false,
          });

          const stepWandFall = (ts: number) => {
            const dt = Math.min(0.032, Math.max(0.004, (ts - lastDropTs) / 1000));
            lastDropTs = ts;
            wvy += 1850 * dt;
            wy += wvy * dt;
            if (wy >= 615) {
              wy = 615;
              toyBoxDropRef.current = null;
              setDraggedToy(null);
              soundEngine.playTap();
              setOptimisticToyPos((prev) => ({
                ...prev,
                [dropItemId]: { x: dropStartX, y: 615, rotation: carryWorldRot },
              }));
              onSetToyPosition?.(dropItemId, dropStartX, 615, carryWorldRot);
              soundEngine.playCelebration();
              setActiveInteraction({ hotspotId: null, itemId: dropItemId, phase: 'happy' });
              onInteractItem?.(dropItemId, 'happy');
              const tDone = window.setTimeout(() => {
                setActiveInteraction(null);
                interactTimersRef.current = [];
              }, 1300);
              interactTimersRef.current = [tDone];
              return;
            }
            setDraggedToy({
              fromActiveToy: true,
              itemId: dropItemId,
              x: dropStartX,
              y: wy,
              vx: 0,
              vy: wvy,
              rotation: carryWorldRot,
              isDragging: false,
            });
            toyBoxDropRef.current = window.requestAnimationFrame(stepWandFall);
          };

          toyBoxDropRef.current = window.requestAnimationFrame(stepWandFall);
        }, arriveMs + 1300);

        interactTimersRef.current = [tPickUp, tDropCenter];
      }
    };

    toyBoxDropRef.current = window.requestAnimationFrame(stepDrop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalToyDrop?.id]);

  const startEatTreat = (itemId: string, treatX: number, treatY: number, rotation = 0) => {
    if (canEatTreat && !canEatTreat(itemId)) {
      if (handFeedTimerRef.current) {
        window.clearTimeout(handFeedTimerRef.current);
        handFeedTimerRef.current = null;
      }
      if (feedRafRef.current) {
        window.cancelAnimationFrame(feedRafRef.current);
        feedRafRef.current = null;
      }
      setFeedingTreat(null);
      soundEngine.playTap();
      onRefuseTreat?.(itemId);
      return;
    }
    feedTimersRef.current.forEach((id) => window.clearTimeout(id));
    feedTimersRef.current = [];
    if (handFeedTimerRef.current) {
      window.clearTimeout(handFeedTimerRef.current);
      handFeedTimerRef.current = null;
    }
    if (feedRafRef.current) {
      window.cancelAnimationFrame(feedRafRef.current);
      feedRafRef.current = null;
    }
    if (idleWalkTimerRef.current) {
      window.clearTimeout(idleWalkTimerRef.current);
      idleWalkTimerRef.current = null;
    }
    setIsIdleWalking(false);
    setGroundTapPhase(null);
    setActiveInteraction(null);

    const petCenterX = petPosRef.current.x + 120;
    const facingRight = treatX >= petCenterX;
    setPetFacingRight(facingRight);
    const targetX = Math.max(
      40,
      Math.min(920, Math.round(facingRight ? treatX - 185 : treatX - 55))
    );
    const targetY = Math.max(335, Math.min(440, Math.round(treatY - 175)));
    setPetPos({ x: targetX, y: targetY });
    setFeedingTreat({
      itemId,
      x: treatX,
      y: treatY,
      rotation,
      mode: 'eating',
      biteStage: 0,
      petPhase: 'walking',
    });

    const tBite1 = window.setTimeout(() => {
      soundEngine.playMunch();
      setFeedingTreat((prev) =>
        prev ? { ...prev, biteStage: 1, petPhase: 'eating' } : null
      );
      onInteractItem?.(itemId, 'play');
    }, 900);

    const tBite2 = window.setTimeout(() => {
      soundEngine.playMunch();
      setFeedingTreat((prev) =>
        prev ? { ...prev, biteStage: 2, petPhase: 'eating' } : null
      );
    }, 1650);

    const tBite3 = window.setTimeout(() => {
      soundEngine.playMunch();
      setFeedingTreat((prev) =>
        prev ? { ...prev, biteStage: 3, petPhase: 'eating' } : null
      );
    }, 2400);

    const tCelebrate = window.setTimeout(() => {
      soundEngine.playCelebration();
      setFeedingTreat((prev) =>
        prev ? { ...prev, biteStage: 3, petPhase: 'happy' } : null
      );
      onConsumeTreat?.(itemId);
    }, 2800);

    const tDone = window.setTimeout(() => {
      setFeedingTreat(null);
      feedTimersRef.current = [];
    }, 4300);

    feedTimersRef.current = [tBite1, tBite2, tBite3, tCelebrate, tDone];
  };

  useEffect(() => {
    if (!externalTreatDrag) {
      stillAnchorRef.current = null;
      if (handFeedTimerRef.current) {
        window.clearTimeout(handFeedTimerRef.current);
        handFeedTimerRef.current = null;
      }
      if (feedingTreatRef.current?.mode === 'held') {
        setFeedingTreat(null);
      }
      onExternalTreatStateChange?.(false, feedingTreatRef.current?.mode === 'eating');
      return;
    }
    if (eggStage !== null || dailyChestStage !== null || !svgRef.current) {
      onExternalTreatStateChange?.(false, false);
      return;
    }
    const rect = getSvgContentRect(svgRef.current);
    const inBounds =
      externalTreatDrag.clientX >= rect.left &&
      externalTreatDrag.clientX <= rect.right &&
      externalTreatDrag.clientY >= rect.top &&
      externalTreatDrag.clientY <= rect.bottom;
    if (!inBounds) {
      stillAnchorRef.current = null;
      if (handFeedTimerRef.current) {
        window.clearTimeout(handFeedTimerRef.current);
        handFeedTimerRef.current = null;
      }
      if (feedingTreatRef.current?.mode === 'held') {
        setFeedingTreat(null);
      }
      onExternalTreatStateChange?.(false, feedingTreatRef.current?.mode === 'eating');
      return;
    }

    const svgX = Math.max(
      58,
      Math.min(1142, ((externalTreatDrag.clientX - rect.left) / rect.width) * 1200)
    );
    const svgY = Math.max(
      58,
      Math.min(585, ((externalTreatDrag.clientY - rect.top) / rect.height) * 720)
    );

    if (feedingTreatRef.current?.mode === 'eating') {
      onExternalTreatStateChange?.(true, true);
      return;
    }

    if (idleWalkTimerRef.current) {
      window.clearTimeout(idleWalkTimerRef.current);
      idleWalkTimerRef.current = null;
    }
    setIsIdleWalking(false);
    setGroundTapPhase(null);
    setActiveInteraction(null);

    const waitX = Math.max(40, Math.min(920, Math.round(svgX - 120)));
    const distFromPet = Math.hypot(waitX - petPosRef.current.x, 415 - petPosRef.current.y);
    setPetFacingRight(svgX >= petPosRef.current.x + 120);

    const prevTreatDx =
      feedingTreatRef.current?.mode === 'held'
        ? svgX - feedingTreatRef.current.x
        : 0;
    treatSpringRef.current.target = Math.max(-28, Math.min(28, prevTreatDx * 1.5));

    const prevHeldPhase =
      feedingTreatRef.current?.mode === 'held' &&
      (feedingTreatRef.current.petPhase === 'walking' ||
        feedingTreatRef.current.petPhase === 'waiting')
        ? feedingTreatRef.current.petPhase
        : distFromPet > 48
        ? 'walking'
        : 'waiting';

    setFeedingTreat({
      itemId: externalTreatDrag.itemId,
      x: svgX,
      y: svgY,
      rotation: treatSpringRef.current.rot,
      mode: 'held',
      biteStage: 0,
      petPhase: prevHeldPhase,
    });
    onExternalTreatStateChange?.(true, false);

    // Only hand-feed if held still inside the bottom 30% (svgY >= 504) where the pet can reach
    if (svgY < 504 || svgX <= 150) {
      stillAnchorRef.current = null;
      if (handFeedTimerRef.current) {
        window.clearTimeout(handFeedTimerRef.current);
        handFeedTimerRef.current = null;
      }
      return;
    }

    const anchor = stillAnchorRef.current;
    if (!anchor || Math.hypot(svgX - anchor.x, svgY - anchor.y) > 22) {
      stillAnchorRef.current = { x: svgX, y: svgY };
      if (handFeedTimerRef.current) {
        window.clearTimeout(handFeedTimerRef.current);
        handFeedTimerRef.current = null;
      }
      const capturedItemId = externalTreatDrag.itemId;
      handFeedTimerRef.current = window.setTimeout(() => {
        handFeedTimerRef.current = null;
        if (!externalTreatDragRef.current || feedingTreatRef.current?.mode === 'eating') return;
        onExternalTreatStateChange?.(true, true);
        startEatTreat(capturedItemId, svgX, svgY);
      }, 550);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalTreatDrag, eggStage, dailyChestStage]);

  // Smoothly walk beneath a held treat at 60fps using the regular walking pose & trot bounce
  const isHoldingTreat = feedingTreat?.mode === 'held';
  useEffect(() => {
    if (!isHoldingTreat) return;
    let rafId = 0;
    let lastTime = performance.now();

    const followStep = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;
      const held = feedingTreatRef.current;
      if (!held || held.mode !== 'held') return;

      const waitX = Math.max(40, Math.min(920, held.x - 120));
      const waitY = 415;
      const dx = waitX - petPosRef.current.x;
      const dy = waitY - petPosRef.current.y;
      const dist = Math.hypot(dx, dy);

      setPetFacingRight(held.x >= petPosRef.current.x + 120);

      const shouldWalk =
        held.petPhase === 'walking' ? dist > 12 : dist > 48;

      if (shouldWalk) {
        const move = Math.min(dist, 280 * dt);
        const nx = petPosRef.current.x + (dx / dist) * move;
        const ny = petPosRef.current.y + (dy / dist) * move;
        petPosRef.current = { x: nx, y: ny };
        setPetPos({ x: nx, y: ny });
        if (held.petPhase !== 'walking') {
          setFeedingTreat((prev) =>
            prev && prev.mode === 'held' ? { ...prev, petPhase: 'walking' } : prev
          );
        }
      } else if (held.petPhase !== 'waiting') {
        setFeedingTreat((prev) =>
          prev && prev.mode === 'held' ? { ...prev, petPhase: 'waiting' } : prev
        );
      }

      const s = treatSpringRef.current;
      s.target *= Math.pow(0.04, dt);
      const accel = (s.target - s.rot) * 160 - s.vel * 10;
      s.vel += accel * dt;
      s.rot += s.vel * dt;

      setFeedingTreat((prev) =>
        prev && prev.mode === 'held'
          ? { ...prev, rotation: Number(s.rot.toFixed(2)) }
          : prev
      );

      rafId = window.requestAnimationFrame(followStep);
    };

    rafId = window.requestAnimationFrame(followStep);
    return () => window.cancelAnimationFrame(rafId);
  }, [isHoldingTreat]);

  useEffect(() => {
    if (!externalTreatDrop || !svgRef.current || eggStage !== null || dailyChestStage !== null) {
      return;
    }
    if (lastHandledDropIdRef.current === externalTreatDrop.id) {
      return;
    }
    lastHandledDropIdRef.current = externalTreatDrop.id;
    onExternalTreatDropHandled?.();
    if (feedingTreatRef.current?.mode === 'eating') {
      return;
    }
    if (handFeedTimerRef.current) {
      window.clearTimeout(handFeedTimerRef.current);
      handFeedTimerRef.current = null;
    }
    if (feedRafRef.current) {
      window.cancelAnimationFrame(feedRafRef.current);
      feedRafRef.current = null;
    }

    const rect = getSvgContentRect(svgRef.current);
    let bx = Math.max(
      58,
      Math.min(1142, ((externalTreatDrop.clientX - rect.left) / rect.width) * 1200)
    );
    let by = Math.max(
      58,
      Math.min(575, ((externalTreatDrop.clientY - rect.top) / rect.height) * 720)
    );
    let bvx = Math.max(-1350, Math.min(1350, externalTreatDrop.vx * (1200 / Math.max(1, rect.width))));
    let bvy = Math.max(-1200, Math.min(900, externalTreatDrop.vy * (720 / Math.max(1, rect.height))));
    if (Math.hypot(bvx, bvy) < 90) {
      bvy = 160;
    }

    const groundY = Math.max(525, Math.min(585, by > 525 ? by : 565));
    let brot = 0;
    let lastTime = performance.now();
    const dropItemId = externalTreatDrop.itemId;

    setFeedingTreat({
      itemId: dropItemId,
      x: bx,
      y: by,
      rotation: brot,
      mode: 'airborne',
      biteStage: 0,
      petPhase: 'walking',
    });

    const stepTreat = (ts: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;

      bvy += 2250 * dt;
      bx += bvx * dt;
      by += bvy * dt;
      if (Math.abs(bvx) > 12) {
        brot += bvx * dt * 0.25;
      }

      if (bx < 58) {
        bx = 58;
        bvx = Math.abs(bvx) * 0.45;
        soundEngine.playTap();
      } else if (bx > 1142) {
        bx = 1142;
        bvx = -Math.abs(bvx) * 0.45;
        soundEngine.playTap();
      }
      if (by < 58) {
        by = 58;
        bvy = Math.abs(bvy) * 0.4;
      }
      if (by >= groundY) {
        by = groundY;
        if (Math.abs(bvy) > 155) {
          bvy = -Math.abs(bvy) * 0.32;
          bvx *= 0.84;
          soundEngine.playTap();
        } else {
          bvy = 0;
          bvx *= 0.88;
        }
      } else {
        bvx *= 0.985;
      }

      setFeedingTreat({
        itemId: dropItemId,
        x: bx,
        y: by,
        rotation: brot,
        mode: 'airborne',
        biteStage: 0,
        petPhase: 'walking',
      });

      const settled = by >= groundY - 2 && Math.abs(bvy) < 35 && Math.abs(bvx) < 28;
      if (!settled) {
        feedRafRef.current = window.requestAnimationFrame(stepTreat);
        return;
      }

      feedRafRef.current = null;
      startEatTreat(dropItemId, bx, by, brot);
    };

    feedRafRef.current = window.requestAnimationFrame(stepTreat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalTreatDrop?.id]);

  const toSvgCoords = (clientX: number, clientY: number, clamp = true) => {
    if (!svgRef.current) return { x: 600, y: 360 };
    const rect = getSvgContentRect(svgRef.current);
    const rawX = ((clientX - rect.left) / rect.width) * 1200;
    const rawY = ((clientY - rect.top) / rect.height) * 720;
    if (!clamp) {
      return { x: rawX, y: rawY };
    }
    return {
      x: Math.max(52, Math.min(1148, rawX)),
      y: Math.max(52, Math.min(640, rawY)),
    };
  };

  const handleToyPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    hotspotId: HotspotId,
    itemId: string
  ) => {
    if (eggStage !== null || dailyChestStage !== null) return;
    if (!isBallToy(itemId) && !isWandToy(itemId)) return;
    e.stopPropagation();
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    if (rafPhysicsRef.current) {
      window.cancelAnimationFrame(rafPhysicsRef.current);
      rafPhysicsRef.current = null;
    }
    interactTimersRef.current.forEach((id) => window.clearTimeout(id));
    interactTimersRef.current = [];
    if (idleWalkTimerRef.current) {
      window.clearTimeout(idleWalkTimerRef.current);
      idleWalkTimerRef.current = null;
    }
    setIsIdleWalking(false);
    setGroundTapPhase(null);
    setActiveInteraction(null);

    const pt = toSvgCoords(e.clientX, e.clientY);
    const coord = HOTSPOT_COORDS[hotspotId];
    dragMovedRef.current = false;
    dragStartRef.current = pt;
    pointerHistoryRef.current = [{ x: pt.x, y: pt.y, t: performance.now() }];
    setDraggedToy({
      hotspotId,
      itemId,
      x: coord.x + 52,
      y: coord.y + 52,
      vx: 0,
      vy: 0,
      rotation: 0,
      isDragging: true,
    });
  };

  const isOverDecorBoxClient = (clientX: number, clientY: number): boolean => {
    const boxRect = decorBoxDropRectRef?.current?.getBoundingClientRect();
    if (!boxRect) return false;
    return (
      clientX >= boxRect.left - 18 &&
      clientX <= boxRect.right + 18 &&
      clientY >= boxRect.top - 18 &&
      clientY <= boxRect.bottom + 18
    );
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDecorMode) {
      const targetEl = e.target as Element | null;
      if (targetEl?.closest('[data-decor-control="true"]')) {
        return;
      }
      if (!svgRef.current) return;
      const rect = getSvgContentRect(svgRef.current);
      const rawX = ((e.clientX - rect.left) / rect.width) * 1200;
      const rawY = ((e.clientY - rect.top) / rect.height) * 720;
      const hangId = placed?.hanging_top;
      if (hangId && rawY >= 0 && rawY <= 150) {
        soundEngine.playTap();
        try {
          svgRef.current.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        const pt = toSvgCoords(e.clientX, e.clientY, false);
        const nextDrag = {
          fromHotspotId: 'hanging_top' as HotspotId,
          itemId: hangId,
          x: pt.x,
          y: pt.y,
          nearestHotspot: 'hanging_top' as HotspotId,
        };
        draggingDecorRef.current = nextDrag;
        setDraggingDecor(nextDrag);
        onDecorDragStateChange?.(true, isOverDecorBoxClient(e.clientX, e.clientY));
        return;
      }
      const hitsFree =
        freeStanding.some((d) => {
          const { width, height } = getDecorRenderBox(d.itemId);
          return Math.abs(rawX - d.x) <= width / 2 && rawY >= d.y - height && rawY <= d.y;
        }) ||
        freeRugs.some((d) => {
          const { width, height } = getDecorRenderBox(d.itemId);
          return Math.abs(rawX - d.x) <= width / 2 && rawY >= d.y - height && rawY <= d.y;
        });
      if (!hitsFree) {
        pendingExitDecorModeRef.current = { x: e.clientX, y: e.clientY };
      }
      return;
    }

    if (
      eggStage !== null ||
      dailyChestStage !== null ||
      externalToyDrag ||
      externalTreatDrag ||
      externalDecorDrag ||
      !onEnterDecorMode ||
      !svgRef.current
    ) {
      return;
    }
    const rect = getSvgContentRect(svgRef.current);
    const rawX = ((e.clientX - rect.left) / rect.width) * 1200;
    const rawY = ((e.clientY - rect.top) / rect.height) * 720;

    let hitDecor: { freeItemId?: string } | null = null;
    for (const d of [...freeStanding].reverse()) {
      const { width, height } = getDecorRenderBox(d.itemId);
      if (Math.abs(rawX - d.x) <= width / 2 && rawY >= d.y - height && rawY <= d.y) {
        hitDecor = { freeItemId: d.itemId };
        break;
      }
    }
    if (!hitDecor) {
      for (const d of [...freeRugs].reverse()) {
        const { width, height } = getDecorRenderBox(d.itemId);
        if (Math.abs(rawX - d.x) <= width / 2 && rawY >= d.y - height && rawY <= d.y) {
          hitDecor = { freeItemId: d.itemId };
          break;
        }
      }
    }
    if (!hitDecor && placed?.hanging_top && rawY >= 0 && rawY <= 150) {
      hitDecor = {};
    }
    if (!hitDecor) return;

    if (decorLongPressRef.current) {
      window.clearTimeout(decorLongPressRef.current.timerId);
    }
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const pointerId = e.pointerId;
    const hitFreeItemId = hitDecor.freeItemId;
    const timerId = window.setTimeout(() => {
      decorLongPressRef.current = null;
      suppressNextGroundTapRef.current = true;
      soundEngine.playTap();
      try {
        svgRef.current?.setPointerCapture(pointerId);
      } catch {
        // ignore
      }
      onEnterDecorMode();
      if (hitFreeItemId) {
        const { height } = getDecorRenderBox(hitFreeItemId);
        const nextFreeDrag = {
          itemId: hitFreeItemId,
          x: Math.round(rawX),
          y: Math.round(rawY + height / 2),
        };
        draggingFreeDecorRef.current = nextFreeDrag;
        setDraggingFreeDecor(nextFreeDrag);
        onDecorDragStateChange?.(true, false);
      }
    }, 450);
    decorLongPressRef.current = {
      timerId,
      pointerId,
      clientX: startClientX,
      clientY: startClientY,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (decorLongPressRef.current) {
      const dist = Math.hypot(
        e.clientX - decorLongPressRef.current.clientX,
        e.clientY - decorLongPressRef.current.clientY
      );
      if (dist > 12) {
        window.clearTimeout(decorLongPressRef.current.timerId);
        decorLongPressRef.current = null;
      }
    }

    const activeFreeDrag = draggingFreeDecorRef.current;
    if (activeFreeDrag || draggingDecorRef.current) {
      return;
    }

    const current = draggedToyRef.current;
    if (!current || !current.isDragging) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    const start = dragStartRef.current;
    if (start && Math.hypot(pt.x - start.x, pt.y - start.y) > 8) {
      dragMovedRef.current = true;
    }
    const now = performance.now();
    const prev = pointerHistoryRef.current[pointerHistoryRef.current.length - 1];
    const dx = prev ? pt.x - prev.x : 0;
    pointerHistoryRef.current.push({ x: pt.x, y: pt.y, t: now });
    if (pointerHistoryRef.current.length > 5) {
      pointerHistoryRef.current.shift();
    }

    const nextRot = isWandToy(current.itemId)
      ? Math.max(-35, Math.min(35, dx * 1.4))
      : isBallToy(current.itemId)
      ? current.rotation + dx * 0.6
      : 0;

    setDraggedToy({
      ...current,
      x: pt.x,
      y: pt.y,
      rotation: nextRot,
    });

    if (current.fromActiveToy) {
      const boxRect = toyBoxDropRectRef?.current?.getBoundingClientRect();
      const overToyBox = boxRect
        ? e.clientX >= boxRect.left - 18 &&
          e.clientX <= boxRect.right + 18 &&
          e.clientY >= boxRect.top - 18 &&
          e.clientY <= boxRect.bottom + 18
        : pt.x < 140 && pt.y < 230;
      onToyDragStateChange?.(true, overToyBox);
    }

    if (isWandToy(current.itemId) && dragMovedRef.current) {
      setPetFacingRight(pt.x > petPosRef.current.x + 120);
      if (now - wandTrackTimeRef.current > 320) {
        wandTrackTimeRef.current = now;
        const targetX = Math.max(80, Math.min(880, Math.round(pt.x - 120)));
        const targetY = Math.max(335, Math.min(435, Math.round(pt.y - 160)));
        setPetPos({ x: targetX, y: targetY });
        setGroundTapPhase('walking');
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (decorLongPressRef.current) {
      window.clearTimeout(decorLongPressRef.current.timerId);
      decorLongPressRef.current = null;
    }

    if (draggingFreeDecorRef.current || draggingDecorRef.current) {
      return;
    }

    if (pendingExitDecorModeRef.current) {
      const start = pendingExitDecorModeRef.current;
      pendingExitDecorModeRef.current = null;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 12) {
        soundEngine.playTap();
        onExitDecorMode?.();
      }
      return;
    }

    const current = draggedToyRef.current;
    if (!current || !current.isDragging) return;
    const wasMoved = dragMovedRef.current;
    const { hotspotId, fromActiveToy, itemId } = current;
    onToyDragStateChange?.(false, false);

    const boxRect = toyBoxDropRectRef?.current?.getBoundingClientRect();
    const overToyBox = boxRect
      ? e.clientX >= boxRect.left - 18 &&
        e.clientX <= boxRect.right + 18 &&
        e.clientY >= boxRect.top - 18 &&
        e.clientY <= boxRect.bottom + 18
      : current.x < 140 && current.y < 230;

    if (fromActiveToy && wasMoved && overToyBox) {
      soundEngine.playTap();
      setDraggedToy(null);
      setGroundTapPhase(null);
      onPutToyAway?.(itemId);
      return;
    }

    if (!wasMoved) {
      setDraggedToy(null);
      if (hotspotId) {
        handleInteractHotspot(hotspotId, itemId);
      } else {
        soundEngine.playTap();
        const targetX = Math.max(40, Math.min(920, Math.round(current.x + (current.x < 600 ? 35 : -155))));
        const targetY = Math.max(345, Math.min(435, Math.round(current.y - 200)));
        setPetFacingRight(current.x > petPosRef.current.x + 120);
        setPetPos({ x: targetX, y: targetY });
        setActiveInteraction({ hotspotId: null, itemId, phase: 'walking' });

        const tPlay = window.setTimeout(() => {
          soundEngine.playToyChime();
          setActiveInteraction({ hotspotId: null, itemId, phase: 'playing' });
          onInteractItem?.(itemId, 'play');
        }, 1150);
        const tHappy = window.setTimeout(() => {
          soundEngine.playCelebration();
          setActiveInteraction({ hotspotId: null, itemId, phase: 'happy' });
          onInteractItem?.(itemId, 'happy');
        }, 2970);
        const tDone = window.setTimeout(() => {
          setActiveInteraction(null);
          interactTimersRef.current = [];
        }, 4400);
        interactTimersRef.current = [tPlay, tHappy, tDone];
      }
      return;
    }

    if (!isBallToy(itemId)) {
      const groundY = Math.max(520, Math.min(585, current.y > 520 ? current.y : 560));
      setDraggedToy(null);
      setGroundTapPhase(null);
      if (fromActiveToy) {
        onSetToyPosition?.(itemId, Math.round(current.x), Math.round(groundY));
      }
      if (isWandToy(itemId)) {
        soundEngine.playCelebration();
        setActiveInteraction({ hotspotId: hotspotId ?? null, itemId, phase: 'happy' });
        onInteractItem?.(itemId, 'happy');
        const tDone = window.setTimeout(() => {
          setActiveInteraction(null);
          interactTimersRef.current = [];
        }, 1300);
        interactTimersRef.current = [tDone];
      }
      return;
    }

    // Ball throw physics loop
    const hist = pointerHistoryRef.current;
    const now = performance.now();
    const oldest = hist.find((p) => now - p.t <= 110) ?? hist[0];
    const dtMs = Math.max(16, now - oldest.t);
    let vx = ((current.x - oldest.x) / dtMs) * 1000;
    let vy = ((current.y - oldest.y) / dtMs) * 1000;
    vx = Math.max(-1350, Math.min(1350, vx));
    vy = Math.max(-1350, Math.min(900, vy));
    if (Math.hypot(vx, vy) < 160) {
      vx = current.x < 600 ? 280 : -280;
      vy = -520;
    }

    let bx = current.x;
    let by = current.y;
    let bvx = vx;
    let bvy = vy;
    let brot = current.rotation;
    let lastTime = performance.now();
    const groundY = hotspotId
      ? Math.max(515, Math.min(595, HOTSPOT_COORDS[hotspotId].y + 52))
      : 560;

    setDraggedToy({
      ...current,
      vx: bvx,
      vy: bvy,
      isDragging: false,
    });

    const stepPhysics = (ts: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;

      bvy += 1550 * dt;
      bx += bvx * dt;
      by += bvy * dt;
      brot += bvx * dt * 0.45;

      if (bx < 58) {
        bx = 58;
        bvx = Math.abs(bvx) * 0.72;
        soundEngine.playTap();
      } else if (bx > 1142) {
        bx = 1142;
        bvx = -Math.abs(bvx) * 0.72;
        soundEngine.playTap();
      }
      if (by < 58) {
        by = 58;
        bvy = Math.abs(bvy) * 0.65;
      }
      if (by >= groundY) {
        by = groundY;
        if (Math.abs(bvy) > 130) {
          bvy = -Math.abs(bvy) * 0.66;
          bvx *= 0.86;
          soundEngine.playTap();
        } else {
          bvy = 0;
          bvx *= 0.84;
        }
      } else {
        bvx *= 0.992;
      }

      setDraggedToy({
        hotspotId,
        fromActiveToy,
        itemId,
        x: bx,
        y: by,
        vx: bvx,
        vy: bvy,
        rotation: brot,
        isDragging: false,
      });

      const settled = by >= groundY - 2 && Math.abs(bvy) < 35 && Math.abs(bvx) < 28;
      if (!settled) {
        rafPhysicsRef.current = window.requestAnimationFrame(stepPhysics);
        return;
      }

      rafPhysicsRef.current = null;
      if (fromActiveToy) {
        onSetToyPosition?.(itemId, Math.round(bx), Math.round(by));
      }
      // Pet fetches where the ball landed!
      const fetchX = Math.max(60, Math.min(900, Math.round(bx + (bx < 600 ? 35 : -155))));
      const fetchY = Math.max(345, Math.min(435, Math.round(by - 200)));
      setPetFacingRight(bx > petPosRef.current.x + 120);
      setPetPos({ x: fetchX, y: fetchY });
      setActiveInteraction({ hotspotId: hotspotId ?? null, itemId, phase: 'walking' });

      const tFetch = window.setTimeout(() => {
        soundEngine.playToyChime();
        setActiveInteraction({ hotspotId: hotspotId ?? null, itemId, phase: 'playing' });
        onInteractItem?.(itemId, 'play');
      }, 900);

      const tHappy = window.setTimeout(() => {
        soundEngine.playCelebration();
        setDraggedToy(null);
        setActiveInteraction({ hotspotId: hotspotId ?? null, itemId, phase: 'happy' });
        onInteractItem?.(itemId, 'happy');
      }, 2000);

      const tDone = window.setTimeout(() => {
        setActiveInteraction(null);
        interactTimersRef.current = [];
      }, 3300);

      interactTimersRef.current = [tFetch, tHappy, tDone];
    };

    rafPhysicsRef.current = window.requestAnimationFrame(stepPhysics);
  };

  // Continuous 60fps ball chase while a ball is bouncing/rolling
  useEffect(() => {
    if (!isChasingBall) return;
    let rafId = 0;
    let lastTime = performance.now();
    let hasReached = false;
    const chaseStep = (ts: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (ts - lastTime) / 1000));
      lastTime = ts;
      const target = chasingBallRef.current;
      if (!target) return;
      const targetX = Math.max(40, Math.min(920, target.x - 120));
      const targetY = Math.max(305, Math.min(435, target.y - 218));
      const dx = targetX - petPosRef.current.x;
      const dy = targetY - petPosRef.current.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(target.x - (petPosRef.current.x + 120)) > 24) {
        setPetFacingRight(target.x >= petPosRef.current.x + 120);
      }
      if (hasReached) {
        if (dist > 64) {
          hasReached = false;
        }
      } else if (dist <= 24) {
        hasReached = true;
      }
      if (!hasReached) {
        const move = Math.min(dist, 340 * dt);
        const nx = petPosRef.current.x + (dx / dist) * move;
        const ny = petPosRef.current.y + (dy / dist) * move;
        petPosRef.current = { x: nx, y: ny };
        setPetPos({ x: nx, y: ny });
      }
      rafId = window.requestAnimationFrame(chaseStep);
    };
    rafId = window.requestAnimationFrame(chaseStep);
    return () => window.cancelAnimationFrame(rafId);
  }, [isChasingBall]);

  const isDraggingAnyArenaDecor = Boolean(draggingFreeDecor) || Boolean(draggingDecor);
  useEffect(() => {
    if (!isDraggingAnyArenaDecor) return;

    const handleWindowMove = (e: PointerEvent) => {
      const activeFreeDrag = draggingFreeDecorRef.current;
      if (activeFreeDrag) {
        const pt = toSvgCoords(e.clientX, e.clientY, false);
        const { height } = getDecorRenderBox(activeFreeDrag.itemId);
        const nextFreeDrag = {
          ...activeFreeDrag,
          x: Math.round(pt.x),
          y: Math.round(pt.y + height / 2),
        };
        draggingFreeDecorRef.current = nextFreeDrag;
        setDraggingFreeDecor(nextFreeDrag);
        onDecorDragStateChange?.(true, isOverDecorBoxClient(e.clientX, e.clientY));
        return;
      }

      const activeDecorDrag = draggingDecorRef.current;
      if (activeDecorDrag) {
        const pt = toSvgCoords(e.clientX, e.clientY, false);
        const nextDrag = {
          ...activeDecorDrag,
          x: pt.x,
          y: pt.y,
        };
        draggingDecorRef.current = nextDrag;
        setDraggingDecor(nextDrag);
        onDecorDragStateChange?.(true, isOverDecorBoxClient(e.clientX, e.clientY));
      }
    };

    const handleWindowUp = (e: PointerEvent) => {
      const activeFreeDrag = draggingFreeDecorRef.current;
      if (activeFreeDrag) {
        draggingFreeDecorRef.current = null;
        setDraggingFreeDecor(null);
        const overBox = isOverDecorBoxClient(e.clientX, e.clientY);
        onDecorDragStateChange?.(false, false);
        if (overBox) {
          soundEngine.playTap();
          setOptimisticRemovedDecor((prev) => [...prev, activeFreeDrag.itemId]);
          onRemoveFreeDecor?.(activeFreeDrag.itemId);
          return;
        }
        const { height } = getDecorRenderBox(activeFreeDrag.itemId);
        const cursorY = activeFreeDrag.y - height / 2;
        if (cursorY >= 504) {
          const clamped = clampFreeDecorCoords(
            activeFreeDrag.x,
            activeFreeDrag.y,
            activeFreeDrag.itemId
          );
          soundEngine.playTap();
          setOptimisticMovedDecor((prev) => ({
            ...prev,
            [activeFreeDrag.itemId]: { x: clamped.x, y: clamped.y },
          }));
          onMoveFreeDecor?.(activeFreeDrag.itemId, clamped.x, clamped.y);
        }
        return;
      }

      const activeDecorDrag = draggingDecorRef.current;
      if (activeDecorDrag) {
        draggingDecorRef.current = null;
        setDraggingDecor(null);
        const overBox = isOverDecorBoxClient(e.clientX, e.clientY);
        onDecorDragStateChange?.(false, false);
        if (overBox) {
          soundEngine.playTap();
          setOptimisticRemovedDecor((prev) => [...prev, activeDecorDrag.itemId]);
          onRemoveDecorHotspot?.(activeDecorDrag.fromHotspotId);
        } else if (activeDecorDrag.nearestHotspot !== activeDecorDrag.fromHotspotId) {
          soundEngine.playTap();
          onSwapDecorHotspot?.(activeDecorDrag.fromHotspotId, activeDecorDrag.nearestHotspot);
        }
      }
    };

    const handleWindowCancel = () => {
      draggingFreeDecorRef.current = null;
      draggingDecorRef.current = null;
      setDraggingFreeDecor(null);
      setDraggingDecor(null);
      onDecorDragStateChange?.(false, false);
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowCancel);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDraggingAnyArenaDecor]);

  const handleTapGround = (e: React.MouseEvent<SVGRectElement>) => {
    if (suppressNextGroundTapRef.current) {
      suppressNextGroundTapRef.current = false;
      return;
    }
    if (eggStage !== null || dailyChestStage !== null || !svgRef.current) return;
    const rect = getSvgContentRect(svgRef.current);
    const tapX = ((e.clientX - rect.left) / rect.width) * 1200;
    const tapY = ((e.clientY - rect.top) / rect.height) * 720;
    if (tapY < 504) return;

    soundEngine.playTap();
    interactTimersRef.current.forEach((id) => window.clearTimeout(id));
    interactTimersRef.current = [];
    if (idleWalkTimerRef.current) {
      window.clearTimeout(idleWalkTimerRef.current);
      idleWalkTimerRef.current = null;
    }
    setIsIdleWalking(false);
    setActiveInteraction(null);
    chasingBallRef.current = null;
    setIsChasingBall(false);
    if (carriedWand) {
      onSetToyPosition?.(
        carriedWand.itemId,
        Math.round(petPosRef.current.x + (petFacingRight ? 155 : 85)),
        Math.min(680, Math.round(petPosRef.current.y + 215)),
        carriedWand.rotation
      );
      setCarriedWand(null);
    }

    setGroundTapRipple({ x: tapX, y: tapY, id: Date.now() });
    if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
    rippleTimerRef.current = window.setTimeout(() => {
      setGroundTapRipple(null);
      rippleTimerRef.current = null;
    }, 550);

    const targetX = Math.max(40, Math.min(920, Math.round(tapX - 120)));
    const targetY = Math.max(330, Math.min(445, Math.round(tapY - 214)));
    const dx = targetX - petPosRef.current.x;
    if (Math.abs(dx) > 8) {
      setPetFacingRight(dx > 0);
    }
    setPetPos({ x: targetX, y: targetY });
    setGroundTapPhase('walking');

    const tDone = window.setTimeout(() => {
      setGroundTapPhase(null);
      interactTimersRef.current = [];
    }, 1250);

    interactTimersRef.current = [tDone];
  };

  const handleInteractHotspot = (hotspotId: HotspotId, itemId: string) => {
    if (eggStage !== null || dailyChestStage !== null) return;
    soundEngine.playTap();
    setGroundTapPhase(null);
    interactTimersRef.current.forEach((id) => window.clearTimeout(id));
    interactTimersRef.current = [];
    if (idleWalkTimerRef.current) {
      window.clearTimeout(idleWalkTimerRef.current);
      idleWalkTimerRef.current = null;
    }
    setIsIdleWalking(false);

    const coord = HOTSPOT_COORDS[hotspotId];
    const targetX = coord.side === 'left' ? coord.x + 85 : coord.x - 205;
    const targetY =
      hotspotId === 'left_front' || hotspotId === 'right_front' ? 375 : 412;
    setPetFacingRight(coord.side === 'right');
    setPetPos({ x: targetX, y: targetY });

    setActiveInteraction({ hotspotId, itemId, phase: 'walking' });

    const tPlay = window.setTimeout(() => {
      soundEngine.playToyChime();
      setActiveInteraction({ hotspotId, itemId, phase: 'playing' });
      onInteractItem?.(itemId, 'play');
    }, 1150);

    const tHappy = window.setTimeout(() => {
      soundEngine.playCelebration();
      setActiveInteraction({ hotspotId, itemId, phase: 'happy' });
      onInteractItem?.(itemId, 'happy');
    }, 2970);

    const tDone = window.setTimeout(() => {
      setActiveInteraction(null);
      interactTimersRef.current = [];
    }, 4400);

    interactTimersRef.current = [tPlay, tHappy, tDone];
  };

  const hasCrown = earnedRelics.includes(CROWN_144_RELIC_ID);

  const isPlayPounce =
    !dailyChestStage &&
    eggStage === null &&
    activeInteraction?.phase === 'playing' &&
    !activeInteraction.itemId.startsWith('treat_') &&
    activeInteraction.itemId !== 'toy_celestial_orb';
  const isHappyHop =
    eggStage === null &&
    (isCelebrating ||
      dailyChestStage === 'opening' ||
      dailyChestStage === 'celebrating' ||
      activeInteraction?.phase === 'happy' ||
      feedingTreat?.petPhase === 'happy' ||
      (activeInteraction?.phase === 'playing' &&
        activeInteraction.itemId === 'toy_celestial_orb'));
  const petShadowClass = isWalking
    ? 'animate-shadowTrot'
    : isPlayPounce
    ? 'animate-shadowPounce'
    : isHappyHop
    ? 'animate-shadowHop'
    : undefined;

  const currentPetY =
    dailyChestStage === 'entering_start' ||
    dailyChestStage === 'entering' ||
    dailyChestStage === 'looking' ||
    dailyChestStage === 'flash_in' ||
    dailyChestStage === 'opening' ||
    dailyChestStage === 'celebrating'
      ? 338
      : eggStage !== null
      ? 390
      : petPos.y;
  const depthScale = Math.max(
    0.82,
    Math.min(1.18, Number((1 + ((currentPetY - 390) / 100) * 0.24).toFixed(3)))
  );

  const shadowCfg =
    eggStage !== null
      ? { cy: 202, rx: 58, ry: 15 }
      : SPECIES_SHADOW_CONFIG[speciesId];
  const petBottomY = eggStage !== null ? currentPetY + 205 : currentPetY + 240;
  const placed = equippedSlots.placedHotspots;
  const hasPlaced = placed && Object.values(placed).some(Boolean);
  const rawHotspotEntries: Array<[HotspotId, string]> = hasPlaced
    ? (Object.entries(placed!) as Array<[HotspotId, string | undefined]>).filter(
        (pair): pair is [HotspotId, string] => Boolean(pair[1])
      )
    : equippedSlots.interactive_toy
    ? [['left_mid', equippedSlots.interactive_toy]]
    : [];

  // Standing decorations & floor rugs are free-placed anywhere in the bottom 30%
  const explicitFreeDecor: PlacedDecorItem[] = equippedSlots.placedDecor ?? [];
  const explicitFreeIds = new Set(explicitFreeDecor.map((d) => d.itemId));
  const legacyFreeDecor: PlacedDecorItem[] = [];
  const hotspotEntries: Array<[HotspotId, string]> = [];

  for (const [hid, itemId] of rawHotspotEntries) {
    const slot = SHOP_ITEMS_BY_ID[itemId]?.slot;
    if (
      hid !== 'hanging_top' &&
      (slot === 'standing_decor' || slot === 'floor_rug')
    ) {
      if (!explicitFreeIds.has(itemId)) {
        if (hid === 'floor_rug' || slot === 'floor_rug') {
          legacyFreeDecor.push({
            itemId,
            x: 600,
            y: 667,
            flipped: Boolean(equippedSlots.placedHotspotsFlipped?.[hid]),
          });
        } else {
          const c = HOTSPOT_COORDS[hid];
          if (c) {
            legacyFreeDecor.push({
              itemId,
              x: c.x + 68,
              y: c.y + 116,
              flipped: Boolean(equippedSlots.placedHotspotsFlipped?.[hid]),
            });
          }
        }
      }
    } else {
      hotspotEntries.push([hid, itemId]);
    }
  }

  const resolvedFreeDecor: PlacedDecorItem[] = [
    ...explicitFreeDecor,
    ...legacyFreeDecor,
  ]
    .filter((d) => !optimisticRemovedDecor.includes(d.itemId))
    .map((d) => {
      const ov = optimisticMovedDecor[d.itemId];
      return ov ? { ...d, x: ov.x, y: ov.y } : d;
    });
  const freeRugs = resolvedFreeDecor.filter((d) => isRugDecor(d.itemId));
  const freeStanding = resolvedFreeDecor.filter((d) => !isRugDecor(d.itemId));
  const behindFreeDecor = freeStanding.filter((d) => {
    const effectiveY =
      draggingFreeDecor?.itemId === d.itemId ? draggingFreeDecor.y : d.y;
    return effectiveY <= petBottomY;
  });
  const frontFreeDecor = freeStanding.filter((d) => {
    const effectiveY =
      draggingFreeDecor?.itemId === d.itemId ? draggingFreeDecor.y : d.y;
    return effectiveY > petBottomY;
  });

  const renderFreeDecorGroup = (items: PlacedDecorItem[]) =>
    items.map((decor) => {
      const shopItem = SHOP_ITEMS_BY_ID[decor.itemId];
      if (!shopItem?.imageUrl) return null;
      const isDraggingThis = draggingFreeDecor?.itemId === decor.itemId;
      const drawX = isDraggingThis ? draggingFreeDecor.x : decor.x;
      const drawY = isDraggingThis ? draggingFreeDecor.y : decor.y;
      const { width, height } = getDecorRenderBox(decor.itemId);
      const halfW = Math.round(width / 2);
      return (
        <g
          key={`free_${decor.itemId}`}
          data-draggable-decor={isDecorMode ? 'true' : undefined}
          transform={`translate(${drawX - halfW}, ${drawY - height})`}
          onPointerDown={
            isDecorMode
              ? (e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  soundEngine.playTap();
                  try {
                    (e.currentTarget as Element).setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  const pt = toSvgCoords(e.clientX, e.clientY, false);
                  const nextFreeDrag = {
                    itemId: decor.itemId,
                    x: Math.round(pt.x),
                    y: Math.round(pt.y + height / 2),
                  };
                  draggingFreeDecorRef.current = nextFreeDrag;
                  setDraggingFreeDecor(nextFreeDrag);
                  onDecorDragStateChange?.(true, isOverDecorBoxClient(e.clientX, e.clientY));
                }
              : undefined
          }
          style={{
            pointerEvents: isDecorMode ? undefined : 'none',
            cursor: isDecorMode ? (isDraggingThis ? 'grabbing' : 'grab') : 'default',
            touchAction: isDecorMode ? 'none' : undefined,
            opacity: isDraggingThis ? 0.92 : 1,
          }}
        >
          <g
            transform={
              decor.flipped ? `translate(${width}, 0) scale(-1, 1)` : undefined
            }
          >
            <image
              href={shopItem.imageUrl}
              x="0"
              y="0"
              width={width}
              height={height}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        </g>
      );
    });

  const behindPetHotspots = hotspotEntries.filter(([hid]) => {
    if (hid === 'floor_rug' || hid === 'hanging_top') return false;
    const c = HOTSPOT_COORDS[hid];
    return c && c.y + 116 <= petBottomY;
  });
  const frontOfPetHotspots = hotspotEntries.filter(([hid]) => {
    if (hid === 'floor_rug' || hid === 'hanging_top') return false;
    const c = HOTSPOT_COORDS[hid];
    return c && c.y + 116 > petBottomY;
  });

  const renderHotspotGroup = (entries: Array<[HotspotId, string]>) =>
    entries.map(([hotspotId, itemId]) => {
      if (draggedToy?.hotspotId === hotspotId) return null;
      if (draggingDecor?.fromHotspotId === hotspotId) return null;
      const coord = HOTSPOT_COORDS[hotspotId];
      if (!coord) return null;
      const shopItem = SHOP_ITEMS_BY_ID[itemId];
      const isDecor = Boolean(shopItem && isDecorationItem(shopItem));
      const isPlayingThis =
        !isDecor &&
        activeInteraction?.hotspotId === hotspotId &&
        activeInteraction.phase === 'playing';
      const animClass = isDecor ? '' : getHotspotAnimClass(itemId, isPlayingThis);
      const shadowAnimClass = isDecor ? '' : getHotspotShadowAnimClass(itemId, isPlayingThis);
      const canClick = !isDecor && eggStage === null && dailyChestStage === null;
      const isFlipped = Boolean(equippedSlots.placedHotspotsFlipped?.[hotspotId]);
      const isDraggableToy = canClick && (isBallToy(itemId) || isWandToy(itemId));
      const itemSize = isDecor ? getDecorRenderSize(itemId) : 104;
      const drawOffsetX = isDecor ? Math.round((136 - itemSize) / 2) : 0;
      const drawOffsetY = isDecor ? 116 - itemSize : 0;
      return (
        <g
          key={hotspotId}
          transform={`translate(${coord.x}, ${coord.y})`}
          onPointerDown={
            isDecor && isDecorMode
              ? (e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  soundEngine.playTap();
                  try {
                    (e.currentTarget as Element).setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  const pt = toSvgCoords(e.clientX, e.clientY);
                  setDraggingDecor({
                    fromHotspotId: hotspotId,
                    itemId,
                    x: pt.x,
                    y: pt.y,
                    nearestHotspot: hotspotId,
                  });
                }
              : isDraggableToy
              ? (e) => handleToyPointerDown(e, hotspotId, itemId)
              : undefined
          }
          onClick={
            canClick && !isDraggableToy
              ? () => handleInteractHotspot(hotspotId, itemId)
              : undefined
          }
          style={{
            pointerEvents: isDecor && !isDecorMode ? 'none' : undefined,
            cursor:
              isDecor && isDecorMode
                ? 'grab'
                : isDraggableToy
                ? 'grab'
                : canClick
                ? 'pointer'
                : 'default',
            touchAction: (isDecor && isDecorMode) || isDraggableToy ? 'none' : undefined,
          }}
          className="outline-none focus:outline-none"
          role={canClick ? 'button' : undefined}
          tabIndex={canClick ? 0 : undefined}
          aria-label={canClick ? `Play with ${shopItem?.displayName ?? 'item'}` : undefined}
          onKeyDown={
            canClick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleInteractHotspot(hotspotId, itemId);
                  }
                }
              : undefined
          }
        >
          {!isDecor && <circle cx="52" cy="52" r="58" fill="transparent" />}
          {!isDecor && (
            <ellipse
              cx="52"
              cy="87"
              rx="48"
              ry="15"
              fill="url(#softGroundShadow)"
              className={shadowAnimClass}
            />
          )}
          <g className={animClass}>
            {shopItem?.imageUrl ? (
              <g
                transform={
                  isFlipped
                    ? `translate(${drawOffsetX + itemSize}, ${drawOffsetY}) scale(-1, 1)`
                    : `translate(${drawOffsetX}, ${drawOffsetY})`
                }
              >
                <image
                  href={shopItem.imageUrl}
                  x="0"
                  y="0"
                  width={itemSize}
                  height={itemSize}
                  preserveAspectRatio="xMidYMid meet"
                  style={
                    isDecor
                      ? undefined
                      : {
                          filter:
                            'drop-shadow(0px 2px 6px rgba(0,0,0,0.72)) drop-shadow(0px 8px 14px rgba(0,0,0,0.55))',
                        }
                  }
                />
              </g>
            ) : (
              <ToyInteractiveSlot
                penId={penId}
                itemId={itemId}
                isActive={isPlayingThis}
                disabled={!canClick}
                onTapToy={() => handleInteractHotspot(hotspotId, itemId)}
              />
            )}
          </g>
        </g>
      );
    });

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border-2 border-amber-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-lg">
      <svg
        ref={svgRef}
        viewBox="0 0 1200 720"
        className="block w-full h-auto"
        style={{
          touchAction:
            draggedToy?.isDragging ||
            Boolean(externalToyDrag) ||
            Boolean(externalTreatDrag) ||
            Boolean(externalDecorDrag) ||
            Boolean(draggingFreeDecor) ||
            Boolean(draggingDecor)
              ? 'none'
              : 'pan-y',
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        role="img"
        aria-label={`${penId} habitat diorama`}
      >
        <defs>
          <radialGradient id="softGroundShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.62" />
            <stop offset="52%" stopColor="#000000" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <mask id="treatBiteMask1" maskUnits="userSpaceOnUse" x="0" y="0" width="104" height="104">
            <rect x="0" y="0" width="104" height="104" fill="white" />
            <circle cx="72" cy="34" r="24" fill="black" />
            <circle cx="80" cy="54" r="20" fill="black" />
            <circle cx="56" cy="24" r="20" fill="black" />
          </mask>
          <mask id="treatBiteMask2" maskUnits="userSpaceOnUse" x="0" y="0" width="104" height="104">
            <rect x="0" y="0" width="104" height="104" fill="white" />
            <circle cx="72" cy="34" r="28" fill="black" />
            <circle cx="80" cy="58" r="28" fill="black" />
            <circle cx="48" cy="28" r="25" fill="black" />
            <circle cx="52" cy="54" r="25" fill="black" />
            <circle cx="70" cy="78" r="22" fill="black" />
          </mask>
        </defs>

        {/* Layer 0: sky_backdrop */}
        <LayeredSkyBackdrop penId={penId} itemId={equippedSlots.sky_backdrop} />

        {/* Tap-to-move ground zone (lower 30% of background: y >= 504) */}
        {eggStage === null && dailyChestStage === null && (
          <rect
            x="0"
            y="504"
            width="1200"
            height="216"
            fill="transparent"
            onClick={handleTapGround}
            style={{ cursor: 'pointer' }}
          />
        )}

        {/* Layer 1.5: Free-placed Floor Rugs (always under creature and standing decor) */}
        {renderFreeDecorGroup(freeRugs)}

        {groundTapRipple && (
          <g transform={`translate(${groundTapRipple.x}, ${groundTapRipple.y})`} style={{ pointerEvents: 'none' }}>
            <ellipse
              cx="0"
              cy="0"
              rx="28"
              ry="10"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="3"
              opacity="0.85"
              className="animate-ping"
            />
          </g>
        )}

        {/* Top Hanging Garland / Banner Layer (edge-to-edge 1200px wide, behind dragged food/toys) */}
        {(() => {
          const hangId = placed?.hanging_top;
          if (hangId && optimisticRemovedDecor.includes(hangId)) return null;
          const hangItem = hangId ? SHOP_ITEMS_BY_ID[hangId] : null;
          if (!hangItem?.imageUrl) return null;
          const isFlipped = Boolean(equippedSlots.placedHotspotsFlipped?.hanging_top);
          return (
            <g transform="translate(0, 0)" style={{ pointerEvents: 'none' }}>
              <g transform={isFlipped ? 'translate(1200, 0) scale(-1, 1)' : undefined}>
                <image
                  href={hangItem.imageUrl}
                  x="0"
                  y="0"
                  width="1200"
                  height="150"
                  preserveAspectRatio="none"
                />
              </g>
            </g>
          );
        })()}

        {/* Daily Treasure Chest (always behind the creature; up & right so eggs don't cover it) */}
        {(() => {
          if (dailyChestStage === null && dailyChestClaimedToday) {
            return null;
          }
          const isChestOpen =
            dailyChestStage === 'opening' ||
            dailyChestStage === 'celebrating' ||
            dailyChestStage === 'fading';
          const isChestFading = dailyChestStage === 'fading';
          return (
            <g
              onClick={
                dailyChestStage === null
                  ? () => {
                      if (!isChestOpen) {
                        setChestRattling(true);
                        window.setTimeout(() => setChestRattling(false), 550);
                      }
                      onTapChest?.(isChestOpen);
                    }
                  : undefined
              }
              style={{
                cursor: dailyChestStage === null && onTapChest ? 'pointer' : undefined,
                transformOrigin: '783px 491px',
                opacity: isChestFading ? 0 : 1,
                transition: isChestFading ? 'opacity 1100ms ease-out' : 'opacity 200ms ease-out',
              }}
              className={`${chestRattling ? 'animate-chestRock ' : ''}outline-none focus:outline-none`}
              role={dailyChestStage === null && onTapChest ? 'button' : undefined}
              tabIndex={dailyChestStage === null && onTapChest ? 0 : undefined}
              aria-label={isChestOpen ? 'Opened daily treasure chest' : 'Closed daily treasure chest'}
            >
              <ellipse cx="783" cy="524" rx="96" ry="25" fill="url(#softGroundShadow)" />
              <image
                href={
                  isChestOpen
                    ? '/assets/props/chest_open.png'
                    : '/assets/props/chest_closed.png'
                }
                x="710"
                y="418"
                width="145"
                height="145"
                preserveAspectRatio="xMidYMid meet"
                style={{ filter: 'drop-shadow(0px 6px 10px rgba(0,0,0,0.5))' }}
              />
              {isChestOpen && (
                <g style={{ pointerEvents: 'none' }}>
                  <path
                    d="M 725 439 L 728 447 L 736 450 L 728 453 L 725 461 L 722 453 L 714 450 L 722 447 Z"
                    fill="#FEF08A"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '0ms' }}
                  />
                  <path
                    d="M 783 419 L 786 427 L 794 430 L 786 433 L 783 441 L 780 433 L 772 430 L 780 427 Z"
                    fill="#FFFFFF"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '180ms' }}
                  />
                  <path
                    d="M 839 443 L 842 451 L 850 454 L 842 457 L 839 465 L 836 457 L 828 454 L 836 451 Z"
                    fill="#FDE047"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '360ms' }}
                  />
                  <path
                    d="M 739 491 L 741.5 497.5 L 748 500 L 741.5 502.5 L 739 509 L 736.5 502.5 L 730 500 L 736.5 497.5 Z"
                    fill="#FFFFFF"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '540ms' }}
                  />
                  <path
                    d="M 829 489 L 831.5 495.5 L 838 498 L 831.5 500.5 L 829 507 L 826.5 500.5 L 820 498 L 826.5 495.5 Z"
                    fill="#FEF08A"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '720ms' }}
                  />
                </g>
              )}
            </g>
          );
        })()}

        {/* Hotspot items & free-placed decor/toys higher up than the creature */}
        {renderHotspotGroup(behindPetHotspots)}
        {renderFreeDecorGroup(behindFreeDecor)}
        {activeToys
          .map((t) => {
            const ov = optimisticToyPos[t.itemId];
            return ov ? { ...t, x: ov.x, y: ov.y, rotation: ov.rotation } : t;
          })
          .filter(
            (t) =>
              t.y + 42 <= petBottomY &&
              carriedWand?.itemId !== t.itemId &&
              !(draggedToy?.fromActiveToy && draggedToy.itemId === t.itemId)
          )
          .map((toy) => {
            const shopItem = SHOP_ITEMS_BY_ID[toy.itemId];
            if (!shopItem?.imageUrl) return null;
            const isPickedUpExternally =
              externalToyDrag?.itemId === toy.itemId ||
              externalToyDrop?.itemId === toy.itemId;
            const isPlayingThis =
              activeInteraction?.hotspotId === null &&
              activeInteraction.itemId === toy.itemId &&
              activeInteraction.phase === 'playing';
            const animClass = getHotspotAnimClass(toy.itemId, isPlayingThis);
            const shadowAnimClass = getHotspotShadowAnimClass(toy.itemId, isPlayingThis);
            const canClick = eggStage === null && dailyChestStage === null && !isPickedUpExternally;
            return (
              <g
                key={toy.itemId}
                data-draggable-toy={canClick ? 'true' : undefined}
                transform={`translate(${toy.x - 52}, ${toy.y - 52})`}
                onPointerDown={
                  canClick
                    ? (e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onPickUpToy?.(toy.itemId, e.clientX, e.clientY);
                      }
                    : undefined
                }
                style={{
                  cursor: canClick ? 'grab' : 'default',
                  touchAction: canClick ? 'none' : undefined,
                  opacity: isPickedUpExternally ? 0 : 1,
                }}
                className="outline-none focus:outline-none"
                role={canClick ? 'button' : undefined}
                aria-label={canClick ? `Pick up ${shopItem.displayName}` : undefined}
              >
                <circle cx="52" cy="52" r="64" fill="transparent" />
                <ellipse
                  cx="52"
                  cy="87"
                  rx="48"
                  ry="15"
                  fill="url(#softGroundShadow)"
                  className={shadowAnimClass}
                />
                <g className={animClass}>
                  <g transform={`rotate(${toy.rotation ?? 0}, 52, 52)`}>
                    <image
                      href={shopItem.imageUrl}
                      x="0"
                      y="0"
                      width="104"
                      height="104"
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        filter:
                          'drop-shadow(0px 2px 6px rgba(0,0,0,0.72)) drop-shadow(0px 8px 14px rgba(0,0,0,0.55))',
                      }}
                    />
                  </g>
                </g>
              </g>
            );
          })}

        {/* Layer 4: pet_actor (always in front of chest) */}
        <g
          transform={
            dailyChestStage === 'entering_start'
              ? 'translate(-320, 338)'
              : dailyChestStage === 'entering' ||
                dailyChestStage === 'looking' ||
                dailyChestStage === 'flash_in' ||
                dailyChestStage === 'opening' ||
                dailyChestStage === 'celebrating'
              ? 'translate(500, 338)'
              : eggStage !== null
              ? 'translate(485, 390)'
              : `translate(${petPos.x}, ${petPos.y})`
          }
          onClick={
            !dailyChestStage
              ? eggStage === null
                ? onTapPet
                : onTapEgg
              : undefined
          }
          className="outline-none focus:outline-none"
          style={{
            opacity:
              isDecorMode ||
              Boolean(heldDecorPreview) ||
              dailyChestStage === 'entering_start'
                ? 0
                : 1,
            pointerEvents:
              isDecorMode || Boolean(heldDecorPreview) || Boolean(externalToyDrag)
                ? 'none'
                : undefined,
            transition:
              dailyChestStage === 'entering_start'
                ? 'none'
                : dailyChestStage === 'entering'
                ? 'transform 2400ms ease-in-out, opacity 250ms ease-out'
                : dailyChestStage === 'fading'
                ? 'transform 1200ms ease-in-out'
                : feedingTreat?.mode === 'held' || isChasingBall
                ? 'none'
                : isIdleWalking ||
                  groundTapPhase === 'walking' ||
                  activeInteraction?.phase === 'walking' ||
                  feedingTreat?.petPhase === 'walking'
                ? 'transform 1250ms ease-in-out'
                : activeInteraction
                ? 'transform 750ms ease-in-out'
                : 'transform 500ms ease-out',
            cursor:
              !dailyChestStage && (eggStage === null ? onTapPet : onTapEgg)
                ? 'pointer'
                : undefined,
          }}
        >
          <g
            transform={`translate(120, ${shadowCfg.cy}) scale(${depthScale}) translate(-120, -${shadowCfg.cy})`}
            style={{
              transition:
                dailyChestStage === 'entering_start'
                  ? 'none'
                  : 'transform 750ms ease-in-out',
            }}
          >
          <ellipse
            cx="120"
            cy={shadowCfg.cy}
            rx={shadowCfg.rx}
            ry={shadowCfg.ry}
            fill="url(#softGroundShadow)"
            className={petShadowClass}
            style={{ pointerEvents: 'none' }}
          />
          <g className={isWalking ? 'animate-trotBounce' : undefined}>
            <g
              transform={
                dailyChestStage === 'entering_start' ||
                dailyChestStage === 'entering' ||
                dailyChestStage === 'looking' ||
                dailyChestStage === 'flash_in' ||
                dailyChestStage === 'opening' ||
                dailyChestStage === 'celebrating' ||
                (!dailyChestStage && eggStage === null && petFacingRight)
                  ? 'translate(240, 0) scale(-1, 1)'
                  : undefined
              }
            >
              <PetActorSvg
                speciesId={speciesId}
                size={240}
                pose={
                  dailyChestStage === 'entering_start'
                    ? 'play'
                    : dailyChestStage === 'entering' || dailyChestStage === 'fading'
                    ? walkStep === 0
                      ? 'play'
                      : 'happy'
                    : dailyChestStage === 'looking' || dailyChestStage === 'flash_in'
                    ? 'idle'
                    : dailyChestStage === 'opening' || dailyChestStage === 'celebrating'
                    ? 'happy'
                    : isIdleWalking ||
                      groundTapPhase === 'walking' ||
                      isChasingBall ||
                      activeInteraction?.phase === 'walking' ||
                      feedingTreat?.petPhase === 'walking'
                    ? walkStep === 0
                      ? 'play'
                      : 'happy'
                    : activeInteraction?.phase === 'happy'
                    ? 'happy'
                    : activeInteraction?.phase === 'playing'
                    ? activeInteraction.itemId.startsWith('treat_') ||
                      activeInteraction.itemId === 'toy_celestial_orb'
                      ? 'happy'
                      : 'play'
                    : feedingTreat?.petPhase === 'happy'
                    ? 'happy'
                    : feedingTreat?.petPhase === 'eating'
                    ? 'play'
                    : undefined
                }
                isCelebrating={
                  isCelebrating ||
                  dailyChestStage === 'celebrating' ||
                  activeInteraction?.phase === 'happy' ||
                  feedingTreat?.petPhase === 'happy'
                }
                isYawning={isYawning}
                showCrown144={hasCrown}
                variant={variant}
                eggStage={eggStage}
                eggShakeLevel={eggShakeLevel}
                asSvgImage
              />
              {carriedWand && (() => {
                const wandItem = SHOP_ITEMS_BY_ID[carriedWand.itemId];
                if (!wandItem?.imageUrl) return null;
                return (
                  <g
                    transform="translate(45, 132) rotate(48) translate(-52, -52)"
                    style={{ pointerEvents: 'none' }}
                  >
                    <image
                      href={wandItem.imageUrl}
                      x="0"
                      y="0"
                      width="96"
                      height="96"
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        filter:
                          'drop-shadow(0px 3px 8px rgba(0,0,0,0.68)) drop-shadow(0px 8px 14px rgba(0,0,0,0.48))',
                      }}
                    />
                  </g>
                );
              })()}
            </g>
          </g>
          </g>
        </g>

        {/* Hotspot items & free-placed decor/toys lower down than the creature */}
        {renderHotspotGroup(frontOfPetHotspots)}
        {renderFreeDecorGroup(frontFreeDecor)}
        {activeToys
          .map((t) => {
            const ov = optimisticToyPos[t.itemId];
            return ov ? { ...t, x: ov.x, y: ov.y, rotation: ov.rotation } : t;
          })
          .filter(
            (t) =>
              t.y + 42 > petBottomY &&
              carriedWand?.itemId !== t.itemId &&
              !(draggedToy?.fromActiveToy && draggedToy.itemId === t.itemId)
          )
          .map((toy) => {
            const shopItem = SHOP_ITEMS_BY_ID[toy.itemId];
            if (!shopItem?.imageUrl) return null;
            const isPickedUpExternally =
              externalToyDrag?.itemId === toy.itemId ||
              externalToyDrop?.itemId === toy.itemId;
            const isPlayingThis =
              activeInteraction?.hotspotId === null &&
              activeInteraction.itemId === toy.itemId &&
              activeInteraction.phase === 'playing';
            const animClass = getHotspotAnimClass(toy.itemId, isPlayingThis);
            const shadowAnimClass = getHotspotShadowAnimClass(toy.itemId, isPlayingThis);
            const canClick = eggStage === null && dailyChestStage === null && !isPickedUpExternally;
            return (
              <g
                key={toy.itemId}
                data-draggable-toy={canClick ? 'true' : undefined}
                transform={`translate(${toy.x - 52}, ${toy.y - 52})`}
                onPointerDown={
                  canClick
                    ? (e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onPickUpToy?.(toy.itemId, e.clientX, e.clientY);
                      }
                    : undefined
                }
                style={{
                  cursor: canClick ? 'grab' : 'default',
                  touchAction: canClick ? 'none' : undefined,
                  opacity: isPickedUpExternally ? 0 : 1,
                }}
                className="outline-none focus:outline-none"
                role={canClick ? 'button' : undefined}
                aria-label={canClick ? `Pick up ${shopItem.displayName}` : undefined}
              >
                <circle cx="52" cy="52" r="64" fill="transparent" />
                <ellipse
                  cx="52"
                  cy="87"
                  rx="48"
                  ry="15"
                  fill="url(#softGroundShadow)"
                  className={shadowAnimClass}
                />
                <g className={animClass}>
                  <g transform={`rotate(${toy.rotation ?? 0}, 52, 52)`}>
                    <image
                      href={shopItem.imageUrl}
                      x="0"
                      y="0"
                      width="104"
                      height="104"
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        filter:
                          'drop-shadow(0px 2px 6px rgba(0,0,0,0.72)) drop-shadow(0px 8px 14px rgba(0,0,0,0.55))',
                      }}
                    />
                  </g>
                </g>
              </g>
            );
          })}

        {/* Active dragged/thrown/hand-fed treat with 3-bite SVG mask */}
        {feedingTreat && (() => {
          const treatItem = SHOP_ITEMS_BY_ID[feedingTreat.itemId];
          if (!treatItem?.imageUrl) return null;
          const groundY = Math.max(545, feedingTreat.y);
          const heightAbove = Math.max(0, groundY - feedingTreat.y);
          const shadowScale = Math.max(0.4, 1 - heightAbove / 420);
          const biteMask =
            feedingTreat.biteStage === 1
              ? 'url(#treatBiteMask1)'
              : feedingTreat.biteStage === 2
              ? 'url(#treatBiteMask2)'
              : undefined;
          return (
            <g style={{ pointerEvents: 'none' }}>
              {feedingTreat.biteStage < 3 && (
                <>
                  <ellipse
                    cx={feedingTreat.x}
                    cy={Math.min(600, Math.max(555, feedingTreat.y + 42))}
                    rx={44 * shadowScale}
                    ry={14 * shadowScale}
                    fill="url(#softGroundShadow)"
                    opacity={shadowScale}
                  />
                  <g
                    transform={
                      feedingTreat.mode === 'held'
                        ? `translate(${feedingTreat.x}, ${feedingTreat.y}) rotate(${feedingTreat.rotation}) translate(-52, -10)`
                        : `translate(${feedingTreat.x}, ${feedingTreat.y}) rotate(${feedingTreat.rotation}) translate(-52, -52)`
                    }
                  >
                    <g
                      className={
                        feedingTreat.biteStage > 0 ? 'animate-treatNibble' : undefined
                      }
                    >
                      <g mask={biteMask}>
                        <image
                          href={treatItem.imageUrl}
                          x="0"
                          y="0"
                          width="104"
                          height="104"
                          preserveAspectRatio="xMidYMid meet"
                        />
                      </g>
                    </g>
                  </g>
                </>
              )}
              {feedingTreat.biteStage > 0 && feedingTreat.biteStage < 3 && (
                <g transform={`translate(${feedingTreat.x - 52}, ${feedingTreat.y - 52})`}>
                  <circle cx="72" cy="36" r="4.5" fill="#FDE68A" className="animate-ping" />
                  <circle cx="88" cy="52" r="3.5" fill="#F59E0B" className="animate-ping" />
                  <circle cx="62" cy="60" r="3" fill="#FEF3C7" className="animate-ping" />
                </g>
              )}
            </g>
          );
        })()}

        {/* Live Decoration Drop Zones & Controls */}
        {(heldDecorPreview || draggingDecor || draggingFreeDecor) && (() => {
          const activeDragItemId =
            heldDecorPreview?.itemId ??
            draggingDecor?.itemId ??
            draggingFreeDecor!.itemId;
          const activeX =
            heldDecorPreview?.x ??
            draggingDecor?.x ??
            draggingFreeDecor!.x;
          const activeY =
            heldDecorPreview?.y ??
            draggingDecor?.y ??
            draggingFreeDecor!.y - getDecorRenderBox(activeDragItemId).height / 2;
          const activeNearest =
            heldDecorPreview?.nearestHotspot ??
            draggingDecor?.nearestHotspot ??
            null;
          const dragItem = SHOP_ITEMS_BY_ID[activeDragItemId];
          const isFreeStanding =
            dragItem?.slot === 'standing_decor' || dragItem?.slot === 'floor_rug';
          const compatible = isFreeStanding
            ? []
            : getCompatibleHotspotsForItem(activeDragItemId);
          return (
            <g style={{ pointerEvents: 'none' }}>
              {isFreeStanding && (
                <rect
                  x="20"
                  y="504"
                  width="1160"
                  height="206"
                  rx="24"
                  fill={
                    activeY >= 504
                      ? 'rgba(16, 185, 129, 0.22)'
                      : 'rgba(255, 255, 255, 0.12)'
                  }
                  stroke={activeY >= 504 ? '#34D399' : '#FDE68A'}
                  strokeWidth={activeY >= 504 ? 4 : 2.5}
                  strokeDasharray="10 8"
                />
              )}
              {compatible.map((hid) => {
                const isTarget = activeNearest === hid;
                if (hid === 'floor_rug') {
                  return (
                    <ellipse
                      key={hid}
                      cx="600"
                      cy="591"
                      rx="195"
                      ry="74"
                      fill={isTarget ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.12)'}
                      stroke={isTarget ? '#34D399' : '#FDE68A'}
                      strokeWidth={isTarget ? 4 : 2.5}
                      strokeDasharray="10 8"
                    />
                  );
                }
                if (hid === 'hanging_top') {
                  return (
                    <rect
                      key={hid}
                      x="0"
                      y="0"
                      width="1200"
                      height="150"
                      rx="0"
                      fill={isTarget ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.1)'}
                      stroke={isTarget ? '#34D399' : '#FDE68A'}
                      strokeWidth={isTarget ? 4 : 2.5}
                      strokeDasharray="10 8"
                    />
                  );
                }
                const c = HOTSPOT_COORDS[hid];
                return (
                  <circle
                    key={hid}
                    cx={c.x + 68}
                    cy={c.y + 68}
                    r="68"
                    fill={isTarget ? 'rgba(16, 185, 129, 0.28)' : 'rgba(255, 255, 255, 0.14)'}
                    stroke={isTarget ? '#34D399' : '#FDE68A'}
                    strokeWidth={isTarget ? 4 : 2.5}
                    strokeDasharray="8 6"
                  />
                );
              })}
              {!draggingFreeDecor && dragItem?.imageUrl && (() => {
                const { width, height } =
                  dragItem.slot === 'standing_decor' || dragItem.slot === 'floor_rug'
                    ? getDecorRenderBox(activeDragItemId)
                    : { width: 128, height: 128 };
                return (
                  <image
                    href={dragItem.imageUrl}
                    x={activeX - Math.round(width / 2)}
                    y={activeY - Math.round(height / 2)}
                    width={width}
                    height={height}
                    preserveAspectRatio="xMidYMid meet"
                    opacity="0.92"
                  />
                );
              })()}
            </g>
          );
        })()}

        {isDecorMode &&
          !heldDecorPreview &&
          !draggingDecor &&
          !draggingFreeDecor &&
          hotspotEntries.map(([hid]) => {
            const c = getHotspotCenter(hid);
            const btnY = hid === 'hanging_top' ? 86 : Math.max(12, c.y - 104);
            return (
              <g key={`ctrl_${hid}`} transform={`translate(${c.x}, ${btnY})`} data-decor-control="true">
                <g
                  transform="translate(-24, 0)"
                  data-decor-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playTap();
                    onFlipDecorHotspot?.(hid);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x="0"
                    y="0"
                    width="48"
                    height="48"
                    rx="14"
                    fill="#171717"
                    fillOpacity="0.88"
                    stroke="#FFFFFF"
                    strokeOpacity="0.5"
                    strokeWidth="2"
                  />
                  <text
                    x="24"
                    y="32"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="24"
                    fontWeight="900"
                  >
                    ⇄
                  </text>
                </g>
              </g>
            );
          })}

        {isDecorMode &&
          !heldDecorPreview &&
          !draggingDecor &&
          !draggingFreeDecor &&
          resolvedFreeDecor.map((decor) => {
            const { height } = getDecorRenderBox(decor.itemId);
            const btnX = Math.max(48, Math.min(1152, decor.x));
            const btnY = Math.max(12, decor.y - height - 42);
            return (
              <g
                key={`ctrl_free_${decor.itemId}`}
                transform={`translate(${btnX}, ${btnY})`}
                data-decor-control="true"
              >
                <g
                  transform="translate(-24, 0)"
                  data-decor-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playTap();
                    onFlipFreeDecor?.(decor.itemId);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x="0"
                    y="0"
                    width="48"
                    height="48"
                    rx="14"
                    fill="#171717"
                    fillOpacity="0.88"
                    stroke="#FFFFFF"
                    strokeOpacity="0.5"
                    strokeWidth="2"
                  />
                  <text
                    x="24"
                    y="32"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="24"
                    fontWeight="900"
                  >
                    ⇄
                  </text>
                </g>
              </g>
            );
          })}

        {/* Held toy being pulled out of the Toy Box or picked up */}
        {(() => {
          const activeHeldToy =
            heldToyPreview ??
            (externalToyDrag && eggStage === null && dailyChestStage === null && svgRef.current
              ? (() => {
                  const pt = toSvgCoords(externalToyDrag.clientX, externalToyDrag.clientY);
                  return {
                    itemId: externalToyDrag.itemId,
                    x: Math.max(58, Math.min(1142, pt.x)),
                    y: Math.max(58, Math.min(585, pt.y)),
                    rotation: 0,
                  };
                })()
              : null);
          if (!activeHeldToy) return null;
          const shopItem = SHOP_ITEMS_BY_ID[activeHeldToy.itemId];
          if (!shopItem?.imageUrl) return null;
          const isWand = isWandToy(activeHeldToy.itemId);
          const existingBallRot = !isWand
            ? (activeToys.find((t) => t.itemId === activeHeldToy.itemId)?.rotation ?? 0)
            : 0;
          const groundY = Math.max(545, activeHeldToy.y);
          const heightAbove = Math.max(0, groundY - activeHeldToy.y);
          const shadowScale = Math.max(0.4, 1 - heightAbove / 420);
          return (
            <g style={{ pointerEvents: 'none' }}>
              <ellipse
                cx={activeHeldToy.x}
                cy={Math.min(600, Math.max(555, activeHeldToy.y + (isWand ? 10 : 42)))}
                rx={44 * shadowScale}
                ry={14 * shadowScale}
                fill="url(#softGroundShadow)"
                opacity={shadowScale}
              />
              <g
                transform={
                  isWand
                    ? `translate(${activeHeldToy.x}, ${activeHeldToy.y}) rotate(${-42 + activeHeldToy.rotation}) translate(-19, -88)`
                    : `translate(${activeHeldToy.x}, ${activeHeldToy.y}) rotate(${existingBallRot}) translate(-52, -52)`
                }
              >
                <image
                  href={shopItem.imageUrl}
                  x="0"
                  y="0"
                  width="104"
                  height="104"
                  preserveAspectRatio="xMidYMid meet"
                  style={{
                    filter:
                      'drop-shadow(0px 4px 10px rgba(0,0,0,0.7)) drop-shadow(0px 10px 18px rgba(0,0,0,0.5))',
                  }}
                />
              </g>
            </g>
          );
        })()}

        {/* Active dragged/thrown toy with dynamic ground shadow */}
        {draggedToy && (() => {
          const shopItem = SHOP_ITEMS_BY_ID[draggedToy.itemId];
          if (!shopItem?.imageUrl) return null;
          const isWand = isWandToy(draggedToy.itemId);
          const groundY = draggedToy.hotspotId
            ? Math.max(515, Math.min(595, HOTSPOT_COORDS[draggedToy.hotspotId].y + 52))
            : 560;
          const heightAbove = Math.max(0, groundY - draggedToy.y);
          const shadowScale = Math.max(0.42, 1 - heightAbove / 420);
          return (
            <g style={{ pointerEvents: 'none' }}>
              <ellipse
                cx={draggedToy.x}
                cy={groundY + 35}
                rx={48 * shadowScale}
                ry={15 * shadowScale}
                fill="url(#softGroundShadow)"
                opacity={shadowScale}
              />
              <g
                transform={
                  isWand && draggedToy.isDragging
                    ? `translate(${draggedToy.x}, ${draggedToy.y}) rotate(${-25 + draggedToy.rotation})`
                    : `translate(${draggedToy.x}, ${draggedToy.y}) rotate(${draggedToy.rotation})`
                }
              >
                <image
                  href={shopItem.imageUrl}
                  x="-52"
                  y={isWand && draggedToy.isDragging ? '-92' : '-52'}
                  width="104"
                  height="104"
                  preserveAspectRatio="xMidYMid meet"
                  style={{
                    filter:
                      'drop-shadow(0px 4px 10px rgba(0,0,0,0.7)) drop-shadow(0px 10px 18px rgba(0,0,0,0.5))',
                  }}
                />
              </g>
            </g>
          );
        })()}

        {/* Floating Key & Coin Badge during Daily Chest Ceremony */}
        {(dailyChestStage === 'entering_start' ||
          dailyChestStage === 'entering' ||
          dailyChestStage === 'looking' ||
          dailyChestStage === 'flash_in') && (
          <g
            transform={
              dailyChestStage === 'entering_start'
                ? 'translate(-145, 488)'
                : dailyChestStage === 'entering' || dailyChestStage === 'looking'
                ? 'translate(675, 488)'
                : 'translate(750, 473)'
            }
            style={{
              opacity: dailyChestStage === 'entering_start' ? 0 : 1,
              transition:
                dailyChestStage === 'entering_start'
                  ? 'none'
                  : dailyChestStage === 'entering'
                  ? 'transform 2400ms ease-in-out, opacity 250ms ease-out'
                  : 'transform 450ms ease-in-out',
            }}
          >
            <g
              transform={dailyChestStage === 'flash_in' ? 'rotate(-45, 30, 30)' : 'rotate(-35, 30, 30)'}
              style={{ transition: 'transform 450ms ease-in-out' }}
            >
              <g className={dailyChestStage === 'entering' ? 'animate-trotBounce' : undefined}>
                <g transform="translate(60, 0) scale(-1, 1)">
                  <image
                    href="/assets/props/chest_key.png"
                    x="0"
                    y="0"
                    width="60"
                    height="60"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
                <g style={{ pointerEvents: 'none' }}>
                  <path
                    d="M 6 6 L 8.5 12.5 L 15 15 L 8.5 17.5 L 6 24 L 3.5 17.5 L -3 15 L 3.5 12.5 Z"
                    fill="#FEF08A"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '0ms' }}
                  />
                  <path
                    d="M 54 0 L 56 5.5 L 61.5 7.5 L 56 9.5 L 54 15 L 52 9.5 L 46.5 7.5 L 52 5.5 Z"
                    fill="#FFFFFF"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '180ms' }}
                  />
                  <path
                    d="M 60 32 L 62 37 L 67 39 L 62 41 L 60 46 L 58 41 L 53 39 L 58 37 Z"
                    fill="#FDE047"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '360ms' }}
                  />
                  <path
                    d="M 40 50 L 42 55.5 L 47.5 57.5 L 42 59.5 L 40 65 L 38 59.5 L 32.5 57.5 L 38 55.5 Z"
                    fill="#FFFFFF"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '540ms' }}
                  />
                  <path
                    d="M 4 44 L 6 49 L 11 51 L 6 53 L 4 58 L 2 53 L -3 51 L 2 49 Z"
                    fill="#FEF08A"
                    className="animate-keyTwinkle"
                    style={{ animationDelay: '720ms' }}
                  />
                </g>
              </g>
            </g>
          </g>
        )}

        {(dailyChestStage === 'opening' || dailyChestStage === 'celebrating') &&
          dailyBonusCoins > 0 && (
            <g transform="translate(783, 388)">
              <rect
                x="-50"
                y="-22"
                width="100"
                height="38"
                rx="19"
                fill="#171717"
                fillOpacity="0.88"
                stroke="#F59E0B"
                strokeWidth="2.5"
              />
              <image
                href="/assets/icons/icon_coin.png"
                x="-36"
                y="-14"
                width="24"
                height="24"
                preserveAspectRatio="xMidYMid meet"
              />
              <text
                x="12"
                y="3"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="18"
                fontWeight="900"
              >
                {dailyBonusCoins}
              </text>
            </g>
          )}

      </svg>

      {/* Native HTML touch-action:none hit targets over active toys so vertical throws never trigger browser pan-y scroll */}
      {eggStage === null &&
        dailyChestStage === null &&
        !isDecorMode &&
        activeToys
          .map((t) => {
            const ov = optimisticToyPos[t.itemId];
            return ov ? { ...t, x: ov.x, y: ov.y, rotation: ov.rotation } : t;
          })
          .filter(
            (t) =>
              carriedWand?.itemId !== t.itemId &&
              !(draggedToy?.fromActiveToy && draggedToy.itemId === t.itemId)
          )
          .map((toy) => {
            const shopItem = SHOP_ITEMS_BY_ID[toy.itemId];
            if (!shopItem?.imageUrl) return null;
            return (
              <div
                key={`hit_${toy.itemId}`}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  if (externalToyDrag?.itemId === toy.itemId) return;
                  e.stopPropagation();
                  e.preventDefault();
                  onPickUpToy?.(toy.itemId, e.clientX, e.clientY);
                }}
                style={{
                  left: `${(toy.x / 1200) * 100}%`,
                  top: `${(toy.y / 720) * 100}%`,
                  touchAction: 'none',
                }}
                aria-hidden="true"
                className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 sm:w-24 sm:h-24 cursor-grab active:cursor-grabbing select-none z-10"
              />
            );
          })}
    </div>
  );
};
