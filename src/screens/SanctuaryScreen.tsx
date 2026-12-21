import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { PEN_LIST, PenDefinition } from '../data/pens';
import { PenId } from '../engine/types';
import { HabitatDiorama } from '../pen/HabitatDiorama';
import { ShopDrawer } from '../shop/ShopDrawer';
import { useSanctuary } from '../state/SanctuaryContext';

export const SanctuaryScreen: React.FC = () => {
  const {
    state,
    navigate,
    setShopOpen,
    switchActivePen,
    dismissDailyBonus,
  } = useSanctuary();

  const [reactionBanner, setReactionBanner] = useState<string>('');
  const [isYawning, setIsYawning] = useState(false);
  const [lockedPenModal, setLockedPenModal] = useState<PenDefinition | null>(null);
  const [customUnlockedOrder, setCustomUnlockedOrder] = useState<PenId[]>([]);

  useEffect(() => {
    if (state.dailyBonusCoins > 0) {
      setIsYawning(true);
      const t = setTimeout(() => setIsYawning(false), 2200);
      return () => clearTimeout(t);
    }
  }, [state.dailyBonusCoins]);

  const profile = state.profile;

  const orderedPens = useMemo(() => {
    if (!profile) return PEN_LIST;
    const unlocked = PEN_LIST.filter((p) => profile.pens[p.penId]?.unlocked);
    const locked = PEN_LIST.filter((p) => !profile.pens[p.penId]?.unlocked);

    if (customUnlockedOrder.length > 0) {
      unlocked.sort((a, b) => {
        const ia = customUnlockedOrder.indexOf(a.penId);
        const ib = customUnlockedOrder.indexOf(b.penId);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
    }

    return [...unlocked, ...locked];
  }, [customUnlockedOrder, profile]);

  if (!profile) return null;

  const activePet = profile.pets[profile.activePetId];
  const activePen = profile.pens[profile.activePenId];
  const unlockedCount = PEN_LIST.filter((p) => profile.pens[p.penId]?.unlocked).length;

  const moveUnlockedPen = (penId: PenId, dir: -1 | 1) => {
    const currentUnlockedIds = orderedPens
      .filter((p) => profile.pens[p.penId]?.unlocked)
      .map((p) => p.penId);
    const idx = currentUnlockedIds.indexOf(penId);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= currentUnlockedIds.length) return;
    const next = [...currentUnlockedIds];
    [next[idx], next[target]] = [next[target], next[idx]];
    setCustomUnlockedOrder(next);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
          Sanctuary
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          Welcome to your Sanctuary! Tap your pet&apos;s toy to play, or visit the Shop to buy fun decorations.
        </p>
      </div>

      {/* Daily Return Bonus Banner */}
      {state.dailyBonusCoins > 0 && (
        <div className="rounded-2xl bg-amber-100 border-2 border-amber-300 px-4 py-3 flex items-center justify-between gap-3 shadow-sm">
          <div className="text-sm font-extrabold text-amber-900">
            ☀️ {activePet.customName} woke up with a daily gift! +{state.dailyBonusCoins} Daily Welcome Coins!
          </div>
          <Button size="sm" variant="amber" onClick={dismissDailyBonus}>
            Claim!
          </Button>
        </div>
      )}

      {/* Companion Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-100 dark:border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-neutral-100">
              {activePet.customName}{' '}
              <span className="text-sm font-bold text-neutral-500 dark:text-neutral-400">({activePet.displayName})</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span
                title="Cozy Level increases as you equip decorations in this habitat"
                className="rounded-full bg-rose-50 dark:bg-rose-900/40 border border-rose-200 dark:border-rose-700 px-3 py-0.5 text-xs font-extrabold text-rose-700 dark:text-rose-200"
              >
                💖 Cozy Lv.{activePen.cozyLevel} · Decorate
              </span>
              <span
                title="Bond Level increases every 20 maths questions you practice with this companion"
                className="rounded-full bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-700 px-3 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-200"
              >
                🤝 Bond Lv.{activePet.bondLevel} · Practice
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="amber" onClick={() => setShopOpen(true)}>
            Shop
          </Button>
          <Button variant="primary" size="lg" onClick={() => navigate('practice')}>
            Practice
          </Button>
        </div>
      </div>

      {/* 9-Layer Habitat Diorama */}
      <HabitatDiorama
        penId={profile.activePenId}
        speciesId={profile.activePetId}
        equippedSlots={activePen.equippedSlots}
        earnedRelics={profile.earnedRelics}
        factStats={state.factStats}
        attempts={state.attempts}
        isYawning={isYawning}
        onToyReaction={(msg) => {
          setReactionBanner(`${activePet.customName}: ${msg}`);
          setTimeout(() => setReactionBanner(''), 2500);
        }}
      />

      {reactionBanner && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2 text-center text-sm font-bold text-emerald-800 dark:text-emerald-200">
          {reactionBanner}
        </div>
      )}

      {/* Habitat Pen Switcher (Unlocked first, locked greyed out) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {orderedPens.map((pen, idx) => {
          const owned = profile.pens[pen.penId];
          const isCurrent = profile.activePenId === pen.penId;

          if (!owned.unlocked) {
            return (
              <button
                key={pen.penId}
                type="button"
                onClick={() => setLockedPenModal(pen)}
                className="min-h-[68px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/50 p-3 text-left opacity-60 hover:opacity-80 transition-opacity flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-black text-sm text-neutral-500 dark:text-neutral-400">
                    {pen.displayName}
                  </div>
                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    Locked Habitat
                  </div>
                </div>
                <span className="text-xs font-extrabold text-neutral-400 dark:text-neutral-500">
                  🔒
                </span>
              </button>
            );
          }

          return (
            <div
              key={pen.penId}
              style={isCurrent ? { borderColor: 'var(--accent-500)' } : undefined}
              className={`min-h-[68px] rounded-2xl border-2 p-3 flex items-center justify-between gap-2 ${
                isCurrent
                  ? 'bg-neutral-100/80 dark:bg-neutral-800/90 shadow-sm'
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-neutral-400'
              }`}
            >
              <button
                type="button"
                onClick={() => switchActivePen(pen.penId)}
                className="flex-1 text-left"
              >
                <div className="font-black text-sm text-neutral-900 dark:text-neutral-100">
                  {pen.displayName}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {profile.pets[pen.speciesId].customName}
                </div>
              </button>

              <div className="flex items-center gap-1">
                {unlockedCount >= 2 && (
                  <>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveUnlockedPen(pen.penId, -1)}
                      aria-label={`Move ${pen.displayName} left`}
                      className="h-8 w-7 rounded-lg text-xs font-black text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-700 disabled:opacity-25"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      disabled={idx >= unlockedCount - 1}
                      onClick={() => moveUnlockedPen(pen.penId, 1)}
                      aria-label={`Move ${pen.displayName} right`}
                      className="h-8 w-7 rounded-lg text-xs font-black text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-700 disabled:opacity-25"
                    >
                      ▶
                    </button>
                  </>
                )}
                <span className="text-xs font-extrabold pl-1">
                  {isCurrent ? 'Active' : 'Visit'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(lockedPenModal)}
        onClose={() => setLockedPenModal(null)}
        title={lockedPenModal?.displayName ?? 'Locked Habitat'}
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <strong>{lockedPenModal?.displayName}</strong> is not unlocked yet. You can purchase
            new habitats in the <strong>Sanctuary Shop</strong> under the{' '}
            <strong>New Habitats</strong> tab!
          </p>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setLockedPenModal(null)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>

      <ShopDrawer />
    </div>
  );
};
