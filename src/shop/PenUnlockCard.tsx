import React from 'react';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { PenDefinition } from '../data/pens';

interface PenUnlockCardProps {
  pen: PenDefinition;
  unlocked: boolean;
  price: number;
  canAfford: boolean;
  onUnlockClick: (pen: PenDefinition) => void;
}

export const PenUnlockCard: React.FC<PenUnlockCardProps> = ({
  pen,
  unlocked,
  price,
  canAfford,
  onUnlockClick,
}) => {
  return (
    <div
      className={`rounded-2xl border-2 p-3.5 transition-all flex items-center justify-between gap-3 ${
        unlocked
          ? 'border-amber-200 dark:border-amber-700/60 bg-white dark:bg-neutral-900'
          : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <PetActorSvg speciesId={pen.speciesId} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="font-black text-sm text-neutral-900 dark:text-neutral-100">
              {pen.displayName}
            </div>
            <span className="shrink-0 rounded-full bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-neutral-600 dark:text-neutral-300">
              Tier {pen.tier}
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{pen.description}</p>
        </div>
      </div>

      {unlocked ? (
        <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-3 py-1.5 text-xs font-black text-emerald-800 dark:text-emerald-200">
          <span>✓</span>
          <span>Unlocked</span>
        </span>
      ) : (
        <Button
          size="sm"
          variant="amber"
          disabled={!canAfford}
          onClick={() => onUnlockClick(pen)}
        >
          <span className="inline-flex items-center gap-1.5">
            <GameIcon name="coin" className="w-4 h-4" />
            <span>{price}</span>
          </span>
        </Button>
      )}
    </div>
  );
};
