import React from 'react';

interface MythicLogoProps {
  size?: number;
  className?: string;
}

const SPIKE_ANGLES = [30, 60, 120, 150, 210, 240, 300, 330];

const STAR_CENTERS: Array<[number, number]> = [
  [200, 43],
  [357, 200],
  [200, 357],
  [43, 200],
];

function buildSpikePoints(angleDeg: number): string {
  const rad = (angleDeg * Math.PI) / 180;
  const spread = 0.075;
  const rInner = 136;
  const rTip = 165;
  const x1 = 200 + rInner * Math.cos(rad - spread);
  const y1 = 200 + rInner * Math.sin(rad - spread);
  const x2 = 200 + rTip * Math.cos(rad);
  const y2 = 200 + rTip * Math.sin(rad);
  const x3 = 200 + rInner * Math.cos(rad + spread);
  const y3 = 200 + rInner * Math.sin(rad + spread);
  return `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`;
}

export const MYTHIC_GOLD = '#D97706';

export const MythicLogo: React.FC<MythicLogoProps> = ({ size = 56, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer and Inner Concentric Rings */}
      <circle cx="200" cy="200" r="176" stroke={MYTHIC_GOLD} strokeWidth="10" />
      <circle cx="200" cy="200" r="138" stroke={MYTHIC_GOLD} strokeWidth="8" />

      {/* 8 Radial Spikes on Inner Ring */}
      {SPIKE_ANGLES.map((deg) => (
        <polygon key={deg} points={buildSpikePoints(deg)} fill={MYTHIC_GOLD} />
      ))}

      {/* 4 Cardinal 4-Point Stars */}
      {STAR_CENTERS.map(([cx, cy], idx) => (
        <path
          key={idx}
          d={`M ${cx} ${cy - 13} L ${cx + 3.6} ${cy - 3.6} L ${cx + 13} ${cy} L ${cx + 3.6} ${cy + 3.6} L ${cx} ${cy + 13} L ${cx - 3.6} ${cy + 3.6} L ${cx - 13} ${cy} L ${cx - 3.6} ${cy - 3.6} Z`}
          fill={MYTHIC_GOLD}
        />
      ))}

      {/* Stylized M #1 */}
      <g transform="translate(-11, 14) scale(0.92)">
        <path
          d="M 88 150 C 102 142 122 144 130 158 L 157 220 L 198 154 L 201 154 L 210 226 C 213 248 226 265 245 267 L 245 270 C 215 274 195 256 191 224 L 187 187 L 157 248 L 154 248 L 122 184 L 119 235 C 119 242 122 245 127 246 L 127 248 L 100 248 L 100 246 C 106 245 109 242 110 234 L 116 164 C 111 154 100 150 88 152 Z"
          fill={MYTHIC_GOLD}
        />
      </g>

      {/* Stylized M #2 */}
      <g transform="translate(98, 18) scale(0.92)">
        <path
          d="M 88 150 C 102 142 122 144 130 158 L 157 220 L 198 154 L 201 154 L 210 226 C 213 248 226 265 245 267 L 245 270 C 215 274 195 256 191 224 L 187 187 L 157 248 L 154 248 L 122 184 L 119 235 C 119 242 122 245 127 246 L 127 248 L 100 248 L 100 246 C 106 245 109 242 110 234 L 116 164 C 111 154 100 150 88 152 Z"
          fill={MYTHIC_GOLD}
        />
      </g>
    </svg>
  );
};
