import React from 'react';
import { SpeciesId } from '../../engine/types';

interface PetActorSvgProps {
  speciesId: SpeciesId;
  size?: number;
  isCelebrating?: boolean;
  isYawning?: boolean;
  showCrown144?: boolean;
  className?: string;
}

export const PetActorSvg: React.FC<PetActorSvgProps> = ({
  speciesId,
  size = 200,
  isCelebrating = false,
  isYawning = false,
  showCrown144 = false,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      className={`select-none overflow-visible ${isCelebrating ? 'animate-gentleHop' : 'animate-breathe'} ${className}`}
      aria-label={`${speciesId} companion`}
    >
      <defs>
        <radialGradient id="crownAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
          <stop offset="65%" stopColor="#A78BFA" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="unicornMane" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
        <linearGradient id="hornGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>

      {/* Crown of 144 Aura */}
      {showCrown144 && (
        <circle cx="110" cy="115" r="95" fill="url(#crownAura)" />
      )}

      {/* Ground shadow */}
      <ellipse cx="110" cy="192" rx="56" ry="12" fill="#1F2937" opacity="0.14" />

      {speciesId === 'dragon' && (
        <g>
          {/* Tail */}
          <path
            d="M 146 156 Q 186 152 190 122 Q 176 132 152 142 Z"
            fill="#D94E41"
            stroke="#9E2A20"
            strokeWidth="2.5"
          />
          {/* Flame tail tip */}
          <path
            d="M 188 126 C 198 112 204 126 196 136 C 192 140 184 134 188 126 Z"
            fill="#F4B860"
          />
          {/* Back wing */}
          <path
            d="M 134 114 Q 178 72 184 108 Q 164 122 142 128 Z"
            fill="#F4B860"
            stroke="#9E2A20"
            strokeWidth="2.5"
          />
          {/* Front wing */}
          <path
            d="M 78 116 Q 36 74 34 110 Q 54 124 76 128 Z"
            fill="#F4B860"
            stroke="#9E2A20"
            strokeWidth="2.5"
          />
          {/* Body */}
          <ellipse
            cx="110"
            cy="144"
            rx="42"
            ry="44"
            fill="#D94E41"
            stroke="#9E2A20"
            strokeWidth="2.5"
          />
          {/* Cream Belly */}
          <ellipse cx="110" cy="150" rx="26" ry="30" fill="#FFF3DB" />
          <path d="M 92 140 Q 110 146 128 140" stroke="#F4B860" strokeWidth="2" fill="none" />
          <path d="M 90 155 Q 110 161 130 155" stroke="#F4B860" strokeWidth="2" fill="none" />
          {/* Feet */}
          <ellipse cx="86" cy="184" rx="15" ry="9" fill="#D94E41" stroke="#9E2A20" strokeWidth="2" />
          <ellipse cx="134" cy="184" rx="15" ry="9" fill="#D94E41" stroke="#9E2A20" strokeWidth="2" />
          {/* Head */}
          <circle
            cx="110"
            cy="88"
            r="36"
            fill="#D94E41"
            stroke="#9E2A20"
            strokeWidth="2.5"
          />
          {/* Horns */}
          <path d="M 88 58 L 76 34 L 98 52 Z" fill="#F4B860" stroke="#9E2A20" strokeWidth="2" />
          <path d="M 132 58 L 144 34 L 122 52 Z" fill="#F4B860" stroke="#9E2A20" strokeWidth="2" />
          {/* Snout */}
          <ellipse cx="110" cy="100" rx="22" ry="14" fill="#FFF3DB" />
          <circle cx="101" cy="96" r="2.5" fill="#9E2A20" />
          <circle cx="119" cy="96" r="2.5" fill="#9E2A20" />
          {/* Smile or yawn */}
          {isYawning ? (
            <ellipse cx="110" cy="106" rx="7" ry="6" fill="#9E2A20" />
          ) : (
            <path d="M 99 104 Q 110 113 121 104" stroke="#9E2A20" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          )}
          {/* Eyes */}
          {isYawning ? (
            <>
              <path d="M 88 84 Q 94 79 100 84" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M 120 84 Q 126 79 132 84" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="94" cy="82" r="6" fill="#1F2937" />
              <circle cx="126" cy="82" r="6" fill="#1F2937" />
              <circle cx="96" cy="80" r="2.2" fill="#FFFFFF" />
              <circle cx="128" cy="80" r="2.2" fill="#FFFFFF" />
            </>
          )}
          {/* Cheeks */}
          <circle cx="82" cy="94" r="5" fill="#F4B860" opacity="0.65" />
          <circle cx="138" cy="94" r="5" fill="#F4B860" opacity="0.65" />
        </g>
      )}

      {speciesId === 'gryphon' && (
        <g>
          {/* Tail */}
          <path
            d="M 148 156 Q 184 150 186 128"
            stroke="#C99A4E"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="188" cy="125" r="8" fill="#3BA99C" />
          {/* Wings */}
          <path
            d="M 136 118 Q 188 78 186 122 Q 165 138 140 132 Z"
            fill="#F7F9FC"
            stroke="#3BA99C"
            strokeWidth="2.5"
          />
          <path
            d="M 84 118 Q 32 78 34 122 Q 55 138 80 132 Z"
            fill="#F7F9FC"
            stroke="#3BA99C"
            strokeWidth="2.5"
          />
          {/* Body */}
          <ellipse
            cx="110"
            cy="146"
            rx="42"
            ry="40"
            fill="#C99A4E"
            stroke="#8C6427"
            strokeWidth="2.5"
          />
          {/* Fluffy Crest Chest */}
          <path
            d="M 82 126 Q 110 170 138 126 Q 124 116 110 120 Q 96 116 82 126 Z"
            fill="#F7F9FC"
          />
          {/* Paws */}
          <ellipse cx="86" cy="184" rx="15" ry="9" fill="#C99A4E" stroke="#8C6427" strokeWidth="2" />
          <ellipse cx="134" cy="184" rx="15" ry="9" fill="#C99A4E" stroke="#8C6427" strokeWidth="2" />
          {/* Head */}
          <circle
            cx="110"
            cy="86"
            r="34"
            fill="#F7F9FC"
            stroke="#8C6427"
            strokeWidth="2.5"
          />
          {/* Feather Ear Tufts */}
          <path d="M 82 64 L 68 40 L 96 56 Z" fill="#3BA99C" stroke="#24756B" strokeWidth="2" />
          <path d="M 138 64 L 152 40 L 124 56 Z" fill="#3BA99C" stroke="#24756B" strokeWidth="2" />
          {/* Beak */}
          <path
            d="M 102 90 L 118 90 L 110 106 Z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Eyes */}
          {isYawning ? (
            <>
              <path d="M 88 80 Q 94 75 100 80" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M 120 80 Q 126 75 132 80" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="93" cy="80" r="6" fill="#1F2937" />
              <circle cx="127" cy="80" r="6" fill="#1F2937" />
              <circle cx="95" cy="78" r="2.2" fill="#FFFFFF" />
              <circle cx="129" cy="78" r="2.2" fill="#FFFFFF" />
            </>
          )}
          <circle cx="82" cy="92" r="4.5" fill="#3BA99C" opacity="0.45" />
          <circle cx="138" cy="92" r="4.5" fill="#3BA99C" opacity="0.45" />
        </g>
      )}

      {speciesId === 'unicorn' && (
        <g>
          {/* Flowing Tail */}
          <path
            d="M 148 152 Q 190 138 186 170 Q 168 178 148 164 Z"
            fill="url(#unicornMane)"
            stroke="#7C3AED"
            strokeWidth="2"
          />
          {/* Body */}
          <ellipse
            cx="110"
            cy="148"
            rx="40"
            ry="38"
            fill="#FAF7FF"
            stroke="#C4B5FD"
            strokeWidth="2.5"
          />
          {/* Star Sparkle Cutie Mark */}
          <path
            d="M 132 142 L 135 148 L 142 149 L 137 154 L 138 160 L 132 157 L 126 160 L 127 154 L 122 149 L 129 148 Z"
            fill="#FDE68A"
            stroke="#F59E0B"
            strokeWidth="1.2"
          />
          {/* Hooves */}
          <rect x="78" y="170" width="16" height="20" rx="7" fill="#FAF7FF" stroke="#C4B5FD" strokeWidth="2" />
          <rect x="126" y="170" width="16" height="20" rx="7" fill="#FAF7FF" stroke="#C4B5FD" strokeWidth="2" />
          <rect x="78" y="182" width="16" height="8" rx="4" fill="#A78BFA" />
          <rect x="126" y="182" width="16" height="8" rx="4" fill="#6EE7B7" />
          {/* Mane behind head */}
          <path
            d="M 74 72 Q 52 94 68 124 Q 82 114 86 96 Z"
            fill="url(#unicornMane)"
          />
          {/* Head */}
          <circle
            cx="110"
            cy="90"
            r="34"
            fill="#FAF7FF"
            stroke="#C4B5FD"
            strokeWidth="2.5"
          />
          {/* Ears */}
          <path d="M 84 64 L 78 44 L 96 58 Z" fill="#FAF7FF" stroke="#C4B5FD" strokeWidth="2" />
          <path d="M 136 64 L 142 44 L 124 58 Z" fill="#FAF7FF" stroke="#C4B5FD" strokeWidth="2" />
          {/* Spiraled Golden Horn */}
          <path
            d="M 103 58 L 110 20 L 117 58 Z"
            fill="url(#hornGrad)"
            stroke="#D97706"
            strokeWidth="1.8"
          />
          {/* Forelock */}
          <path d="M 96 58 Q 112 48 126 64 Q 112 72 96 66 Z" fill="url(#unicornMane)" />
          {/* Muzzle */}
          <ellipse cx="110" cy="104" rx="18" ry="12" fill="#F3E8FF" />
          {isYawning ? (
            <ellipse cx="110" cy="107" rx="6" ry="5" fill="#7C3AED" />
          ) : (
            <path d="M 101 105 Q 110 112 119 105" stroke="#7C3AED" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          )}
          {/* Eyes */}
          {isYawning ? (
            <>
              <path d="M 88 86 Q 94 81 100 86" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M 120 86 Q 126 81 132 86" stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="94" cy="86" r="5.5" fill="#1F2937" />
              <circle cx="126" cy="86" r="5.5" fill="#1F2937" />
              <circle cx="96" cy="84" r="2" fill="#FFFFFF" />
              <circle cx="128" cy="84" r="2" fill="#FFFFFF" />
            </>
          )}
          <circle cx="82" cy="96" r="4.5" fill="#F9A8D4" opacity="0.55" />
          <circle cx="138" cy="96" r="4.5" fill="#F9A8D4" opacity="0.55" />
        </g>
      )}

      {/* Crown of 144 */}
      {showCrown144 && (
        <g transform="translate(86, 18)">
          <path
            d="M 4 24 L 0 4 L 14 14 L 24 0 L 34 14 L 48 4 L 44 24 Z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="14" r="3" fill="#EC4899" />
          <circle cx="11" cy="17" r="2.2" fill="#38BDF8" />
          <circle cx="37" cy="17" r="2.2" fill="#34D399" />
        </g>
      )}
    </svg>
  );
};
