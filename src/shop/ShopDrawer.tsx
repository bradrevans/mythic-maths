import React, { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { Modal } from '../components/common/Modal';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { PRESET_PET_NAMES, sanitizePetNickname } from '../data/constants';
import { getLockedPenUnlockPrices, PEN_LIST, PenDefinition } from '../data/pens';
import {
  getDefaultPenBackgroundId,
  getToyCategoryLabel,
  isConsumableTreat,
  isDecorationItem,
  SHOP_CATALOG,
} from '../data/shopCatalog';
import { EquippedSlots, ShopItem } from '../engine/types';
import { useSanctuary } from '../state/SanctuaryContext';
import { ItemCard } from './ItemCard';
import { PenUnlockCard } from './PenUnlockCard';
import { PlacementPreviewModal } from './PlacementPreviewModal';

export const ShopDrawer: React.FC = () => {
  const { state, setShopOpen, setShopTab, buyShopItem, equipShopItem, setPlacedHotspots, unlockPen } = useSanctuary();
  const tab = state.shopTab;
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [decorTypeFilter, setDecorTypeFilter] = useState<
    'all' | 'standing_decor' | 'hanging_decor'
  >('all');
  const [toyTypeFilter, setToyTypeFilter] = useState<
    'all' | 'Stick Toy' | 'Ball Toy'
  >('all');
  const [adoptingPen, setAdoptingPen] = useState<PenDefinition | null>(null);
  const [petName, setPetName] = useState('');
  const [placingItem, setPlacingItem] = useState<ShopItem | null>(null);

  const profile = state.profile;
  const penPrices = useMemo(
    () =>
      profile
        ? getLockedPenUnlockPrices(profile.pens)
        : { ember_nest: 0, windspire_roost: 0, starlight_glade: 0, phoenix_sanctum: 0 },
    [profile]
  );

  if (!state.shopOpen || !profile) return null;

  const activePen = profile.pens[profile.activePenId];
  const decorItems = SHOP_CATALOG.filter((item) => item.slot !== 'pen_unlock');

  const visibleItems = decorItems.filter((item) => {
    if (tab === 'backgrounds') {
      if (item.slot !== 'sky_backdrop') return false;
    } else if (tab === 'treats') {
      if (!isConsumableTreat(item.id)) return false;
    } else if (tab === 'decorations') {
      if (!isDecorationItem(item)) return false;
      if (decorTypeFilter === 'standing_decor') {
        if (item.slot !== 'standing_decor' && item.slot !== 'floor_rug') return false;
      } else if (decorTypeFilter !== 'all' && item.slot !== decorTypeFilter) {
        return false;
      }
    } else if (tab === 'universal') {
      if (
        item.scope !== 'universal' ||
        item.slot === 'sky_backdrop' ||
        isConsumableTreat(item.id) ||
        isDecorationItem(item)
      ) {
        return false;
      }
      if (toyTypeFilter !== 'all' && getToyCategoryLabel(item.id) !== toyTypeFilter) {
        return false;
      }
    } else {
      return false;
    }
    if (tierFilter !== 0 && item.tier !== tierFilter) return false;
    return true;
  });

  if (tab === 'decorations') {
    visibleItems.sort((a, b) => a.tier - b.tier);
  }

  return (
    <>
      <div
        className="!mt-0 fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-xs"
        onClick={() => setShopOpen(false)}
      >
        <div
          className="h-full w-full max-w-md bg-neutral-50 dark:bg-neutral-950 border-l-2 border-neutral-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-5 py-4">
          <div>
            <h2 className="text-xl font-black text-neutral-900 dark:text-neutral-100">Sanctuary Shop</h2>
            <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300">
              <GameIcon name="coin" className="w-3.5 h-3.5" />
              <span>{profile.coins} coins available</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShopOpen(false)}
            aria-label="Close Shop"
            className="h-10 w-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-lg flex items-center justify-center shadow-sm transition-all"
          >
            ✕
          </button>
        </div>

        {/* Tabs & Tier Filter */}
        <div className="px-4 pt-3 pb-3 border-b border-amber-100 dark:border-neutral-800 space-y-2.5">
          <div className="flex gap-1.5">
            {(
              [
                { id: 'treats', label: 'Treats' },
                { id: 'universal', label: 'Toys' },
                { id: 'decorations', label: 'Decor' },
                { id: 'backgrounds', label: 'Backgrounds' },
                { id: 'new_pens', label: 'Habitats' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setShopTab(t.id)}
                style={
                  tab === t.id
                    ? {
                        backgroundColor: 'var(--accent-500)',
                        borderColor: 'var(--accent-600)',
                      }
                    : undefined
                }
                className={`min-h-[44px] flex-1 px-1.5 rounded-2xl text-[11px] sm:text-xs font-black border-2 transition-colors ${
                  tab === t.id
                    ? 'text-white'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            {([0, 1, 2, 3] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                style={
                  tierFilter === tier
                    ? {
                        backgroundColor: 'var(--accent-500)',
                        borderColor: 'var(--accent-600)',
                      }
                    : undefined
                }
                className={`rounded-full px-3 py-1 text-xs font-bold border ${
                  tierFilter === tier
                    ? 'text-white'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {tier === 0 ? 'All Tiers' : `Tier ${tier}`}
              </button>
            ))}
          </div>

          {tab === 'universal' && (
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Toys' },
                  { id: 'Stick Toy', label: 'Stick Toys' },
                  { id: 'Ball Toy', label: 'Ball Toys' },
                ] as const
              ).map((tt) => (
                <button
                  key={tt.id}
                  type="button"
                  onClick={() => setToyTypeFilter(tt.id)}
                  style={
                    toyTypeFilter === tt.id
                      ? {
                          backgroundColor: 'var(--accent-500)',
                          borderColor: 'var(--accent-600)',
                        }
                      : undefined
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                    toyTypeFilter === tt.id
                      ? 'text-white'
                      : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {tt.label}
                </button>
              ))}
            </div>
          )}

          {tab === 'decorations' && (
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Decor' },
                  { id: 'standing_decor', label: 'Standing' },
                  { id: 'hanging_decor', label: 'Hanging' },
                ] as const
              ).map((dt) => (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => setDecorTypeFilter(dt.id)}
                  style={
                    decorTypeFilter === dt.id
                      ? {
                          backgroundColor: 'var(--accent-500)',
                          borderColor: 'var(--accent-600)',
                        }
                      : undefined
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                    decorTypeFilter === dt.id
                      ? 'text-white'
                      : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {dt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Item Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'new_pens' ? (
            (() => {
              const visiblePens = PEN_LIST.filter(
                (pen) => tierFilter === 0 || pen.tier === tierFilter
              );
              if (visiblePens.length === 0) {
                return (
                  <div className="rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-800 p-6 text-center text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    No Tier {tierFilter} habitats available yet.
                  </div>
                );
              }
              return visiblePens.map((pen) => {
                const unlocked = profile.pens[pen.penId]?.unlocked;
                const price = penPrices[pen.penId];
                return (
                  <PenUnlockCard
                    key={pen.penId}
                    pen={pen}
                    unlocked={unlocked}
                    price={price}
                    canAfford={profile.coins >= price}
                    onUnlockClick={(p) => {
                      setAdoptingPen(p);
                      setPetName('');
                    }}
                  />
                );
              });
            })()
          ) : (
            visibleItems.map((item) => {
              const isTier1Bg = item.slot === 'sky_backdrop' && item.tier === 1;
              const isStarterBg = (
                ['ember_nest', 'windspire_roost', 'starlight_glade', 'phoenix_sanctum'] as const
              ).some(
                (p) => profile.pens[p]?.unlocked && getDefaultPenBackgroundId(p) === item.id
              );
              const isConsumable = isConsumableTreat(item.id);
              const treatCount = isConsumable ? (activePen.treatInventory?.[item.id] ?? 0) : 0;
              const owned = isConsumable
                ? false
                : isTier1Bg
                ? profile.unlockedItems.includes(item.id) || isStarterBg
                : (activePen.ownedItems ?? []).includes(item.id);
              const slotKey = item.slot as keyof EquippedSlots;
              const equipped = activePen.equippedSlots[slotKey] === item.id;
              const unlockingPen =
                isTier1Bg
                  ? PEN_LIST.find((p) => getDefaultPenBackgroundId(p.penId) === item.id)
                  : undefined;
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  owned={owned}
                  equipped={equipped}
                  canAfford={profile.coins >= item.price}
                  unlockHint={!owned && unlockingPen ? `Unlocks with ${unlockingPen.displayName}` : undefined}
                  placedHotspots={activePen.equippedSlots.placedHotspots}
                  isConsumable={isConsumable}
                  treatCount={treatCount}
                  onBuy={(it) => buyShopItem(it.id)}
                  onToggleEquip={(it) => {
                    const sk = it.slot as keyof EquippedSlots;
                    const eq = activePen.equippedSlots[sk] === it.id;
                    if (eq && it.slot === 'sky_backdrop') return;
                    equipShopItem(profile.activePenId, sk, eq ? undefined : it.id);
                  }}
                  onOpenPlacement={(it) => setPlacingItem(it)}
                />
              );
            })
          )}
        </div>
        </div>
      </div>

      {/* Sanctuary Hotspot Placement Preview Modal */}
      <PlacementPreviewModal
        open={Boolean(placingItem)}
        item={placingItem}
        penId={profile.activePenId}
        equippedSlots={activePen.equippedSlots}
        onCancel={() => setPlacingItem(null)}
        onConfirm={(nextHotspots, nextFlipped) => {
          void setPlacedHotspots(profile.activePenId, nextHotspots, nextFlipped);
          setPlacingItem(null);
        }}
      />

      {/* Name newly adopted companion modal */}
      <Modal
        open={Boolean(adoptingPen)}
        onClose={() => setAdoptingPen(null)}
        title={`Adopt ${adoptingPen?.displayName ?? 'New Companion'}`}
      >
        {adoptingPen && (
          <div className="space-y-4">
            <p className="text-sm text-center text-neutral-600 dark:text-neutral-300">
              Type your own nickname or roll the dice for a random mythical name before entering their habitat.
            </p>
            <div className="flex justify-center">
              <PetActorSvg speciesId={adoptingPen.speciesId} size={130} isCelebrating />
            </div>
            <div className="grid grid-cols-[1fr_48px] items-center gap-2">
              <input
                type="text"
                maxLength={16}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Type a nickname..."
                className="w-full min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 text-center text-lg font-extrabold text-neutral-900 dark:text-neutral-100 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const pool = PRESET_PET_NAMES.filter((x) => x !== petName);
                  setPetName(pool[Math.floor(Math.random() * pool.length)] ?? PRESET_PET_NAMES[0]);
                }}
                title="Roll a random mythical name"
                aria-label="Roll a random mythical name"
                className="h-[48px] w-[48px] rounded-2xl text-xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 hover:border-amber-400 active:scale-95 transition-transform flex items-center justify-center"
              >
                <GameIcon name="dice" className="w-6 h-6" />
              </button>
            </div>
            <div className="flex gap-2.5 pt-1">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setAdoptingPen(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-[2]"
                onClick={async () => {
                  const clean = sanitizePetNickname(petName);
                  await unlockPen(
                    adoptingPen.penId,
                    clean.valid ? clean.cleaned : 'Nimbus'
                  );
                  setAdoptingPen(null);
                  setShopOpen(false);
                }}
              >
                Adopt &amp; Enter Habitat
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
