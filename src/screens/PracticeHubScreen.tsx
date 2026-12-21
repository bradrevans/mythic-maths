import React, { useMemo, useState } from 'react';
import { AdultGateModal } from '../components/common/AdultGateModal';
import { Button } from '../components/common/Button';
import {
  getQuestTimerBadge,
  getTemplateOperation,
  getTemplateOperationBadge,
  resolveTemplateConfig,
  STARTER_TEMPLATES,
} from '../data/starterTemplates';
import { MathOperation } from '../engine/types';
import { QuestCardStats, SavedQuestCard } from '../practice/SavedQuestCard';
import { useSanctuary } from '../state/SanctuaryContext';

const OPERATION_FILTER_TABS: Array<{
  id: 'all' | MathOperation;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'All', shortLabel: 'All' },
  { id: 'addition', label: '+ Addition', shortLabel: '+ Add' },
  { id: 'subtraction', label: '− Subtraction', shortLabel: '− Sub' },
  { id: 'multiplication', label: '× Multiplication', shortLabel: '× Mult' },
  { id: 'division', label: '÷ Division', shortLabel: '÷ Div' },
];

export const PracticeHubScreen: React.FC = () => {
  const { state, navigate, setParentUnlocked, startQuest } = useSanctuary();
  const [gateOpen, setGateOpen] = useState(false);
  const [operationFilter, setOperationFilter] = useState<'all' | MathOperation>('all');

  const profile = state.profile;

  const questStatsById = useMemo(() => {
    const sessionPresetFallback = new Map<string, string>();
    for (const att of state.attempts) {
      if (att.customPresetId && !sessionPresetFallback.has(att.sessionId)) {
        sessionPresetFallback.set(att.sessionId, att.customPresetId);
      }
    }

    const byPreset = new Map<
      string,
      {
        completions: number;
        bestRatio: number;
        bestScoreLabel: string | null;
        totalTimeMs: number;
        lastPlayedAt: number | null;
      }
    >();

    for (const s of state.sessions) {
      const pid = s.customPresetId ?? sessionPresetFallback.get(s.id);
      if (!pid) continue;
      const prev = byPreset.get(pid) ?? {
        completions: 0,
        bestRatio: -1,
        bestScoreLabel: null,
        totalTimeMs: 0,
        lastPlayedAt: null,
      };
      const ratio = s.totalQuestions > 0 ? s.correctCount / s.totalQuestions : 0;
      const scoreLabel =
        s.totalQuestions > 0 ? `${s.correctCount}/${s.totalQuestions}` : prev.bestScoreLabel;
      const isBetter = ratio > prev.bestRatio;
      const durationMs = Math.max(0, (s.endedAt || s.startedAt) - s.startedAt);
      const playedAt = s.endedAt || s.startedAt;
      byPreset.set(pid, {
        completions: prev.completions + 1,
        bestRatio: isBetter ? ratio : prev.bestRatio,
        bestScoreLabel: isBetter ? scoreLabel : prev.bestScoreLabel,
        totalTimeMs: prev.totalTimeMs + durationMs,
        lastPlayedAt: prev.lastPlayedAt ? Math.max(prev.lastPlayedAt, playedAt) : playedAt,
      });
    }

    const result: Record<string, QuestCardStats> = {};
    for (const [id, v] of byPreset.entries()) {
      result[id] = {
        completions: v.completions,
        bestScoreLabel: v.bestScoreLabel,
        totalTimeMs: v.totalTimeMs,
        lastPlayedAt: v.lastPlayedAt,
      };
    }
    return result;
  }, [state.attempts, state.sessions]);

  if (!profile) return null;

  const isLocked = profile.settings.lockCustomSetupBehindGate;
  const showTemplates = profile.settings.showTemplatesOnPracticeHub;

  const filteredPresets =
    operationFilter === 'all'
      ? profile.savedCustomPresets
      : profile.savedCustomPresets.filter(
          (p) => (p.config.operation ?? 'multiplication') === operationFilter
        );

  const filteredTemplates =
    operationFilter === 'all'
      ? STARTER_TEMPLATES
      : STARTER_TEMPLATES.filter((t) => getTemplateOperation(t) === operationFilter);

  const handleEditQuests = () => {
    if (isLocked) {
      setGateOpen(true);
    } else {
      navigate('custom_setup');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">Practice Hub</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Pick a maths game below to earn coins and stars for your companion!
          </p>
        </div>
        <Button variant="secondary" onClick={handleEditQuests}>
          Edit / Create Quests
        </Button>
      </div>

      {/* Operation Filter */}
      {(profile.savedCustomPresets.length > 0 || showTemplates) && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400 sm:w-20 shrink-0">
            Operation
          </span>
          <div className="grid grid-cols-5 gap-1 flex-1 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-200/75 dark:bg-neutral-900 p-1">
            {OPERATION_FILTER_TABS.map((op) => {
              const active = operationFilter === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOperationFilter(op.id)}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-500)', color: '#ffffff' }
                      : undefined
                  }
                  className={`rounded-lg px-1.5 py-1.5 text-[11px] font-black transition-colors truncate ${
                    active
                      ? 'shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                  title={op.label}
                >
                  <span className="hidden md:inline">{op.label}</span>
                  <span className="md:hidden">{op.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Saved Quests */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
          Saved Quests ({filteredPresets.length}
          {operationFilter !== 'all' ? ` of ${profile.savedCustomPresets.length}` : ''})
        </h2>

        {profile.savedCustomPresets.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300 max-w-md mx-auto">
              No maths sessions have been set up yet. A parent will need to tap below to choose or
              create the first practice session.
            </p>
            <Button onClick={handleEditQuests}>
              Parent: Set Up First Session
            </Button>
          </div>
        ) : filteredPresets.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">
              No saved quests for this operation yet.
            </p>
            <Button variant="secondary" size="sm" onClick={() => setOperationFilter('all')}>
              Show All Quests
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredPresets.map((preset) => (
              <SavedQuestCard
                key={preset.id}
                preset={preset}
                stats={questStatsById[preset.id]}
                onLaunch={(p) => startQuest(p.config, p.name, p.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Optional Starter Templates */}
      {showTemplates && (
        <section className="space-y-3 pt-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
            Starter Templates
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredTemplates.map((t) => {
              const opBadge = getTemplateOperationBadge(t);
              const timerBadge = getQuestTimerBadge(t.config);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    const resolved = resolveTemplateConfig(t, state.factStats);
                    startQuest(resolved, t.name);
                  }}
                  className="rounded-2xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-4 text-left hover:border-amber-400"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-neutral-900 dark:text-neutral-100">{t.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        title={opBadge.fullLabel}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${opBadge.className}`}
                      >
                        {opBadge.label}
                      </span>
                      <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                        {t.badge}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-end justify-between gap-2">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.subtitle}</p>
                    <span
                      title={timerBadge.title}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shrink-0 ${timerBadge.className}`}
                    >
                      {timerBadge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <AdultGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        purpose="Manage Quests"
        onUnlock={() => {
          setParentUnlocked(true);
          navigate('custom_setup');
        }}
      />
    </div>
  );
};
