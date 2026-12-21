import React, { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { PEN_LIST } from '../data/pens';
import {
  getPetEggShakeLevel,
  getPetEggStage,
} from '../engine/petVariants';
import { PenId } from '../engine/types';
import { EggHatchTutorial } from '../pen/EggHatchTutorial';
import { HabitatDiorama } from '../pen/HabitatDiorama';
import { TrophyStandCard } from '../pen/MasteryRelicShelf';
import { PetStyleModal } from '../shop/PetStyleModal';
import { ShopDrawer } from '../shop/ShopDrawer';
import { useSanctuary } from '../state/SanctuaryContext';

export const SanctuaryScreen: React.FC = () => {
  const {
    state,
    navigate,
    setShopOpen,
    switchActivePen,
    dismissDailyBonus,
    clearJustHatched,
    updateSettings,
  } = useSanctuary();

  const [isYawning, setIsYawning] = useState(false);
  const [manualEggGuideOpen, setManualEggGuideOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [customUnlockedOrder, setCustomUnlockedOrder] = useState<PenId[]>([]);
  const [hatchAnim, setHatchAnim] = useState<
    null | 'stage2' | 'stage3' | 'flash_in' | 'flash_out'
  >(null);

  useEffect(() => {
    if (state.dailyBonusCoins > 0) {
      setIsYawning(true);
      const t = setTimeout(() => setIsYawning(false), 2200);
      return () => clearTimeout(t);
    }
  }, [state.dailyBonusCoins]);

  useEffect(() => {
    if (!state.profile || state.justHatchedPetId !== state.profile.activePetId) return;
    setHatchAnim('stage2');
    const t1 = setTimeout(() => {
      soundEngine.playEggCrack();
      setHatchAnim('stage3');
    }, 1400);
    const t2 = setTimeout(() => {
      soundEngine.playEggCrack();
    }, 2350);
    const t3 = setTimeout(() => {
      soundEngine.playCelebration();
      setHatchAnim('flash_in');
    }, 3200);
    const t4 = setTimeout(() => {
      setHatchAnim('flash_out');
    }, 3750);
    const t5 = setTimeout(() => {
      setHatchAnim(null);
      clearJustHatched();
    }, 4750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [clearJustHatched, state.justHatchedPetId, state.profile]);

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

  const unlockedPens = orderedPens.filter((pen) => profile.pens[pen.penId]?.unlocked);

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

      {/* Companion Header Bar with Slimline Pet Tabs */}
      <div>
        {unlockedPens.length > 0 && (
          <div className="flex flex-wrap items-end gap-1.5 pl-6 -mb-[2px] relative z-10">
            {unlockedPens.map((pen, idx) => {
              const pet = profile.pets[pen.speciesId];
              const isCurrent = profile.activePenId === pen.penId;
              return (
                <div
                  key={pen.penId}
                  style={
                    isCurrent
                      ? {
                          backgroundColor: 'var(--accent-500)',
                          borderColor: 'var(--accent-600)',
                        }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 rounded-t-2xl border-2 border-b-0 px-4 py-2 transition-colors ${
                    isCurrent
                      ? 'text-white shadow-xs pb-2.5'
                      : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => switchActivePen(pen.penId)}
                    className="text-sm font-black tracking-tight"
                  >
                    {pet.customName}
                  </button>
                  {unlockedPens.length > 1 && (
                    <div className="flex items-center gap-0.5 pl-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveUnlockedPen(pen.penId, -1)}
                        aria-label={`Move ${pet.customName} left`}
                        className={`h-5 w-5 rounded text-[10px] font-black disabled:opacity-30 ${
                          isCurrent
                            ? 'text-white/80 hover:text-white'
                            : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                        }`}
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        disabled={idx === unlockedPens.length - 1}
                        onClick={() => moveUnlockedPen(pen.penId, 1)}
                        aria-label={`Move ${pet.customName} right`}
                        className={`h-5 w-5 rounded text-[10px] font-black disabled:opacity-30 ${
                          isCurrent
                            ? 'text-white/80 hover:text-white'
                            : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                        }`}
                      >
                        ▶
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {unlockedPens.length < PEN_LIST.length && (
              <button
                type="button"
                onClick={() => setShopOpen(true, 'new_pens')}
                title="Adopt a new creature"
                aria-label="Adopt a new creature"
                className="inline-flex items-center justify-center rounded-t-2xl border-2 border-b-0 border-amber-300 dark:border-amber-700 bg-amber-100 dark:bg-amber-950/60 px-3.5 py-2 text-sm font-black text-amber-800 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/60 transition-colors"
              >
                +
              </button>
            )}
          </div>
        )}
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
              {(() => {
                const eggStage = getPetEggStage(activePet);
                if (!eggStage) return null;
                const done = activePet.hatchQuestsCompleted ?? 0;
                return (
                  <button
                    type="button"
                    onClick={() => setManualEggGuideOpen(true)}
                    title="Complete 3 maths quests to hatch your companion! Tap for guide"
                    className="rounded-full bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-600 px-3 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 hover:brightness-95 transition-all"
                  >
                    🥚 Egg · {done}/3 Quests to Hatch
                  </button>
                );
              })()}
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
      </div>

      {/* Spotlight backdrop during egg hatch */}
      {hatchAnim !== null && (
        <div
          aria-hidden="true"
          className={`!mt-0 fixed inset-0 z-40 bg-black/75 backdrop-blur-[2px] transition-opacity duration-500 ${
            hatchAnim === 'flash_out' ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* 9-Layer Habitat Diorama */}
      <div className={hatchAnim !== null ? 'relative z-50 overflow-hidden rounded-3xl' : ''}>
        <HabitatDiorama
          penId={profile.activePenId}
          speciesId={profile.activePetId}
          equippedSlots={activePen.equippedSlots}
          earnedRelics={profile.earnedRelics}
          factStats={state.factStats}
          attempts={state.attempts}
          isYawning={isYawning}
          variant={activePet.activeVariant ?? 'base'}
          eggStage={
            hatchAnim === 'stage2'
              ? 2
              : hatchAnim === 'stage3' || hatchAnim === 'flash_in'
              ? 3
              : getPetEggStage(activePet)
          }
          eggShakeLevel={
            hatchAnim === 'stage2' || hatchAnim === 'stage3'
              ? 2
              : getPetEggShakeLevel(activePet)
          }
        />
        {(hatchAnim === 'flash_in' || hatchAnim === 'flash_out') && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 z-20 pointer-events-none bg-white transition-opacity duration-900 ${
              hatchAnim === 'flash_in' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Standalone Trophy Stand */}
      <TrophyStandCard
        earnedRelics={profile.earnedRelics}
        factStats={state.factStats}
        attempts={state.attempts}
        onOpenStyles={() => setStylesOpen(true)}
        onOpenTrophies={() => navigate('atlas')}
      />

      <PetStyleModal
        isOpen={stylesOpen}
        onClose={() => setStylesOpen(false)}
      />

      {(manualEggGuideOpen ||
        (getPetEggStage(activePet) !== null && !profile.settings.eggHatchGuideSeen)) && (
        <EggHatchTutorial
          speciesId={activePet.speciesId}
          petName={activePet.customName}
          questsCompleted={activePet.hatchQuestsCompleted ?? 0}
          onClose={() => {
            setManualEggGuideOpen(false);
            if (!profile.settings.eggHatchGuideSeen) {
              void updateSettings({ eggHatchGuideSeen: true });
            }
          }}
          onStartPractice={() => {
            setManualEggGuideOpen(false);
            if (!profile.settings.eggHatchGuideSeen) {
              void updateSettings({ eggHatchGuideSeen: true });
            }
            navigate('practice');
          }}
        />
      )}

      <ShopDrawer />
    </div>
  );
};
