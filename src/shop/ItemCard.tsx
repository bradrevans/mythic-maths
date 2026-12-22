import React from 'react';
import { Button } from '../components/common/Button';
import { ShopItem } from '../engine/types';

interface ItemCardProps {
  item: ShopItem;
  owned: boolean;
  equipped: boolean;
  canAfford: boolean;
  unlockHint?: string;
  onBuy: (item: ShopItem) => void;
  onToggleEquip: (item: ShopItem) => void;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  owned,
  equipped,
  canAfford,
  unlockHint,
  onBuy,
  onToggleEquip,
}) => {
  return (
    <div
      className={`rounded-2xl border-2 p-3.5 transition-all flex flex-col justify-between gap-3 ${
        equipped
          ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
          : owned
          ? 'border-amber-200 dark:border-amber-700/60 bg-white dark:bg-neutral-900'
          : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900'
      }`}
    >
      <div className="space-y-2">
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.displayName}
            loading="lazy"
            className="w-full aspect-video object-cover rounded-xl border border-neutral-200 dark:border-neutral-700"
          />
        )}
        <div className="flex items-start justify-between gap-2">
          <div className="font-black text-sm text-neutral-900 dark:text-neutral-100">
            {item.displayName}
          </div>
          <span className="shrink-0 rounded-full bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-neutral-600 dark:text-neutral-300">
            Tier {item.tier}
          </span>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.description}</p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        {owned ? (
          <Button
            size="sm"
            variant={equipped ? 'secondary' : 'primary'}
            disabled={equipped && item.slot === 'sky_backdrop'}
            className="w-full"
            onClick={() => onToggleEquip(item)}
          >
            {equipped
              ? item.slot === 'sky_backdrop'
                ? '✓ Equipped'
                : '✓ Equipped (Tap to Remove)'
              : 'Equip in Habitat'}
          </Button>
        ) : unlockHint ? (
          <Button size="sm" variant="secondary" disabled className="w-full">
            🔒 {unlockHint}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="amber"
            disabled={!canAfford}
            className="w-full"
            onClick={() => onBuy(item)}
          >
            🪙 {item.price} · Buy
          </Button>
        )}
      </div>
    </div>
  );
};
