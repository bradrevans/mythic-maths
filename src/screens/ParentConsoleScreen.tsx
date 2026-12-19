import React, { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import {
  DiagnosticHeatmap,
  DiagnosticModeFilter,
} from '../components/heatmap/DiagnosticHeatmap';
import { CoverageSummaryCard } from '../components/parent/CoverageSummaryCard';
import { ErrorPatternSummary } from '../components/parent/ErrorPatternSummary';
import { FatigueCurveChart } from '../components/parent/FatigueCurveChart';
import { ParentSettingsView } from '../components/parent/ParentSettingsView';
import { QuestCompletionCard } from '../components/parent/QuestCompletionCard';
import { SpeedTrendChart } from '../components/parent/SpeedTrendChart';
import {
  aggregateErrorPatterns,
  computeCoverageSummary,
  computeFatigueCurve,
  computeSpeedTrends,
  computeTimedVsUntimedSummary,
} from '../engine/analytics';
import { systemClock } from '../engine/clock';
import { computeAllFactStats } from '../engine/mastery';
import { useSanctuary } from '../state/SanctuaryContext';

export const ParentConsoleScreen: React.FC = () => {
  const { state, navigate } = useSanctuary();
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'settings'>('diagnostics');
  const [modeFilter, setModeFilter] = useState<DiagnosticModeFilter>('all');

  const profile = state.profile;

  const filteredAttempts = useMemo(() => {
    return state.attempts.filter((a) => {
      if (modeFilter === 'timed') return a.isTimed && !a.usedScaffolding && !a.isSequential;
      if (modeFilter === 'untimed') return !a.isTimed && !a.usedScaffolding && !a.isSequential;
      if (modeFilter === 'guided') return Boolean(a.usedScaffolding || a.isSequential);
      return true;
    });
  }, [modeFilter, state.attempts]);

  const includeGuided = modeFilter === 'all' || modeFilter === 'guided';

  const diagnosticStats = useMemo(() => {
    if (!profile) return {};
    return computeAllFactStats(filteredAttempts, {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: profile.settings.fluencyThresholdMs,
      includeGuided,
      everFluentMap: state.everFluentMap,
    });
  }, [filteredAttempts, includeGuided, profile, state.everFluentMap]);

  const coverage = useMemo(
    () => computeCoverageSummary(diagnosticStats, profile?.earnedRelics ?? []),
    [diagnosticStats, profile?.earnedRelics]
  );

  const nowMs = systemClock.nowMs();
  const errorAgg = useMemo(
    () => aggregateErrorPatterns(state.attempts, nowMs, { includeGuided }),
    [includeGuided, nowMs, state.attempts]
  );

  const speedTrends = useMemo(
    () => computeSpeedTrends(state.attempts, nowMs, 8, includeGuided),
    [includeGuided, nowMs, state.attempts]
  );

  const fatigueCurve = useMemo(
    () => computeFatigueCurve(state.sessions, state.attempts, includeGuided),
    [includeGuided, state.attempts, state.sessions]
  );

  const modeSummary = useMemo(
    () => computeTimedVsUntimedSummary(state.attempts),
    [state.attempts]
  );

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
            Parent Console
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Diagnostic recall analytics, quest controls, and local data backup.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="amber" onClick={() => navigate('custom_setup')}>
            Quest Manager
          </Button>
          <Button variant="secondary" onClick={() => navigate('sanctuary')}>
            Exit Console
          </Button>
        </div>
      </div>

      {/* Console Sub-tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('diagnostics')}
          style={
            activeTab === 'diagnostics'
              ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
              : undefined
          }
          className={`min-h-[44px] rounded-2xl px-5 font-black text-sm border-2 ${
            activeTab === 'diagnostics'
              ? 'text-white'
              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200'
          }`}
        >
          Diagnostics &amp; Heatmaps
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          style={
            activeTab === 'settings'
              ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
              : undefined
          }
          className={`min-h-[44px] rounded-2xl px-5 font-black text-sm border-2 ${
            activeTab === 'settings'
              ? 'text-white'
              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200'
          }`}
        >
          Settings &amp; Backup
        </button>
      </div>

      {activeTab === 'diagnostics' ? (
        <div className="space-y-5">
          {/* Mode Comparison Cards (Clickable Filter) */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-amber-50 dark:bg-neutral-800/90 border border-amber-200 dark:border-neutral-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
              Filter by Practice Type: Click any card below to filter the Coverage Summary,
              Heatmap, and Charts.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                { id: 'all', title: 'All Practice', data: modeSummary.all },
                { id: 'timed', title: 'Timed', data: modeSummary.timed },
                { id: 'untimed', title: 'Untimed', data: modeSummary.untimed },
                { id: 'guided', title: 'Guided (Helper Dots)', data: modeSummary.guided },
              ] as const
            ).map((card) => {
              const isSelected = modeFilter === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setModeFilter(card.id)}
                  style={isSelected ? { borderColor: 'var(--accent-500)' } : undefined}
                  className={`rounded-3xl bg-white dark:bg-neutral-900 border-2 p-4 text-left space-y-2 ${
                    isSelected
                      ? 'shadow-sm'
                      : 'border-neutral-200 dark:border-neutral-700 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                      {card.title}
                    </span>
                    <span className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
                      {card.data.count} att.
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xl font-black text-neutral-900 dark:text-neutral-100">
                        {card.data.accuracy !== null ? `${Math.round(card.data.accuracy * 100)}%` : '—'}
                      </span>
                      <span className="ml-1 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                        acc
                      </span>
                    </div>
                    <div>
                      <span className="text-xl font-black text-neutral-900 dark:text-neutral-100">
                        {card.data.medianLatencyMs !== null
                          ? `${(card.data.medianLatencyMs / 1000).toFixed(2)}s`
                          : '—'}
                      </span>
                      <span className="ml-1 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                        med
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
            </div>
          </div>

          <CoverageSummaryCard summary={coverage} />
          <DiagnosticHeatmap
            factStats={diagnosticStats}
            attempts={filteredAttempts}
            modeFilter={modeFilter}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ErrorPatternSummary result={errorAgg} />
            <FatigueCurveChart curve={fatigueCurve} />
          </div>
          <SpeedTrendChart trends={speedTrends} />
          <QuestCompletionCard
            presets={profile.savedCustomPresets}
            sessions={state.sessions}
            attempts={state.attempts}
          />
        </div>
      ) : (
        <ParentSettingsView />
      )}
    </div>
  );
};
