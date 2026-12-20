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
  computeDivisionCoverageSummary,
  computeFatigueCurve,
  computeOperationSummary,
  computeRangeBandSummary,
  computeSpeedTrends,
  computeTimedVsUntimedSummary,
} from '../engine/analytics';
import { systemClock } from '../engine/clock';
import {
  computeAllDivisionStats,
  computeAllFactStats,
  computeOperationBandStats,
  makeOperationFactKey,
} from '../engine/mastery';
import { FactState, MathOperation } from '../engine/types';
import { useSanctuary } from '../state/SanctuaryContext';

const OP_META: Record<MathOperation, { symbol: string; label: string }> = {
  multiplication: { symbol: '×', label: 'Multiplication' },
  division: { symbol: '÷', label: 'Division' },
  addition: { symbol: '+', label: 'Addition' },
  subtraction: { symbol: '−', label: 'Subtraction' },
};

const BAND_STATE_BADGE: Record<FactState, { label: string; className: string }> = {
  UNSEEN: {
    label: 'Not Started',
    className: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400',
  },
  NEEDS_PRACTICE: {
    label: 'Needs Practice',
    className: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
  },
  HESITANT: {
    label: 'Hesitant',
    className: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
  },
  STEADY_UNTIMED: {
    label: 'Steady',
    className: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
  },
  FLUENT: {
    label: 'Fluent',
    className: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
  },
};

export const ParentConsoleScreen: React.FC = () => {
  const { state, navigate } = useSanctuary();
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'settings'>('diagnostics');
  const [operationFilter, setOperationFilter] = useState<'all' | MathOperation>('all');
  const [modeFilter, setModeFilter] = useState<DiagnosticModeFilter>('all');

  const profile = state.profile;

  const opSummary = useMemo(
    () => computeOperationSummary(state.attempts),
    [state.attempts]
  );

  const opFilteredAttempts = useMemo(() => {
    if (operationFilter === 'all') return state.attempts;
    return state.attempts.filter(
      (a) => (a.operation ?? 'multiplication') === operationFilter
    );
  }, [operationFilter, state.attempts]);

  const filteredAttempts = useMemo(() => {
    return opFilteredAttempts.filter((a) => {
      if (modeFilter === 'timed') return a.isTimed && !a.usedScaffolding && !a.isSequential;
      if (modeFilter === 'untimed') return !a.isTimed && !a.usedScaffolding && !a.isSequential;
      if (modeFilter === 'guided') return Boolean(a.usedScaffolding || a.isSequential);
      return true;
    });
  }, [modeFilter, opFilteredAttempts]);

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

  const divisionStats = useMemo(() => {
    if (!profile) return {};
    return computeAllDivisionStats(filteredAttempts, {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: profile.settings.fluencyThresholdMs,
      includeGuided,
    });
  }, [filteredAttempts, includeGuided, profile]);

  const additionBandStats = useMemo(() => {
    if (!profile) return {};
    return computeOperationBandStats(filteredAttempts, 'addition', {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: profile.settings.fluencyThresholdMs,
      includeGuided,
    });
  }, [filteredAttempts, includeGuided, profile]);

  const subtractionBandStats = useMemo(() => {
    if (!profile) return {};
    return computeOperationBandStats(filteredAttempts, 'subtraction', {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: profile.settings.fluencyThresholdMs,
      includeGuided,
    });
  }, [filteredAttempts, includeGuided, profile]);

  const coverage = useMemo(
    () => computeCoverageSummary(diagnosticStats, profile?.earnedRelics ?? []),
    [diagnosticStats, profile?.earnedRelics]
  );

  const divisionCoverage = useMemo(
    () => computeDivisionCoverageSummary(divisionStats, profile?.earnedRelics ?? []),
    [divisionStats, profile?.earnedRelics]
  );

  const additionBandSummary = useMemo(
    () => computeRangeBandSummary(additionBandStats, 'addition'),
    [additionBandStats]
  );

  const subtractionBandSummary = useMemo(
    () => computeRangeBandSummary(subtractionBandStats, 'subtraction'),
    [subtractionBandStats]
  );

  const nowMs = systemClock.nowMs();
  const errorAgg = useMemo(
    () => aggregateErrorPatterns(opFilteredAttempts, nowMs, { includeGuided }),
    [includeGuided, nowMs, opFilteredAttempts]
  );

  const speedTrends = useMemo(
    () => computeSpeedTrends(opFilteredAttempts, nowMs, 8, includeGuided),
    [includeGuided, nowMs, opFilteredAttempts]
  );

  const fatigueCurve = useMemo(
    () => computeFatigueCurve(state.sessions, opFilteredAttempts, includeGuided),
    [includeGuided, opFilteredAttempts, state.sessions]
  );

  const modeSummary = useMemo(
    () => computeTimedVsUntimedSummary(opFilteredAttempts),
    [opFilteredAttempts]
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
          {/* Operation Filter & Summary Cards */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Operations Overview
              </div>
              <button
                type="button"
                onClick={() => setOperationFilter('all')}
                style={
                  operationFilter === 'all'
                    ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
                    : undefined
                }
                className={`rounded-xl border px-3 py-1 text-xs font-black ${
                  operationFilter === 'all'
                    ? 'text-white'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400'
                }`}
              >
                All Operations ({state.attempts.length} att.)
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {opSummary.map((row) => {
                const meta = OP_META[row.operation];
                const isSelected = operationFilter === row.operation;
                return (
                  <button
                    key={row.operation}
                    type="button"
                    onClick={() =>
                      setOperationFilter((prev) =>
                        prev === row.operation ? 'all' : row.operation
                      )
                    }
                    style={isSelected ? { borderColor: 'var(--accent-500)' } : undefined}
                    className={`rounded-3xl bg-white dark:bg-neutral-900 border-2 p-4 text-left space-y-1.5 transition-opacity ${
                      isSelected
                        ? 'shadow-sm'
                        : 'border-neutral-200 dark:border-neutral-700 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-neutral-900 dark:text-neutral-100">
                        {meta.symbol} {meta.label}
                      </span>
                      <span className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
                        {row.totalAttempts} att.
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                          {row.accuracy !== null ? `${Math.round(row.accuracy * 100)}%` : '—'}
                        </span>
                        <span className="ml-1 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                          acc
                        </span>
                      </div>
                      <div>
                        <span className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                          {row.medianLatencyMs !== null
                            ? `${(row.medianLatencyMs / 1000).toFixed(2)}s`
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

          {(operationFilter === 'all' || operationFilter === 'multiplication') && (
            <>
              <CoverageSummaryCard summary={coverage} />
              <DiagnosticHeatmap
                factStats={diagnosticStats}
                attempts={filteredAttempts}
                modeFilter={modeFilter}
              />
            </>
          )}

          {operationFilter === 'division' && (
            <>
              <CoverageSummaryCard summary={divisionCoverage} />
              <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
                <div>
                  <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                    Division Facts Heatmap (÷1–÷12)
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Rows are divisors (÷1–÷12) and columns are quotients (=1–=12).
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <div
                    className="grid gap-1 min-w-[540px]"
                    style={{ gridTemplateColumns: '36px repeat(12, minmax(0, 1fr))' }}
                  >
                    <div />
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((col) => (
                      <div
                        key={col}
                        className="text-center text-[11px] font-black text-neutral-500 dark:text-neutral-400"
                      >
                        ={col}
                      </div>
                    ))}
                    {Array.from({ length: 12 }, (_, r) => r + 1).map((row) => (
                      <React.Fragment key={row}>
                        <div className="flex items-center justify-end pr-1 text-[11px] font-black text-neutral-500 dark:text-neutral-400">
                          ÷{row}
                        </div>
                        {Array.from({ length: 12 }, (_, c) => c + 1).map((col) => {
                          const key = makeOperationFactKey('division', row, col);
                          const stat = divisionStats[key];
                          const st = stat?.state ?? 'UNSEEN';
                          const cellClass =
                            st === 'FLUENT'
                              ? 'bg-sky-200 dark:bg-sky-700 text-sky-950 dark:text-white'
                              : st === 'STEADY_UNTIMED'
                              ? 'bg-indigo-200 dark:bg-indigo-700 text-indigo-950 dark:text-white'
                              : st === 'HESITANT'
                              ? 'bg-amber-200 dark:bg-amber-700 text-amber-950 dark:text-white'
                              : st === 'NEEDS_PRACTICE'
                              ? 'bg-rose-200 dark:bg-rose-800 text-rose-950 dark:text-white'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400';
                          return (
                            <div
                              key={key}
                              title={`${row * col} ÷ ${row} = ${col}: ${st}`}
                              className={`h-8 rounded-lg flex items-center justify-center text-[10px] font-black ${cellClass}`}
                            >
                              {stat && stat.totalAttemptsCount > 0
                                ? `${Math.round(stat.rollingAccuracy * 100)}%`
                                : '—'}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}

          {(operationFilter === 'addition' ||
            operationFilter === 'subtraction' ||
            operationFilter === 'all') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(operationFilter === 'all' || operationFilter === 'addition') && (
                <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                      + Addition Curriculum Bands
                    </h2>
                    <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                      {additionBandSummary.practicedBandsCount}/{additionBandSummary.totalBandsCount} bands active
                    </span>
                  </div>
                  <div className="space-y-2">
                    {additionBandSummary.bands.map((b) => {
                      const badge = BAND_STATE_BADGE[b.state];
                      return (
                        <div
                          key={b.band}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-black text-neutral-900 dark:text-neutral-100">
                              {b.label}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {b.totalAttempts} att.
                              {b.accuracy !== null ? ` • ${Math.round(b.accuracy * 100)}% acc` : ''}
                              {b.medianLatencyMs !== null
                                ? ` • ${(b.medianLatencyMs / 1000).toFixed(1)}s`
                                : ''}
                            </div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${badge.className}`}>
                            {badge.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {(operationFilter === 'all' || operationFilter === 'subtraction') && (
                <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                      − Subtraction Curriculum Bands
                    </h2>
                    <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                      {subtractionBandSummary.practicedBandsCount}/{subtractionBandSummary.totalBandsCount} bands active
                    </span>
                  </div>
                  <div className="space-y-2">
                    {subtractionBandSummary.bands.map((b) => {
                      const badge = BAND_STATE_BADGE[b.state];
                      return (
                        <div
                          key={b.band}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-black text-neutral-900 dark:text-neutral-100">
                              {b.label}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {b.totalAttempts} att.
                              {b.accuracy !== null ? ` • ${Math.round(b.accuracy * 100)}% acc` : ''}
                              {b.medianLatencyMs !== null
                                ? ` • ${(b.medianLatencyMs / 1000).toFixed(1)}s`
                                : ''}
                            </div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${badge.className}`}>
                            {badge.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ErrorPatternSummary result={errorAgg} />
            <FatigueCurveChart curve={fatigueCurve} />
          </div>
          <SpeedTrendChart trends={speedTrends} />
          <QuestCompletionCard
            presets={profile.savedCustomPresets}
            sessions={state.sessions}
            attempts={opFilteredAttempts}
          />
        </div>
      ) : (
        <ParentSettingsView />
      )}
    </div>
  );
};
