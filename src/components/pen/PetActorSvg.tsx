import React from 'react';
import { getPetSpritePath } from '../../engine/petVariants';
import { PetPose, PetVariant, SpeciesId } from '../../engine/types';

interface PetActorSvgProps {
  speciesId: SpeciesId;
  size?: number;
  isCelebrating?: boolean;
  isYawning?: boolean;
  showCrown144?: boolean;
  variant?: PetVariant;
  pose?: PetPose;
  eggStage?: 1 | 2 | 3 | null;
  eggShakeLevel?: 0 | 1 | 2;
  asSvgImage?: boolean;
  className?: string;
}

export const PetActorSvg: React.FC<PetActorSvgProps> = ({
  speciesId,
  size = 200,
  isCelebrating = false,
  isYawning = false,
  showCrown144 = false,
  variant = 'base',
  pose,
  eggStage = null,
  eggShakeLevel = 0,
  asSvgImage = false,
  className = '',
}) => {
  const resolvedPose: PetPose =
    pose ?? (isCelebrating ? 'happy' : isYawning ? 'sleep' : 'idle');

  const src = getPetSpritePath({
    speciesId,
    variant,
    pose: resolvedPose,
    eggStage,
  });

  const motionClass = eggStage
    ? eggStage === 3
      ? 'animate-eggShake'
      : eggShakeLevel === 2
      ? 'animate-eggRockFrequent'
      : eggShakeLevel === 1 || eggStage === 2
      ? 'animate-eggRockActive'
      : 'animate-breathe'
    : resolvedPose === 'play'
    ? 'animate-playfulPounce'
    : isCelebrating || resolvedPose === 'happy'
    ? 'animate-gentleHop'
    : 'animate-breathe';

  if (asSvgImage) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 220 220"
        className={`select-none overflow-visible ${motionClass} ${className}`}
        aria-label={eggStage ? `${speciesId} egg stage ${eggStage}` : `${speciesId} companion`}
      >
        {showCrown144 && !eggStage && (
          <defs>
            <radialGradient id="crownAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#A78BFA" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0" />
            </radialGradient>
          </defs>
        )}
        {showCrown144 && !eggStage && <circle cx="110" cy="115" r="98" fill="url(#crownAura)" />}
        <image
          href={src}
          x="0"
          y="0"
          width="220"
          height="220"
          preserveAspectRatio="xMidYMid meet"
        />
      </svg>
    );
  }

  return (
    <img
      src={src}
      width={size}
      height={size}
      alt={eggStage ? `${speciesId} egg` : `${speciesId} companion`}
      draggable={false}
      style={{ width: size, height: size }}
      className={`select-none object-contain ${motionClass} ${className}`}
    />
  );
};
