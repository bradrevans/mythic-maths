import React from 'react';
import { PenId } from '../engine/types';

interface LayeredFeatureStructureProps {
  penId: PenId;
  itemId?: string;
}

export const LayeredFeatureStructure: React.FC<LayeredFeatureStructureProps> = ({
  penId,
  itemId,
}) => {
  if (!itemId) {
    // Default gentle architectural anchor per pen
    if (penId === 'ember_nest') {
      return (
        <g transform="translate(860, 410)">
          <ellipse cx="70" cy="125" rx="68" ry="22" fill="#78350F" />
          <ellipse cx="70" cy="118" rx="52" ry="14" fill="#FDE68A" opacity="0.6" />
        </g>
      );
    }
    if (penId === 'windspire_roost') {
      return (
        <g transform="translate(860, 410)">
          <rect x="45" y="40" width="16" height="95" rx="4" fill="#92400E" />
          <rect x="10" y="34" width="88" height="14" rx="6" fill="#B45309" />
        </g>
      );
    }
    return (
      <g transform="translate(870, 430)">
        <ellipse cx="60" cy="100" rx="54" ry="18" fill="#10B981" opacity="0.35" />
        <circle cx="60" cy="80" r="22" fill="#DDD6FE" stroke="#8B5CF6" strokeWidth="2" />
      </g>
    );
  }

  switch (itemId) {
    case 'struct_woven_hammock':
      return (
        <g transform="translate(820, 390)">
          <rect x="10" y="20" width="14" height="130" rx="6" fill="#92400E" />
          <rect x="210" y="20" width="14" height="130" rx="6" fill="#92400E" />
          <path d="M 22 50 Q 115 115 212 50 Q 115 140 22 50 Z" fill="#FDE68A" stroke="#F59E0B" strokeWidth="3" />
        </g>
      );

    case 'struct_bubble_fountain':
      return (
        <g transform="translate(840, 370)">
          <ellipse cx="90" cy="155" rx="82" ry="22" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" />
          <ellipse cx="90" cy="150" rx="68" ry="15" fill="#7DD3FC" />
          <rect x="76" y="75" width="28" height="75" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="2.5" />
          <ellipse cx="90" cy="75" rx="44" ry="12" fill="#CBD5E1" stroke="#64748B" strokeWidth="2.5" />
          <path d="M 65 78 Q 48 110 56 146" stroke="#38BDF8" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M 115 78 Q 132 110 124 146" stroke="#38BDF8" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      );

    case 'struct_floating_pavilion':
      return (
        <g transform="translate(800, 320)">
          <polygon points="120,0 20,55 220,55" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
          <rect x="42" y="55" width="16" height="140" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <rect x="182" y="55" width="16" height="140" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <rect x="24" y="190" width="192" height="18" rx="6" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        </g>
      );

    case 'ember_struct_lava_hearth':
      return (
        <g transform="translate(820, 360)">
          <path d="M 20 175 L 20 75 Q 100 0 180 75 L 180 175 Z" fill="#57534E" stroke="#292524" strokeWidth="3" />
          <path d="M 55 175 L 55 100 Q 100 55 145 100 L 145 175 Z" fill="#F97316" />
          <path d="M 75 175 Q 100 115 125 175 Z" fill="#FDE047" />
        </g>
      );

    case 'wind_struct_stone_perch':
      return (
        <g transform="translate(830, 330)">
          <rect x="55" y="45" width="70" height="160" rx="8" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" />
          <rect x="35" y="35" width="110" height="20" rx="6" fill="#94A3B8" stroke="#475569" strokeWidth="2.5" />
          <rect x="25" y="110" width="130" height="16" rx="6" fill="#B45309" />
        </g>
      );

    case 'star_struct_rainbow_bridge':
      return (
        <g transform="translate(790, 390)">
          <path d="M 10 140 Q 120 10 230 140" stroke="#F472B6" strokeWidth="12" fill="none" strokeLinecap="round" />
          <path d="M 22 140 Q 120 26 218 140" stroke="#FBBF24" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M 34 140 Q 120 42 206 140" stroke="#6EE7B7" strokeWidth="10" fill="none" strokeLinecap="round" />
        </g>
      );

    default:
      return null;
  }
};
