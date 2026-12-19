import React from 'react';
import { Button } from '../components/common/Button';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { CREATURES } from '../data/creatures';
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
  const creature = CREATURES[pen.speciesId];

  return (
    <div className="rounded-2xl border-2 border-amber-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <PetActorSvg speciesId={pen.speciesId} size={64} />
        <div>
          <div className="font-black text-neutral-900 dark:text-neutral-100">{pen.displayName}</div>
          <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            Includes {creature.displayName}
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{pen.description}</p>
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
          🪙 {price}
        </Button>
      )}
    </div>
  );
};
