import React from 'react';
import { PenId } from '../engine/types';

interface ToyInteractiveSlotProps {
  penId: PenId;
  itemId?: string;
  isActive: boolean;
  disabled?: boolean;
  onTapToy: (effectiveItemId: string) => void;
}

export const ToyInteractiveSlot: React.FC<ToyInteractiveSlotProps> = ({
  penId,
  itemId,
  isActive,
  disabled = false,
  onTapToy,
}) => {
  const effectiveId =
    itemId ??
    (penId === 'ember_nest'
      ? 'default_pebble'
      : penId === 'windspire_roost'
      ? 'default_feather'
      : 'default_orb');

  const activeAnimClass = !isActive
    ? ''
    : effectiveId === 'toy_acorn_ball' ||
      effectiveId === 'toy_ember_ball' ||
      effectiveId === 'toy_bouncy_orb' ||
      effectiveId === 'default_pebble'
    ? 'animate-toyBallBounce'
    : effectiveId === 'toy_celestial_orb' || effectiveId === 'default_orb'
    ? 'animate-toyOrbFloat'
    : effectiveId === 'toy_feather_wand' || effectiveId === 'default_feather'
    ? 'animate-toyWandFlutter'
    : effectiveId === 'toy_spark_ribbon'
    ? 'animate-toyRibbonTwirl'
    : 'animate-gentleHop';

  const TOY_IMAGE_MAP: Record<string, string> = {
    toy_feather_wand: '/assets/props/toy_feather_wand.png',
    toy_acorn_ball: '/assets/props/toy_acorn_ball.png',
    toy_ember_ball: '/assets/props/toy_ember_ball.png',
    toy_spark_ribbon: '/assets/props/toy_spark_ribbon.png',
    toy_celestial_orb: '/assets/props/toy_celestial_orb.png',
  };
  const toyImageHref = TOY_IMAGE_MAP[effectiveId];

  return (
    <g
      transform="translate(270, 505)"
      onClick={disabled ? undefined : () => onTapToy(effectiveId)}
      style={{ cursor: disabled ? 'default' : 'pointer' }}
      className="outline-none focus:outline-none"
      role={disabled ? undefined : 'button'}
      tabIndex={disabled ? undefined : 0}
      aria-label={disabled ? undefined : 'Play with companion toy'}
      onKeyDown={
        disabled
          ? undefined
          : (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTapToy(effectiveId);
              }
            }
      }
    >
      {/* Invisible generous tap target */}
      <circle cx="50" cy="50" r="64" fill="transparent" />

      <g className={activeAnimClass}>
        {toyImageHref && (
          <image
            href={toyImageHref}
            x="-5"
            y="-5"
            width="110"
            height="110"
            preserveAspectRatio="xMidYMid meet"
          />
        )}
        {!toyImageHref && effectiveId === 'toy_bouncy_orb' && (
          <g>
            <circle cx="50" cy="52" r="28" fill="#FBBF24" stroke="#D97706" strokeWidth="3" />
            <circle cx="40" cy="42" r="8" fill="#FEF9C3" opacity="0.8" />
          </g>
        )}

        {!toyImageHref && effectiveId === 'default_feather' && (
          <g>
            <line x1="20" y1="86" x2="72" y2="26" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
            <path d="M 70 26 Q 94 10 92 42 Q 72 48 64 34 Z" fill="#3BA99C" stroke="#0F766E" strokeWidth="2" />
            <circle cx="78" cy="28" r="5" fill="#FDE68A" />
          </g>
        )}

        {effectiveId === 'toy_bubble_bell' && (
          <g>
            <path d="M 28 74 L 72 74 L 64 36 Q 50 22 36 36 Z" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2.5" />
            <circle cx="50" cy="78" r="6" fill="#FBBF24" />
            {isActive && (
              <g fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.5" opacity="0.9">
                <circle cx="30" cy="10" r="9" />
                <circle cx="62" cy="0" r="7" />
                <circle cx="48" cy="-16" r="11" />
              </g>
            )}
          </g>
        )}

        {effectiveId === 'ember_toy_spark_gem' && (
          <g>
            <polygon points="50,14 78,44 66,80 34,80 22,44" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
            <polygon points="50,24 66,46 58,70 42,70 34,46" fill="#FDE047" opacity="0.75" />
          </g>
        )}

        {effectiveId === 'wind_toy_sky_chime' && (
          <g>
            <circle cx="50" cy="36" r="22" fill="none" stroke="#3BA99C" strokeWidth="5" />
            <line x1="38" y1="56" x2="38" y2="86" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
            <line x1="50" y1="58" x2="50" y2="92" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
            <line x1="62" y1="56" x2="62" y2="84" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}

        {effectiveId === 'star_toy_moon_harp' && (
          <g>
            <path d="M 32 82 C 18 46 38 14 68 22 C 48 30 44 58 62 82 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
            <line x1="44" y1="30" x2="44" y2="76" stroke="#A78BFA" strokeWidth="2" />
            <line x1="52" y1="28" x2="52" y2="78" stroke="#6EE7B7" strokeWidth="2" />
          </g>
        )}

        {(effectiveId === 'default_pebble' || effectiveId === 'default_orb') && (
          <g>
            <ellipse
              cx="50"
              cy="66"
              rx="26"
              ry="18"
              fill={effectiveId === 'default_orb' ? '#C4B5FD' : '#F4B860'}
              stroke={effectiveId === 'default_orb' ? '#7C3AED' : '#B45309'}
              strokeWidth="2.5"
            />
            <ellipse cx="42" cy="60" rx="8" ry="4" fill="#FFFFFF" opacity="0.55" />
          </g>
        )}
      </g>
    </g>
  );
};
