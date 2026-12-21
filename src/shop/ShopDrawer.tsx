import React, { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { PRESET_PET_NAMES, sanitizePetNickname } from '../data/constants';
import { getLockedPenUnlockPrices, PEN_LIST, PenDefinition } from '../data/pens';
import { getDefaultPenBackgroundId, SHOP_CATALOG } from '../data/shopCatalog';
import { getUnlockedPetVariants } from '../engine/petVariants';
import { EquippedSlots, ShopItem } from '../engine/types';
import { useSanctuary } from '../state/SanctuaryContext';
import { ItemCard } from './ItemCard';
import { PenUnlockCard } from './PenUnlockCard';
import { PetStylesPanel } from './PetStyleModal';

export const ShopDrawer: React.FC = () => {
  const { state, setShopOpen, buyShopItem, equipShopItem, unlockPen } = useSanctuary();
  const [tab, setTab] = useState<'universal' | 'backgrounds' | 'styles' | 'pen_specific' | 'new_pens'>('universal');
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [adoptingPen, setAdoptingPen] = useState<PenDefinition | null>(null);
  const [petName, setPetName] = useState('');

  const profile = state.profile;
  const penPrices = useMemo(
    () => (profile ? getLockedPenUnlockPrices(profile.pens) : { ember_nest: 0, windspire_roost: 0, starlight_glade: 0 }),
    [profile]
  );

  if (!state.shopOpen || !profile) return null;

  const activePen = profile.pens[profile.activePenId];
  const { availableVariantChoices } = getUnlockedPetVariants({
    factStats: state.factStats,
    attempts: state.attempts,
    earnedRelics: profile.earnedRelics,
    chosenVariants: profile.unlockedElementalVariants,
  });
  const decorItems = SHOP_CATALOG.filter((item) => item.slot !== 'pen_unlock');

  const visibleItems = decorItems.filter((item) => {
    if (tab === 'backgrounds') {
      if (item.slot !== 'sky_backdrop') return false;
    } else if (tab === 'universal') {
      if (item.scope !== 'universal' || item.slot === 'sky_backdrop') return false;
    } else if (
      tab === 'pen_specific' &&
      (item.scope !== 'pen_specific' || item.penId !== profile.activePenId)
    ) {
      return false;
    }
    if (tierFilter !== 0 && item.tier !== tierFilter) return false;
    return true;
  });

  const handleToggleEquip = (item: ShopItem) => {
    const slotKey = item.slot as keyof EquippedSlots;
    const isEquipped = activePen.equippedSlots[slotKey] === item.id;
    equipShopItem(profile.activePenId, slotKey, isEquipped ? undefined : item.id);
  };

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
            <p className="text-xs font-bold text-amber-700 dark:text-amber-300">🪙 {profile.coins} coins available</p>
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
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'universal', label: 'Universal' },
                { id: 'backgrounds', label: 'Backgrounds' },
                { id: 'styles', label: 'Styles' },
                { id: 'pen_specific', label: 'This Habitat' },
                { id: 'new_pens', label: 'New Habitats' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={
                  tab === t.id
                    ? {
                        backgroundColor: 'var(--accent-500)',
                        borderColor: 'var(--accent-600)',
                      }
                    : undefined
                }
                className={`min-h-[40px] px-2.5 flex-1 basis-[calc(33%-6px)] rounded-2xl text-xs font-black border-2 transition-colors inline-flex items-center justify-center gap-1 ${
                  tab === t.id
                    ? 'text-white'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                <span>{t.label}</span>
                {t.id === 'styles' && availableVariantChoices > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-black text-neutral-950">
                    {availableVariantChoices}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab !== 'new_pens' && tab !== 'styles' && (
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
          )}
        </div>

        {/* Item Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'styles' ? (
            <PetStylesPanel />
          ) : tab === 'new_pens' ? (
            PEN_LIST.map((pen) => {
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
            })
          ) : (
            visibleItems.map((item) => {
              const isStarterBg = (
                ['ember_nest', 'windspire_roost', 'starlight_glade'] as const
              ).some(
                (p) => profile.pens[p]?.unlocked && getDefaultPenBackgroundId(p) === item.id
              );
              const owned = profile.unlockedItems.includes(item.id) || isStarterBg;
              const slotKey = item.slot as keyof EquippedSlots;
              const equipped = activePen.equippedSlots[slotKey] === item.id;
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  owned={owned}
                  equipped={equipped}
                  canAfford={profile.coins >= item.price}
                  onBuy={(it) => buyShopItem(it.id)}
                  onToggleEquip={handleToggleEquip}
                />
              );
            })
          )}
        </div>
        </div>
      </div>

      {/* Name newly adopted companion modal */}
      <Modal
        open={Boolean(adoptingPen)}
        onClose={() => setAdoptingPen(null)}
        title={`Welcome to ${adoptingPen?.displayName ?? 'New Habitat'}!`}
      >
        {adoptingPen && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Name your new companion before entering their habitat:
            </p>
            <div className="grid grid-cols-[1fr_48px] items-center gap-2">
              <input
                type="text"
                maxLength={16}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Type a nickname..."
                className="w-full min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 text-center font-bold text-neutral-900 dark:text-neutral-100"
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
                🎲
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAdoptingPen(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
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
                Adopt &amp; Enter Habitat ✨
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
