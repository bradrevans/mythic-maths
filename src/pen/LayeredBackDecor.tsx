import React from 'react';
import { PenId } from '../engine/types';

interface LayeredBackDecorProps {
  penId: PenId;
  itemId?: string;
}

export const LayeredBackDecor: React.FC<LayeredBackDecorProps> = ({ penId, itemId }) => {
  return (
    <g>
      {/* Default subtle pen scenery */}
      {penId === 'ember_nest' && (
        <g fill="#9A3412" opacity="0.45">
          <path d="M 80 540 L 130 430 L 180 540 Z" />
          <path d="M 1030 540 L 1090 410 L 1150 540 Z" />
        </g>
      )}
      {penId === 'windspire_roost' && (
        <g fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2">
          <rect x="110" y="450" width="24" height="90" rx="6" />
          <rect x="1060" y="440" width="24" height="100" rx="6" />
        </g>
      )}
      {penId === 'starlight_glade' && (
        <g fill="#34D399" opacity="0.55">
          <circle cx="130" cy="480" r="46" />
          <circle cx="170" cy="495" r="36" />
          <circle cx="1060" cy="485" r="48" />
        </g>
      )}

      {/* Hanging Fairy Lanterns */}
      {itemId === 'decor_fairy_lanterns' && (
        <g>
          <path d="M 120 120 Q 600 210 1080 120" stroke="#78350F" strokeWidth="3" fill="none" />
          {[260, 440, 600, 760, 940].map((x, idx) => {
            const y = idx === 2 ? 165 : idx === 1 || idx === 3 ? 156 : 140;
            return (
              <g key={x} transform={`translate(${x}, ${y})`}>
                <line x1="0" y1="0" x2="0" y2="18" stroke="#78350F" strokeWidth="2" />
                <circle cx="0" cy="30" r="16" fill="#FDE68A" opacity="0.45" />
                <rect x="-8" y="18" width="16" height="22" rx="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
              </g>
            );
          })}
        </g>
      )}

      {/* Wildflower Archway */}
      {itemId === 'decor_flower_arch' && (
        <g>
          <path
            d="M 350 530 Q 600 240 850 530"
            stroke="#15803D"
            strokeWidth="16"
            fill="none"
            strokeLinecap="round"
          />
          {[
            [390, 450, '#F472B6'],
            [450, 385, '#FBBF24'],
            [530, 345, '#A78BFA'],
            [600, 335, '#FB7185'],
            [670, 345, '#FBBF24'],
            [750, 385, '#60A5FA'],
            [810, 450, '#F472B6'],
          ].map(([cx, cy, color], idx) => (
            <circle
              key={idx}
              cx={cx as number}
              cy={cy as number}
              r="14"
              fill={color as string}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          ))}
        </g>
      )}

      {/* Warm Basalt Runestones */}
      {itemId === 'ember_decor_runestones' && (
        <g>
          {[220, 960].map((x) => (
            <g key={x} transform={`translate(${x}, 380)`}>
              <path d="M 0 150 L 14 10 L 50 0 L 72 150 Z" fill="#44403C" stroke="#1C1917" strokeWidth="3" />
              <path d="M 26 45 L 44 65 L 28 85 L 46 110" stroke="#F59E0B" strokeWidth="4" fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}

      {/* Highland Cloud Banners */}
      {itemId === 'wind_decor_pennants' && (
        <g>
          {[200, 960].map((x) => (
            <g key={x} transform={`translate(${x}, 340)`}>
              <rect x="0" y="0" width="8" height="200" rx="4" fill="#78350F" />
              <path d="M 8 12 L 88 28 L 8 52 Z" fill="#3BA99C" />
              <path d="M 8 60 L 72 74 L 8 92 Z" fill="#F4B860" />
            </g>
          ))}
        </g>
      )}

      {/* Singing Crystal Cluster */}
      {itemId === 'star_decor_crystal_grove' && (
        <g>
          {[210, 950].map((x) => (
            <g key={x} transform={`translate(${x}, 430)`}>
              <polygon points="20,100 35,10 55,100" fill="#A78BFA" stroke="#7C3AED" strokeWidth="2" />
              <polygon points="48,100 66,30 82,100" fill="#6EE7B7" stroke="#059669" strokeWidth="2" />
              <polygon points="5,100 18,45 32,100" fill="#F9A8D4" stroke="#DB2777" strokeWidth="2" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
