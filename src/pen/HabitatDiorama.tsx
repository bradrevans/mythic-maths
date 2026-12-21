import React, { useState } from 'react';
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
  variant?: PetVariant;
  eggStage?: 1 | 2 | 3 | null;
  eggShakeLevel?: 0 | 1 | 2;
}

export const HabitatDiorama: React.FC<HabitatDioramaProps> = ({
  penId,
  speciesId,
  equippedSlots,
  earnedRelics,
  isYawning = false,
  variant = 'base',
  eggStage = null,
  eggShakeLevel = 0,
}) => {
  const [toyActive, setToyActive] = useState(false);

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
          transform={toyActive ? 'translate(390, 365)' : 'translate(485, 390)'}
          style={{ transition: 'transform 350ms ease-out' }}
        >
          <PetActorSvg
            speciesId={speciesId}
            size={240}
            isCelebrating={toyActive}
            isYawning={isYawning}
            showCrown144={hasCrown}
            variant={variant}
            eggStage={eggStage}
            eggShakeLevel={eggShakeLevel}
            asSvgImage
          />
        </g>

        {/* Layer 5: interactive_toy (disabled while pet is still an egg) */}
        {eggStage === null && (
          <ToyInteractiveSlot
            penId={penId}
            itemId={equippedSlots.interactive_toy}
            isActive={toyActive}
            onTapToy={handleTapToy}
          />
        )}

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
