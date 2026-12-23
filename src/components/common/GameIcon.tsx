import React from 'react';

export type GameIconName =
  | 'coin'
  | 'bond'
  | 'star'
  | 'streak'
  | 'egg'
  | 'lock'
  | 'dice'
  | 'sparkle'
  | 'sun'
  | 'moon'
  | 'sound_on'
  | 'sound_off'
  | 'parent'
  | 'pantry'
  | 'toybox'
  | 'decor';

interface GameIconProps {
  name: GameIconName;
  alt?: string;
  className?: string;
}

export const GameIcon: React.FC<GameIconProps> = ({
  name,
  alt = '',
  className = 'w-4 h-4',
}) => {
  return (
    <img
      src={`/assets/icons/icon_${name}.png`}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      draggable={false}
      className={`inline-block object-contain align-middle shrink-0 select-none ${className}`}
    />
  );
};
