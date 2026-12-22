import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { SHOP_ITEMS_BY_ID } from '../data/shopCatalog';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import {
  AttemptRecord,
  EquippedSlots,
  FactStatsSummary,
  HotspotId,
  PenId,
  PetVariant,
  SpeciesId,
} from '../engine/types';
import { LayeredSkyBackdrop } from './LayeredSkyBackdrop';
import { ToyInteractiveSlot } from './ToyInteractiveSlot';

export const HOTSPOT_COORDS: Record<
  HotspotId,
  { x: number; y: number; side: 'left' | 'right'; label: string }
> = {
  left_front: { x: 98, y: 495, side: 'left', label: 'Left' },
  left_mid: { x: 288, y: 545, side: 'left', label: 'Mid-Left' },
  right_mid: { x: 808, y: 545, side: 'right', label: 'Mid-Right' },
  right_front: { x: 998, y: 495, side: 'right', label: 'Right' },
};

function getHotspotAnimClass(itemId: string, isActive: boolean): string {
  if (!isActive) return '';
  if (
    itemId === 'toy_acorn_ball' ||
    itemId === 'toy_ember_ball' ||
    itemId === 'toy_bouncy_orb'
  ) {
    return 'animate-toyBallBounce';
  }
  if (itemId === 'toy_celestial_orb') return 'animate-toyOrbFloat';
  if (itemId === 'toy_feather_wand') return 'animate-toyWandFlutter';
  if (itemId === 'toy_spark_ribbon') return 'animate-toyRibbonTwirl';
  if (
    itemId === 'treat_ember_berry' ||
    itemId === 'treat_cloud_puff' ||
    itemId === 'treat_star_fruit'
  ) {
    return 'animate-treatNibble';
  }
  return 'animate-gentleHop';
}

function getHotspotShadowAnimClass(itemId: string, isActive: boolean): string {
  if (!isActive) return '';
  if (
    itemId === 'toy_acorn_ball' ||
    itemId === 'toy_ember_ball' ||
    itemId === 'toy_bouncy_orb'
  ) {
    return 'animate-shadowBallBounce';
  }
  if (itemId === 'toy_celestial_orb') return 'animate-shadowOrbFloat';
  if (itemId === 'toy_feather_wand') return 'animate-shadowWandFlutter';
  if (itemId === 'toy_spark_ribbon') return 'animate-shadowRibbonTwirl';
  if (
    itemId === 'treat_ember_berry' ||
    itemId === 'treat_cloud_puff' ||
    itemId === 'treat_star_fruit'
  ) {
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
}) => {
  const [activeInteraction, setActiveInteraction] = useState<{
    hotspotId: HotspotId;
    itemId: string;
    phase: 'walking' | 'playing' | 'happy';
  } | null>(null);
  const [groundTapPhase, setGroundTapPhase] = useState<'walking' | null>(null);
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

  const isWalking =
    dailyChestStage === 'entering' ||
    dailyChestStage === 'fading' ||
    isIdleWalking ||
    groundTapPhase === 'walking' ||
    activeInteraction?.phase === 'walking';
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

  // Gentle idle wandering when the pet is awake and not in a ceremony/interaction
  useEffect(() => {
    if (
      eggStage !== null ||
      dailyChestStage !== null ||
      activeInteraction ||
      groundTapPhase !== null ||
      isYawning
    ) {
      return;
    }
    const scheduleNext = () => {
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
    };

    const intervalId = window.setInterval(scheduleNext, 5400);
    return () => {
      window.clearInterval(intervalId);
      if (idleWalkTimerRef.current) {
        window.clearTimeout(idleWalkTimerRef.current);
        idleWalkTimerRef.current = null;
      }
      setIsIdleWalking(false);
    };
  }, [eggStage, dailyChestStage, activeInteraction, groundTapPhase, isYawning]);

  useEffect(() => {
    return () => {
      interactTimersRef.current.forEach((id) => window.clearTimeout(id));
      interactTimersRef.current = [];
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
    };
  }, []);

  const handleTapGround = (e: React.MouseEvent<SVGRectElement>) => {
    if (eggStage !== null || dailyChestStage !== null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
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
      (activeInteraction?.phase === 'playing' &&
        (activeInteraction.itemId.startsWith('treat_') ||
          activeInteraction.itemId === 'toy_celestial_orb')));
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
  const petFeetY = currentPetY + shadowCfg.cy;
  const placed = equippedSlots.placedHotspots;
  const hasPlaced = placed && Object.values(placed).some(Boolean);
  const hotspotEntries: Array<[HotspotId, string]> = hasPlaced
    ? (Object.entries(placed!) as Array<[HotspotId, string | undefined]>).filter(
        (pair): pair is [HotspotId, string] => Boolean(pair[1])
      )
    : equippedSlots.interactive_toy
    ? [['left_mid', equippedSlots.interactive_toy]]
    : [];

  const behindPetHotspots = hotspotEntries.filter(([hid]) => {
    const c = HOTSPOT_COORDS[hid];
    return c && c.y + 87 < petFeetY;
  });
  const frontOfPetHotspots = hotspotEntries.filter(([hid]) => {
    const c = HOTSPOT_COORDS[hid];
    return c && c.y + 87 >= petFeetY;
  });

  const renderHotspotGroup = (entries: Array<[HotspotId, string]>) =>
    entries.map(([hotspotId, itemId]) => {
      const coord = HOTSPOT_COORDS[hotspotId];
      if (!coord) return null;
      const shopItem = SHOP_ITEMS_BY_ID[itemId];
      const isPlayingThis =
        activeInteraction?.hotspotId === hotspotId &&
        activeInteraction.phase === 'playing';
      const animClass = getHotspotAnimClass(itemId, isPlayingThis);
      const shadowAnimClass = getHotspotShadowAnimClass(itemId, isPlayingThis);
      const canClick = eggStage === null && dailyChestStage === null;
      const isFlipped = Boolean(equippedSlots.placedHotspotsFlipped?.[hotspotId]);
      return (
        <g
          key={hotspotId}
          transform={`translate(${coord.x}, ${coord.y})`}
          onClick={canClick ? () => handleInteractHotspot(hotspotId, itemId) : undefined}
          style={{ cursor: canClick ? 'pointer' : 'default' }}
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
          <circle cx="52" cy="52" r="58" fill="transparent" />
          <ellipse
            cx="52"
            cy="87"
            rx="48"
            ry="15"
            fill="url(#softGroundShadow)"
            className={shadowAnimClass}
          />
          <g className={animClass}>
            {shopItem?.imageUrl ? (
              <g transform={isFlipped ? 'translate(104, 0) scale(-1, 1)' : undefined}>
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
        role="img"
        aria-label={`${penId} habitat diorama`}
      >
        <defs>
          <radialGradient id="softGroundShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.62" />
            <stop offset="52%" stopColor="#000000" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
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

        {/* Hotspot items higher up than the creature (render behind creature) */}
        {renderHotspotGroup(behindPetHotspots)}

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
            opacity: dailyChestStage === 'entering_start' ? 0 : 1,
            transition:
              dailyChestStage === 'entering_start'
                ? 'none'
                : dailyChestStage === 'entering'
                ? 'transform 2400ms ease-in-out, opacity 250ms ease-out'
                : dailyChestStage === 'fading'
                ? 'transform 1200ms ease-in-out'
                : isIdleWalking ||
                  groundTapPhase === 'walking' ||
                  activeInteraction?.phase === 'walking'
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
                    : activeInteraction?.phase === 'happy'
                    ? 'happy'
                    : activeInteraction?.phase === 'playing'
                    ? activeInteraction.itemId.startsWith('treat_') ||
                      activeInteraction.itemId === 'toy_celestial_orb'
                      ? 'happy'
                      : 'play'
                    : isIdleWalking ||
                      groundTapPhase === 'walking' ||
                      activeInteraction?.phase === 'walking'
                    ? walkStep === 0
                      ? 'play'
                      : 'happy'
                    : undefined
                }
                isCelebrating={
                  isCelebrating ||
                  dailyChestStage === 'celebrating' ||
                  activeInteraction?.phase === 'happy'
                }
                isYawning={isYawning}
                showCrown144={hasCrown}
                variant={variant}
                eggStage={eggStage}
                eggShakeLevel={eggShakeLevel}
                asSvgImage
              />
            </g>
          </g>
          </g>
        </g>

        {/* Hotspot items lower down than the creature (render in front of creature) */}
        {renderHotspotGroup(frontOfPetHotspots)}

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
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="18"
                fontWeight="900"
              >
                🪙 {dailyBonusCoins}
              </text>
            </g>
          )}

      </svg>
    </div>
  );
};
