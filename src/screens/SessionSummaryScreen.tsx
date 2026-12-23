import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import { getPetEggShakeLevel, getPetEggStage, PET_VARIANTS } from '../engine/petVariants';
import { useSanctuary } from '../state/SanctuaryContext';

function formatTrophyLabel(relicId: string): string {
  if (relicId === CROWN_144_RELIC_ID) return '👑 Crown of 144';
  const match = relicId.match(/^relic_table_(\d+)_(silver|gold)$/);
  if (!match) return relicId;
  const [, table, tier] = match;
  return tier === 'gold' ? `🥇 ${table}× Gold Trophy` : `🥈 ${table}× Silver Trophy`;
}

function formatFactKeyLabel(factKey: string): string {
  const parts = factKey.split(':');
  if (parts.length === 2) {
    const [op, band] = parts;
    const bandLabel = Number(band).toLocaleString();
    if (op === 'add') return `+ Within ${bandLabel}`;
    if (op === 'sub') return `− Within ${bandLabel}`;
    if (op === 'mul') return `${bandLabel}× Table`;
    if (op === 'div') return `÷${bandLabel} Table`;
  }
  if (parts.length === 3) {
    const [op, a, b] = parts;
    if (op === 'add') return `${a} + ${b}`;
    if (op === 'sub') return `${a} − ${b}`;
    if (op === 'div') return `${a} ÷ ${b}`;
    if (op === 'mul') return `${a} × ${b}`;
  }
  if (factKey.includes('x')) {
    const [a, b] = factKey.split('x');
    return `${a} × ${b}`;
  }
  return factKey;
}

export const SessionSummaryScreen: React.FC = () => {
  const { state, navigate, startQuest } = useSanctuary();
  const summary = state.lastSessionSummary;
  const profile = state.profile;
  const isReadyToHatch = Boolean(
    profile && state.justHatchedPetId === profile.activePetId
  );
  const [spotlightOn, setSpotlightOn] = useState(false);

  useEffect(() => {
    if (!isReadyToHatch) {
      setSpotlightOn(false);
      return;
    }
    let stopSparkle: (() => void) | null = null;
    const t = setTimeout(() => {
      setSpotlightOn(true);
      stopSparkle = soundEngine.startHatchSparkle();
    }, 800);
    return () => {
      clearTimeout(t);
      stopSparkle?.();
    };
  }, [isReadyToHatch]);

  if (!summary || !profile) {
    return (
      <div className="p-8 text-center">
        <Button onClick={() => navigate('sanctuary')}>Back to Sanctuary</Button>
      </div>
    );
  }

  const {
    session,
    questLabel,
    newlyEarnedRelics,
    newlyUnlockedVariants = [],
    earnedDailyKey = false,
    upgradedFactKeys,
    coinsBreakdown,
  } = summary;
  const totalCoins = session.coinsEarned + session.completionBonus;
  const accuracyPct =
    session.totalQuestions > 0
      ? Math.round((session.correctCount / session.totalQuestions) * 100)
      : 0;

  return (
    <div className="relative min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center p-4 sm:p-6">
      {isReadyToHatch && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-[3px] transition-opacity duration-[3000ms] ease-in-out ${
            spotlightOn ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-xl p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <PetActorSvg
            speciesId={profile.activePetId}
            size={130}
            isCelebrating={state.justHatchedPetId !== profile.activePetId}
            showCrown144={profile.earnedRelics.includes(CROWN_144_RELIC_ID)}
            variant={profile.pets[profile.activePetId]?.activeVariant ?? 'base'}
            eggStage={
              state.justHatchedPetId === profile.activePetId
                ? 2
                : getPetEggStage(profile.pets[profile.activePetId])
            }
            eggShakeLevel={
              state.justHatchedPetId === profile.activePetId
                ? 2
                : getPetEggShakeLevel(profile.pets[profile.activePetId])
            }
          />
        </div>

        <div>
          <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
            Quest Complete!
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black text-slate-800 dark:text-white">{questLabel}</h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mt-1">
            {session.correctCount} / {session.totalQuestions} correct ({accuracyPct}%)
          </p>
          {(() => {
            const activePet = profile.pets[profile.activePetId];
            const isJustHatched = state.justHatchedPetId === profile.activePetId;
            const isStillEgg = getPetEggStage(activePet) !== null;
            if (!isJustHatched && !isStillEgg) return null;
            const done = Math.min(3, activePet?.hatchQuestsCompleted ?? 0);
            return (
              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700 px-3.5 py-1 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                  <GameIcon name="egg" className="w-4 h-4" />
                  <span>Hatching Progress: {done}/3 Quests Complete</span>
                </span>
              </div>
            );
          })()}
        </div>

        {/* Coin Breakdown */}
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border-2 border-amber-200 dark:border-amber-700/60 p-4 space-y-2 text-sm">
          <div className="flex justify-between items-center font-black text-amber-900 dark:text-amber-100 text-base">
            <span>Rewards Earned</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-200/80 dark:bg-amber-500/30 px-3 py-0.5 text-sm font-black text-amber-950 dark:text-amber-100">
              <GameIcon name="coin" className="w-4 h-4" />
              <span>+{totalCoins}</span>
            </span>
          </div>
          <div className="border-t border-amber-200/80 dark:border-amber-700/50 pt-2 space-y-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <div className="flex justify-between">
              <span>Practice &amp; Bounties</span>
              <span>+{coinsBreakdown.modeCoins}</span>
            </div>
            {coinsBreakdown.streakBonus > 0 && (
              <div className="flex justify-between">
                <span>Streak Bonus</span>
                <span>+{coinsBreakdown.streakBonus}</span>
              </div>
            )}
            {coinsBreakdown.firstFluentBonus > 0 && (
              <div className="flex justify-between">
                <span>First Fluency Bonus</span>
                <span>+{coinsBreakdown.firstFluentBonus}</span>
              </div>
            )}
            {coinsBreakdown.relicBonus > 0 && (
              <div className="flex justify-between">
                <span>Table Trophy Bonus</span>
                <span>+{coinsBreakdown.relicBonus}</span>
              </div>
            )}
            {coinsBreakdown.completionBonus > 0 && (
              <div className="flex justify-between font-bold text-emerald-700 dark:text-emerald-300">
                <span>Quest Completion Bonus</span>
                <span>+{coinsBreakdown.completionBonus}</span>
              </div>
            )}
            {(coinsBreakdown.wellFedBonus ?? 0) > 0 && (
              <div className="flex justify-between font-bold text-amber-700 dark:text-amber-300">
                <span>Well-Fed Treat Bonus</span>
                <span>+{coinsBreakdown.wellFedBonus}</span>
              </div>
            )}
          </div>
        </div>

        {/* Daily Chest Key Reward */}
        {earnedDailyKey && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 dark:from-amber-950/60 dark:via-yellow-950/40 dark:to-amber-950/60 border-2 border-amber-300 dark:border-amber-600 p-4 flex items-center justify-center gap-3 text-left">
            <img
              src="/assets/props/chest_key.png"
              alt="Daily Treasure Key"
              className="w-14 h-14 object-contain shrink-0"
            />
            <div>
              <div className="text-sm font-black text-amber-900 dark:text-amber-100">
                Daily Treasure Key Found!
              </div>
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                Return to the Sanctuary to unlock today&apos;s Treasure Chest!
              </p>
            </div>
          </div>
        )}

        {/* Elemental Style Unlocks */}
        {newlyUnlockedVariants.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-amber-50 dark:from-indigo-950/60 dark:via-purple-950/50 dark:to-amber-950/40 border-2 border-indigo-300 dark:border-indigo-600 p-4 space-y-2">
            <div className="text-sm font-black text-indigo-900 dark:text-indigo-100">
              🎨 New Elemental {newlyUnlockedVariants.length === 1 ? 'Style' : 'Styles'} Unlocked!
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {newlyUnlockedVariants.map((variantId) => {
                const meta = PET_VARIANTS.find((v) => v.id === variantId);
                return (
                  <span
                    key={variantId}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-neutral-900 border border-indigo-200 dark:border-indigo-700 px-3 py-1 text-xs font-black text-neutral-900 dark:text-neutral-100 shadow-xs"
                  >
                    {meta && (
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                    )}
                    <span>{meta?.label ?? variantId}</span>
                  </span>
                );
              })}
            </div>
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Visit the Sanctuary to try {newlyUnlockedVariants.length === 1 ? 'it' : 'them'} on your companion!
            </p>
          </div>
        )}

        {/* Trophy Celebrations */}
        {newlyEarnedRelics.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-yellow-50 dark:from-amber-950/60 dark:to-yellow-950/40 border-2 border-amber-300 dark:border-amber-600 p-4 space-y-2">
            <div className="inline-flex items-center justify-center gap-1.5 text-sm font-black text-amber-900 dark:text-amber-100">
              <GameIcon name="sparkle" className="w-4 h-4" />
              <span>New Trophies Unlocked!</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {newlyEarnedRelics.map((r) => (
                <span
                  key={r}
                  className="rounded-full bg-white dark:bg-neutral-900 px-3 py-1 text-xs font-black text-slate-800 dark:text-neutral-100 shadow-xs"
                >
                  {formatTrophyLabel(r)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Prominent Star Tile Upgrades */}
        {upgradedFactKeys.length > 0 && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700 p-4 space-y-2">
            <div className="inline-flex items-center justify-center gap-1.5 text-sm font-black text-emerald-900 dark:text-emerald-100">
              <GameIcon name="star" className="w-4 h-4" />
              <span>
                {upgradedFactKeys.length}{' '}
                {upgradedFactKeys.length === 1 ? 'Star Levelled Up!' : 'Stars Levelled Up!'}
              </span>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {upgradedFactKeys.slice(0, 8).map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-neutral-900 border border-emerald-200 dark:border-emerald-700 px-2.5 py-0.5 text-xs font-black text-emerald-800 dark:text-emerald-200"
                >
                  <GameIcon name="star" className="w-3.5 h-3.5" />
                  <span>{formatFactKeyLabel(k)}</span>
                </span>
              ))}
              {upgradedFactKeys.length > 8 && (
                <span className="rounded-full bg-emerald-200/70 dark:bg-emerald-900/60 px-2.5 py-0.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                  +{upgradedFactKeys.length - 8} more
                </span>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap justify-center gap-3">
            <div className={isReadyToHatch ? 'relative z-50 inline-flex' : 'inline-flex'}>
              {isReadyToHatch && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-2xl animate-sanctuaryGlow transition-opacity duration-[2500ms] ease-in-out ${
                    spotlightOn ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              <Button
                variant="secondary"
                className={isReadyToHatch ? 'relative z-10' : ''}
                onClick={() => navigate('sanctuary')}
              >
                Sanctuary
              </Button>
            </div>
            <Button
              variant="secondary"
              disabled={isReadyToHatch}
              onClick={() => navigate('practice')}
            >
              Practice Hub
            </Button>
            <Button
              variant="secondary"
              disabled={isReadyToHatch}
              onClick={() => navigate('atlas')}
            >
              Trophies
            </Button>
          </div>
          {state.activeQuestConfig && (
            <div className="flex justify-center">
              <Button
                variant="primary"
                disabled={isReadyToHatch}
                className="w-full sm:w-auto min-w-[200px]"
                onClick={() =>
                  startQuest(state.activeQuestConfig!, questLabel, state.activePresetId)
                }
              >
                Play Again
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
