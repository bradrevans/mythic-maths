import React, { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import {
  DiagnosticHeatmap,
  DiagnosticModeFilter,
  FACT_STATE_PALETTE,
  FactStateLegend,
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
import { DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS, MathOperation } from '../engine/types';
import { useSanctuary } from '../state/SanctuaryContext';

const OP_META: Record<MathOperation, { symbol: string; label: string }> = {
  multiplication: { symbol: '×', label: 'Multiplication' },
  division: { symbol: '÷', label: 'Division' },
  addition: { symbol: '+', label: 'Addition' },
  subtraction: { symbol: '−', label: 'Subtraction' },
};

const renderOpSectionHeader = (symbol: string, title: string, subtitle: string) => (
  <div className="flex items-center gap-3 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
    <span
      style={{ backgroundColor: 'var(--accent-500)' }}
      className="h-10 w-10 rounded-xl text-white font-black text-xl flex items-center justify-center shadow-xs shrink-0"
    >
      {symbol}
    </span>
    <div>
      <h2 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-neutral-100 leading-tight">
        {title}
      </h2>
      <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">{subtitle}</p>
    </div>
  </div>
);

export const ParentConsoleScreen: React.FC = () => {
  const { state, navigate } = useSanctuary();
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'settings'>('diagnostics');
  const [modeFilter, setModeFilter] = useState<DiagnosticModeFilter>('all');

  const profile = state.profile;

  const opSummary = useMemo(() => {
    const order: Record<MathOperation, number> = {
      addition: 0,
      subtraction: 1,
      multiplication: 2,
      division: 3,
    };
    return [...computeOperationSummary(state.attempts)].sort(
      (a, b) => order[a.operation] - order[b.operation]
    );
  }, [state.attempts]);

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

  const divisionStats = useMemo(() => {
    if (!profile) return {};
    return computeAllDivisionStats(filteredAttempts, {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: profile.settings.fluencyThresholdMs,
      includeGuided,
    });
  }, [filteredAttempts, includeGuided, profile]);

  const addSubThresholdMs =
    profile?.settings.addSubFluencyThresholdMs ?? DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS;
  const addSubBandFluencyMs = profile?.settings.addSubBandFluencyMs;

  const additionBandStats = useMemo(() => {
    if (!profile) return {};
    return computeOperationBandStats(filteredAttempts, 'addition', {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: addSubThresholdMs,
      bandFluencyMs: addSubBandFluencyMs,
      includeGuided,
    });
  }, [addSubBandFluencyMs, addSubThresholdMs, filteredAttempts, includeGuided, profile]);

  const subtractionBandStats = useMemo(() => {
    if (!profile) return {};
    return computeOperationBandStats(filteredAttempts, 'subtraction', {
      rollingWindowSize: profile.settings.rollingWindowSize,
      fluencyThresholdMs: addSubThresholdMs,
      bandFluencyMs: addSubBandFluencyMs,
      includeGuided,
    });
  }, [addSubBandFluencyMs, addSubThresholdMs, filteredAttempts, includeGuided, profile]);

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
          {/* Operations Overview Cards */}
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Operations Overview
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {opSummary.map((row) => {
                const meta = OP_META[row.operation];
                return (
                  <div
                    key={row.operation}
                    className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-4 text-left space-y-1.5"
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
                  </div>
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

          {/* Addition & Subtraction Status Legend */}
          <div className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-2.5 shadow-sm">
            <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Addition &amp; Subtraction Status Legend
            </div>
            <FactStateLegend
              mode="range"
              fluencyThresholdMs={addSubThresholdMs}
              bandFluencyMs={addSubBandFluencyMs}
            />
          </div>

          {/* Addition & Subtraction Framed Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(
              [
                {
                  op: 'addition' as const,
                  symbol: '+',
                  title: 'Addition',
                  subtitle: 'Range Bands · Up to 10,000',
                  summary: additionBandSummary,
                },
                {
                  op: 'subtraction' as const,
                  symbol: '−',
                  title: 'Subtraction',
                  subtitle: 'Range Bands · Up to 10,000',
                  summary: subtractionBandSummary,
                },
              ] as const
            ).map((sec) => (
              <section
                key={sec.op}
                className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4 shadow-sm"
              >
                {renderOpSectionHeader(
                  sec.symbol,
                  sec.title,
                  `${sec.subtitle} • ${sec.summary.practicedBandsCount}/${sec.summary.totalBandsCount} bands active`
                )}
                <div className="space-y-2">
                  {sec.summary.bands.map((b) => {
                    const cfg = FACT_STATE_PALETTE[b.state];
                    return (
                      <div
                        key={b.band}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5 text-xs"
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
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold shrink-0"
                          style={{
                            backgroundColor: cfg.bg,
                            color: cfg.text,
                            backgroundImage: cfg.hatched
                              ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.22) 4px, rgba(255,255,255,0.22) 8px)'
                              : undefined,
                          }}
                        >
                          <span>{cfg.symbol}</span>
                          <span>{cfg.label}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Multiplication & Division Status Legend */}
          <div className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-2.5 shadow-sm">
            <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Multiplication &amp; Division Status Legend
            </div>
            <FactStateLegend mode="grid" fluencyThresholdMs={profile.settings.fluencyThresholdMs} />
          </div>

          {/* Multiplication Framed Section */}
          <section className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 space-y-4 shadow-sm">
            {renderOpSectionHeader('×', 'Multiplication', 'Times Tables · 2×–12×')}
            <CoverageSummaryCard summary={coverage} />
            <DiagnosticHeatmap
              factStats={diagnosticStats}
              attempts={filteredAttempts}
              modeFilter={modeFilter}
            />
          </section>

          {/* Division Framed Section */}
          <section className="rounded-3xl bg-white/80 dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 space-y-4 shadow-sm">
            {renderOpSectionHeader('÷', 'Division', 'Division Facts · ÷2–÷12')}
            <CoverageSummaryCard summary={divisionCoverage} operation="division" />
            <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
              <div>
                <h3 className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                  ÷ Division Heatmap (÷1–÷12)
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Rows are divisors (÷1–÷12) and columns are quotients (=1–=12).
                </p>
              </div>

              <div className="overflow-x-auto overflow-y-hidden p-1.5 -m-1.5">
                <div className="min-w-[600px] p-1">
                  <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: '32px repeat(12, minmax(0, 1fr))' }}
                  >
                    <div />
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((col) => (
                      <div
                        key={col}
                        className="text-center text-xs font-black text-neutral-500 dark:text-neutral-400 pb-1"
                      >
                        ={col}
                      </div>
                    ))}
                    {Array.from({ length: 12 }, (_, r) => r + 1).map((row) => (
                      <React.Fragment key={row}>
                        <div className="flex items-center justify-center text-xs font-black text-neutral-500 dark:text-neutral-400">
                          ÷{row}
                        </div>
                        {Array.from({ length: 12 }, (_, c) => c + 1).map((col) => {
                          const key = makeOperationFactKey('division', row, col);
                          const stat = divisionStats[key];
                          const st = stat?.state ?? 'UNSEEN';
                          const cfg = FACT_STATE_PALETTE[st];
                          const label =
                            st === 'FLUENT' &&
                            stat?.rollingMedianLatencyMs !== null &&
                            stat?.rollingMedianLatencyMs !== undefined
                              ? `${(stat.rollingMedianLatencyMs / 1000).toFixed(1)}s`
                              : cfg.symbol;
                          return (
                            <div
                              key={key}
                              title={`${row * col} ÷ ${row} = ${col}: ${cfg.label}`}
                              className="h-10 rounded-lg flex items-center justify-center text-[11px] font-black"
                              style={{
                                backgroundColor: cfg.bg,
                                color: cfg.text,
                                backgroundImage: cfg.hatched
                                  ? 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.22) 4px, rgba(255,255,255,0.22) 8px)'
                                  : undefined,
                              }}
                            >
                              {label}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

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
