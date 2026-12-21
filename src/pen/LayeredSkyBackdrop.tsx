import React from 'react';
import {
  BACKGROUND_IMAGE_BY_ID,
  getDefaultPenBackgroundId,
} from '../data/shopCatalog';
import { PenId } from '../engine/types';

interface LayeredSkyBackdropProps {
  penId: PenId;
  itemId?: string;
}

export const LayeredSkyBackdrop: React.FC<LayeredSkyBackdropProps> = ({ penId, itemId }) => {
  const isSunset = itemId === 'sky_sunset_glow';
  const isStarry = itemId === 'sky_starry_twilight';
  const resolvedBgId = itemId ?? getDefaultPenBackgroundId(penId);
  const bgUrl = !isSunset && !isStarry ? BACKGROUND_IMAGE_BY_ID[resolvedBgId] : undefined;

  if (bgUrl) {
    return (
      <image
        href={bgUrl}
        x="0"
        y="0"
        width="1200"
        height="720"
        preserveAspectRatio="xMidYMid slice"
      />
    );
  }

  const topColor = isStarry
    ? '#1E1B4B'
    : isSunset
    ? '#FB7185'
    : penId === 'ember_nest'
    ? '#FDE68A'
    : penId === 'windspire_roost'
    ? '#BAE6FD'
    : '#DDD6FE';

  const bottomColor = isStarry
    ? '#312E81'
    : isSunset
    ? '#FDE047'
    : penId === 'ember_nest'
    ? '#FED7AA'
    : penId === 'windspire_roost'
    ? '#F0F9FF'
    : '#ECFDF5';

  return (
    <g>
      <defs>
        <linearGradient id={`skyGrad-${penId}-${itemId ?? 'default'}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="1200" height="720" fill={`url(#skyGrad-${penId}-${itemId ?? 'default'})`} />

      {/* Sun or Moon */}
      {isStarry ? (
        <g>
          <circle cx="960" cy="130" r="52" fill="#FEF9C3" opacity="0.95" />
          <circle cx="980" cy="118" r="46" fill="#1E1B4B" />
          {[
            [140, 80],
            [260, 140],
            [410, 65],
            [590, 110],
            [720, 70],
            [840, 160],
            [1090, 90],
            [170, 210],
            [500, 190],
            [1050, 220],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={idx % 2 === 0 ? 3 : 2} fill="#FEF08A" opacity="0.85" />
          ))}
        </g>
      ) : (
        <circle
          cx={isSunset ? 600 : 960}
          cy={isSunset ? 250 : 120}
          r={isSunset ? 88 : 56}
          fill={isSunset ? '#FEF08A' : '#FFFBEB'}
          opacity="0.85"
        />
      )}

      {/* Soft Distant Clouds */}
      <g fill="#FFFFFF" opacity={isStarry ? 0.12 : 0.65}>
        <ellipse cx="220" cy="150" rx="90" ry="28" />
        <ellipse cx="270" cy="135" rx="60" ry="24" />
        <ellipse cx="760" cy="180" rx="110" ry="30" />
        <ellipse cx="820" cy="165" rx="65" ry="24" />
      </g>

      {/* Distant Silhouettes */}
      <path
        d="M 0 470 Q 180 350 380 450 T 780 430 T 1200 460 L 1200 720 L 0 720 Z"
        fill={
          isStarry
            ? '#3730A3'
            : penId === 'ember_nest'
            ? '#FDBA74'
            : penId === 'windspire_roost'
            ? '#93C5FD'
            : '#C4B5FD'
        }
        opacity="0.55"
      />
    </g>
  );
};
