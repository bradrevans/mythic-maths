import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import { EquippedSlots, FactStatsSummary, PenId, SpeciesId, AttemptRecord } from '../engine/types';
import { LayeredBackDecor } from './LayeredBackDecor';
import { LayeredFeatureStructure } from './LayeredFeatureStructure';
import { LayeredGroundTerrain } from './LayeredGroundTerrain';
import { LayeredSkyBackdrop } from './LayeredSkyBackdrop';
import { MasteryRelicShelf } from './MasteryRelicShelf';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { ToyInteractiveSlot } from './ToyInteractiveSlot';

interface HabitatDioramaProps {
  penId: PenId;
  speciesId: SpeciesId;
  equippedSlots: EquippedSlots;
  earnedRelics: string[];
  factStats?: Record<string, FactStatsSummary>;
  attempts?: AttemptRecord[];
  isYawning?: boolean;
  onToyReaction?: (reactionText: string) => void;
}

export const HabitatDiorama: React.FC<HabitatDioramaProps> = ({
  penId,
  speciesId,
  equippedSlots,
  earnedRelics,
  factStats,
  attempts,
  isYawning = false,
  onToyReaction,
}) => {
  const [toyActive, setToyActive] = useState(false);

  const handleTapToy = () => {
    soundEngine.playToyChime();
    setToyActive(true);
    const reaction =
      speciesId === 'dragon'
        ? 'Pounces joyfully at the toy with golden sparks!'
        : speciesId === 'gryphon'
        ? 'Swoops happily and gives a musical chirp!'
        : 'Trots excitedly leaving a trail of starlight!';
    onToyReaction?.(reaction);
    setTimeout(() => setToyActive(false), 1500);
  };

  const fgProp = equippedSlots.foreground_prop;
  const ambientFx = equippedSlots.ambient_fx;
  const hasCrown = earnedRelics.includes(CROWN_144_RELIC_ID);

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border-2 border-amber-200 bg-white shadow-lg">
      <svg
        viewBox="0 0 1200 720"
        className="block w-full h-auto"
        role="img"
        aria-label={`${penId} habitat diorama`}
      >
        {/* Layer 0: sky_backdrop */}
        <LayeredSkyBackdrop penId={penId} itemId={equippedSlots.sky_backdrop} />

        {/* Layer 1: ground_terrain */}
        <LayeredGroundTerrain penId={penId} itemId={equippedSlots.ground_terrain} />

        {/* Layer 2: back_decor */}
        <LayeredBackDecor penId={penId} itemId={equippedSlots.back_decor} />

        {/* Layer 3: feature_structure */}
        <LayeredFeatureStructure penId={penId} itemId={equippedSlots.feature_structure} />

        {/* Layer 4: mastery_relic_shelf */}
        <MasteryRelicShelf
          earnedRelics={earnedRelics}
          factStats={factStats}
          attempts={attempts}
        />

        {/* Layer 5: pet_actor */}
        <g
          transform={
            toyActive
              ? 'translate(390, 340)'
              : 'translate(490, 355)'
          }
          style={{ transition: 'transform 350ms ease-out' }}
        >
          <PetActorSvg
            speciesId={speciesId}
            size={230}
            isCelebrating={toyActive}
            isYawning={isYawning}
            showCrown144={hasCrown}
          />
        </g>

        {/* Layer 6: interactive_toy */}
        <ToyInteractiveSlot
          penId={penId}
          itemId={equippedSlots.interactive_toy}
          isActive={toyActive}
          onTapToy={handleTapToy}
        />

        {/* Layer 7: foreground_prop */}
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
            <g transform="translate(690, 555)">
              <ellipse cx="60" cy="36" rx="56" ry="22" fill="#A78BFA" stroke="#7C3AED" strokeWidth="2.5" />
              <ellipse cx="60" cy="32" rx="44" ry="14" fill="#DDD6FE" opacity="0.7" />
            </g>
          )}
          {fgProp === 'prop_potted_ferns' && (
            <g>
              {[105, 1020].map((x) => (
                <g key={x} transform={`translate(${x}, 530)`}>
                  <polygon points="15,45 55,45 48,82 22,82" fill="#D97706" stroke="#92400E" strokeWidth="2" />
                  <path d="M 35 45 Q 10 15 5 28 Q 20 35 35 45 Z" fill="#10B981" />
                  <path d="M 35 45 Q 60 15 65 28 Q 50 35 35 45 Z" fill="#34D399" />
                  <path d="M 35 45 Q 35 4 42 12 Q 42 28 35 45 Z" fill="#059669" />
                </g>
              ))}
            </g>
          )}
        </g>

        {/* Layer 8: ambient_fx */}
        <g pointerEvents="none">
          {ambientFx === 'fx_fireflies' && (
            <g fill="#FEF08A">
              {[
                [180, 260],
                [350, 310],
                [540, 220],
                [760, 290],
                [980, 240],
                [1080, 360],
              ].map(([cx, cy], idx) => (
                <g key={idx}>
                  <circle cx={cx} cy={cy} r="10" opacity="0.25" />
                  <circle cx={cx} cy={cy} r="3.5" opacity="0.95" />
                </g>
              ))}
            </g>
          )}
          {ambientFx === 'fx_blossom_drift' && (
            <g fill="#FBCFE8" opacity="0.85">
              {[
                [210, 180],
                [420, 250],
                [630, 160],
                [840, 230],
                [1020, 190],
              ].map(([cx, cy], idx) => (
                <ellipse
                  key={idx}
                  cx={cx}
                  cy={cy}
                  rx="8"
                  ry="4.5"
                  transform={`rotate(25 ${cx} ${cy})`}
                />
              ))}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
