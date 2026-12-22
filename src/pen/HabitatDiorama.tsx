import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import {
  AttemptRecord,
  EquippedSlots,
  FactStatsSummary,
  PenId,
  PetVariant,
  SpeciesId,
} from '../engine/types';
import { LayeredBackDecor } from './LayeredBackDecor';
import { LayeredFeatureStructure } from './LayeredFeatureStructure';
import { LayeredGroundTerrain } from './LayeredGroundTerrain';
import { LayeredSkyBackdrop } from './LayeredSkyBackdrop';
import { ToyInteractiveSlot } from './ToyInteractiveSlot';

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
}) => {
  const [toyActive, setToyActive] = useState(false);
  const [chestRattling, setChestRattling] = useState(false);
  const [walkStep, setWalkStep] = useState<0 | 1>(0);

  const isWalking = dailyChestStage === 'entering' || dailyChestStage === 'fading';
  useEffect(() => {
    if (!isWalking) {
      setWalkStep(0);
      return;
    }
    const id = window.setInterval(() => {
      setWalkStep((prev) => (prev === 0 ? 1 : 0));
    }, 600);
    return () => window.clearInterval(id);
  }, [isWalking]);

  const handleTapToy = () => {
    if (eggStage !== null) return;
    soundEngine.playToyChime();
    setToyActive(true);
    setTimeout(() => setToyActive(false), 1500);
  };

  const fgProp = equippedSlots.foreground_prop;
  const ambientFx = equippedSlots.ambient_fx;
  const hasCrown = earnedRelics.includes(CROWN_144_RELIC_ID);

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border-2 border-amber-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-lg">
      <svg
        viewBox="0 0 1200 720"
        className="block w-full h-auto"
        role="img"
        aria-label={`${penId} habitat diorama`}
      >
        {/* Layer 0: sky_backdrop */}
        <LayeredSkyBackdrop penId={penId} itemId={equippedSlots.sky_backdrop} />

        {/* Layer 1: ground_terrain (only for legacy SVG gradient skies) */}
        {(equippedSlots.sky_backdrop === 'sky_sunset_glow' ||
          equippedSlots.sky_backdrop === 'sky_starry_twilight') && (
          <LayeredGroundTerrain penId={penId} itemId={equippedSlots.ground_terrain} />
        )}

        {/* Layer 2: back_decor */}
        <LayeredBackDecor penId={penId} itemId={equippedSlots.back_decor} />

        {/* Layer 3: feature_structure */}
        <LayeredFeatureStructure penId={penId} itemId={equippedSlots.feature_structure} />

        {/* Layer 4: pet_actor */}
        <g
          transform={
            dailyChestStage === 'entering_start'
              ? 'translate(-320, 395)'
              : dailyChestStage === 'entering' ||
                dailyChestStage === 'looking' ||
                dailyChestStage === 'flash_in' ||
                dailyChestStage === 'opening' ||
                dailyChestStage === 'celebrating'
              ? 'translate(630, 395)'
              : toyActive
              ? 'translate(390, 365)'
              : 'translate(485, 390)'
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
                : 'transform 350ms ease-out',
            cursor:
              !dailyChestStage && (eggStage === null ? onTapPet : onTapEgg)
                ? 'pointer'
                : undefined,
          }}
        >
          <g className={isWalking ? 'animate-trotBounce' : undefined}>
            <g
              transform={
                dailyChestStage === 'entering_start' ||
                dailyChestStage === 'entering' ||
                dailyChestStage === 'looking' ||
                dailyChestStage === 'flash_in' ||
                dailyChestStage === 'opening' ||
                dailyChestStage === 'celebrating'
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
                    : undefined
                }
                isCelebrating={
                  toyActive || isCelebrating || dailyChestStage === 'celebrating'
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

        {/* Layer 5: interactive_toy (visible always, non-interactive while egg or during daily chest) */}
        <ToyInteractiveSlot
          penId={penId}
          itemId={equippedSlots.interactive_toy}
          isActive={toyActive}
          disabled={eggStage !== null || dailyChestStage !== null}
          onTapToy={handleTapToy}
        />

        {/* Daily Treasure Chest (closed until opened, sparkles when open, fades away after) */}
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
            <g>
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
                  transformOrigin: '935px 575px',
                  opacity: isChestFading ? 0 : 1,
                  transition: isChestFading ? 'opacity 1100ms ease-out' : 'opacity 200ms ease-out',
                }}
                className={`${chestRattling ? 'animate-chestRock ' : ''}outline-none focus:outline-none`}
                role={dailyChestStage === null && onTapChest ? 'button' : undefined}
                tabIndex={dailyChestStage === null && onTapChest ? 0 : undefined}
                aria-label={isChestOpen ? 'Opened daily treasure chest' : 'Closed daily treasure chest'}
              >
                <image
                  href={
                    isChestOpen
                      ? '/assets/props/chest_open.png'
                      : '/assets/props/chest_closed.png'
                  }
                  x="850"
                  y="490"
                  width="170"
                  height="170"
                  preserveAspectRatio="xMidYMid meet"
                />
                {isChestOpen && (
                  <g style={{ pointerEvents: 'none' }}>
                    <path
                      d="M 868 515 L 871 523 L 879 526 L 871 529 L 868 537 L 865 529 L 857 526 L 865 523 Z"
                      fill="#FEF08A"
                      className="animate-keyTwinkle"
                      style={{ animationDelay: '0ms' }}
                    />
                    <path
                      d="M 935 492 L 938 500 L 946 503 L 938 506 L 935 514 L 932 506 L 924 503 L 932 500 Z"
                      fill="#FFFFFF"
                      className="animate-keyTwinkle"
                      style={{ animationDelay: '180ms' }}
                    />
                    <path
                      d="M 1002 518 L 1005 526 L 1013 529 L 1005 532 L 1002 540 L 999 532 L 991 529 L 999 526 Z"
                      fill="#FDE047"
                      className="animate-keyTwinkle"
                      style={{ animationDelay: '360ms' }}
                    />
                    <path
                      d="M 885 572 L 887.5 578.5 L 894 581 L 887.5 583.5 L 885 590 L 882.5 583.5 L 876 581 L 882.5 578.5 Z"
                      fill="#FFFFFF"
                      className="animate-keyTwinkle"
                      style={{ animationDelay: '540ms' }}
                    />
                    <path
                      d="M 988 570 L 990.5 576.5 L 997 579 L 990.5 581.5 L 988 588 L 985.5 581.5 L 979 579 L 985.5 576.5 Z"
                      fill="#FEF08A"
                      className="animate-keyTwinkle"
                      style={{ animationDelay: '720ms' }}
                    />
                  </g>
                )}
              </g>

          {/* Key carried by the pet to the chest lock */}
          {(dailyChestStage === 'entering_start' ||
            dailyChestStage === 'entering' ||
            dailyChestStage === 'looking' ||
            dailyChestStage === 'flash_in') && (
            <g
              transform={
                dailyChestStage === 'entering_start'
                  ? 'translate(-145, 550)'
                  : dailyChestStage === 'entering' || dailyChestStage === 'looking'
                  ? 'translate(805, 550)'
                  : 'translate(895, 545)'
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
                  {/* Rapidly twinkling sparkles around the key */}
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
              <g transform="translate(935, 455)">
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
          </g>
          );
        })()}

        {/* Layer 6: foreground_prop */}
        <g>
          {fgProp === 'prop_berry_bowl' && (
            <g transform="translate(720, 560)">
              <path d="M 10 30 Q 45 64 80 30 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="2.5" />
              <circle cx="32" cy="24" r="9" fill="#EC4899" />
              <circle cx="48" cy="20" r="10" fill="#A855F7" />
              <circle cx="60" cy="26" r="8" fill="#F43F5E" />
            </g>
          )}
          {fgProp === 'prop_moss_cushion' && (
            <g transform="translate(700, 558)">
              <ellipse cx="55" cy="40" rx="52" ry="22" fill="#A7F3D0" stroke="#059669" strokeWidth="2.5" />
              <ellipse cx="55" cy="36" rx="34" ry="12" fill="#6EE7B7" opacity="0.7" />
            </g>
          )}
          {fgProp === 'prop_obsidian_bowl' && (
            <g transform="translate(720, 560)">
              <path d="M 10 30 Q 45 64 80 30 Z" fill="#334155" stroke="#0F172A" strokeWidth="2.5" />
              <circle cx="45" cy="26" r="12" fill="#FB923C" opacity="0.8" />
            </g>
          )}
          {fgProp === 'prop_stone_lantern' && (
            <g transform="translate(740, 520)">
              <rect x="16" y="40" width="24" height="44" rx="4" fill="#94A3B8" />
              <rect x="10" y="18" width="36" height="26" rx="6" fill="#FEF3C7" stroke="#64748B" strokeWidth="2.5" />
              <polygon points="4,20 28,2 52,20" fill="#64748B" />
            </g>
          )}
          {fgProp === 'prop_starlight_rug' && (
            <g transform="translate(460, 575)">
              <ellipse cx="140" cy="32" rx="135" ry="28" fill="#DDD6FE" stroke="#8B5CF6" strokeWidth="2.5" />
              <ellipse cx="140" cy="32" rx="95" ry="18" fill="#FDE68A" opacity="0.55" />
            </g>
          )}
        </g>

        {/* Layer 7: ambient_fx */}
        {ambientFx === 'fx_aurora_sparkles' && (
          <g>
            {[
              [220, 180],
              [390, 220],
              [780, 170],
              [960, 260],
              [620, 140],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="6"
                fill={i % 2 === 0 ? '#A78BFA' : '#6EE7B7'}
                opacity="0.7"
              />
            ))}
          </g>
        )}
        {ambientFx === 'fx_sunbeams' && (
          <g opacity="0.22">
            <polygon points="180,0 320,0 520,560 320,560" fill="#FEF08A" />
            <polygon points="560,0 710,0 910,560 720,560" fill="#FEF08A" />
          </g>
        )}
      </svg>
    </div>
  );
};
