import React from 'react';
import { PenId } from '../engine/types';

interface LayeredGroundTerrainProps {
  penId: PenId;
  itemId?: string;
}

export const LayeredGroundTerrain: React.FC<LayeredGroundTerrainProps> = ({ penId, itemId }) => {
  const mainFill =
    penId === 'ember_nest'
      ? '#D97757'
      : penId === 'windspire_roost'
      ? '#A7C4A0'
      : '#6EE7B7';

  const edgeFill =
    penId === 'ember_nest'
      ? '#9A3412'
      : penId === 'windspire_roost'
      ? '#64748B'
      : '#059669';

  return (
    <g>
      {/* Midground hill */}
      <path
        d="M 0 510 Q 320 460 640 500 T 1200 490 L 1200 720 L 0 720 Z"
        fill={edgeFill}
        opacity="0.35"
      />
      {/* Main Sanctuary Floor */}
      <path
        d="M 0 540 Q 600 495 1200 540 L 1200 720 L 0 720 Z"
        fill={mainFill}
      />
      {/* Soft Grass / Stone Texture Patches */}
      <ellipse cx="260" cy="610" rx="140" ry="26" fill="#FFFFFF" opacity="0.14" />
      <ellipse cx="890" cy="630" rx="160" ry="30" fill="#FFFFFF" opacity="0.14" />

      {/* Moonstone Path */}
      {itemId === 'ground_stepping_stones' && (
        <g fill="#E0E7FF" stroke="#818CF8" strokeWidth="2.5" opacity="0.92">
          <ellipse cx="470" cy="655" rx="44" ry="16" />
          <ellipse cx="565" cy="630" rx="38" ry="14" />
          <ellipse cx="655" cy="648" rx="42" ry="15" />
          <ellipse cx="750" cy="625" rx="36" ry="13" />
          <ellipse cx="845" cy="645" rx="40" ry="14" />
        </g>
      )}
    </g>
  );
};
