import React from 'react';
import { Button } from '../components/common/Button';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { CROWN_144_RELIC_ID } from '../engine/mastery';
import { useSanctuary } from '../state/SanctuaryContext';

function formatTrophyLabel(relicId: string): string {
  if (relicId === CROWN_144_RELIC_ID) return '👑 Crown of 144';
  const match = relicId.match(/^relic_table_(\d+)_(silver|gold)$/);
  if (!match) return relicId;
  const [, table, tier] = match;
  return tier === 'gold' ? `🥇 ${table}× Gold Trophy` : `🥈 ${table}× Silver Trophy`;
}

export const SessionSummaryScreen: React.FC = () => {
  const { state, navigate, startQuest } = useSanctuary();
  const summary = state.lastSessionSummary;
  const profile = state.profile;

  if (!summary || !profile) {
    return (
      <div className="p-8 text-center">
        <Button onClick={() => navigate('sanctuary')}>Back to Sanctuary</Button>
      </div>
    );
  }

  const { session, questLabel, newlyEarnedRelics, upgradedFactKeys, coinsBreakdown } = summary;
  const totalCoins = session.coinsEarned + session.completionBonus;
  const accuracyPct =
    session.totalQuestions > 0
      ? Math.round((session.correctCount / session.totalQuestions) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-xl p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <PetActorSvg
            speciesId={profile.activePetId}
            size={130}
            isCelebrating
            showCrown144={profile.earnedRelics.includes(CROWN_144_RELIC_ID)}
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
        </div>

        {/* Coin Breakdown */}
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2 text-sm">
          <div className="flex justify-between font-black text-amber-900 text-base">
            <span>Total Coins Earned</span>
            <span>🪙 +{totalCoins}</span>
          </div>
          <div className="border-t border-amber-200/80 pt-2 space-y-1 text-xs font-semibold text-amber-800">
            <div className="flex justify-between">
              <span>Practice & Bounties</span>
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
              <div className="flex justify-between font-bold text-emerald-700">
                <span>Quest Completion Bonus</span>
                <span>+{coinsBreakdown.completionBonus}</span>
              </div>
            )}
          </div>
        </div>

        {/* Trophy Celebrations */}
        {newlyEarnedRelics.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-yellow-50 border-2 border-amber-300 p-4 space-y-2">
            <div className="text-sm font-black text-amber-900">✨ New Trophies Unlocked!</div>
            <div className="flex flex-wrap justify-center gap-2">
              {newlyEarnedRelics.map((r) => (
                <span
                  key={r}
                  className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-800 shadow-xs"
                >
                  {formatTrophyLabel(r)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Trophies & Stars Tile Upgrades */}
        {upgradedFactKeys.length > 0 && (
          <p className="text-xs font-bold text-emerald-700">
            {upgradedFactKeys.length} Times Table{' '}
            {upgradedFactKeys.length === 1 ? 'star' : 'stars'} levelled up!
          </p>
        )}

        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={() => navigate('sanctuary')}>
              Sanctuary
            </Button>
            <Button variant="secondary" onClick={() => navigate('practice')}>
              Practice Hub
            </Button>
            <Button variant="secondary" onClick={() => navigate('atlas')}>
              Trophies
            </Button>
          </div>
          {state.activeQuestConfig && (
            <div className="flex justify-center">
              <Button
                variant="primary"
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
