import React, { useMemo, useState } from 'react';
import { buildEligiblePool } from '../../engine/customPicker';
import { clampLatency, computeMedian } from '../../engine/mastery';
import {
  AttemptRecord,
  CustomPracticeConfig,
  PracticeSession,
  SavedCustomPreset,
} from '../../engine/types';

interface QuestCompletionCardProps {
  presets: SavedCustomPreset[];
  sessions: PracticeSession[];
  attempts: AttemptRecord[];
}

interface QuestRunDetail {
  id: string;
  playedAt: number;
  correctCount: number;
  totalQuestions: number;
  durationMs: number;
  medianLatencyMs: number | null;
}

interface QuestSummaryRow {
  key: string;
  name: string;
  subtitle: string;
  isSaved: boolean;
  completions: number;
  totalCorrect: number;
  totalQuestions: number;
  avgAccuracy: number | null;
  medianLatencyMs: number | null;
  totalTimeMs: number;
  lastCompletedAt: number | null;
  runs: QuestRunDetail[];
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatConfigSubtitle(config?: CustomPracticeConfig): string {
  if (!config) return 'Custom practice';
  const factCount = buildEligiblePool(config).length;
  const limitLabel =
    config.sessionLimitType === 'questions'
      ? `${config.questionCount} questions`
      : config.sessionLimitType === 'duration_seconds'
      ? `${config.durationSeconds}s sprint`
      : 'Endless';
  const timerLabel =
    config.timerMode === 'none'
      ? 'Untimed'
      : config.timerMode === 'per_question_soft'
      ? `Soft ${config.perQuestionSeconds}s`
      : config.timerMode === 'per_question_hard'
      ? `Hard ${config.perQuestionSeconds}s`
      : `${config.durationSeconds}s Clock`;
  return `${factCount} ${factCount === 1 ? 'fact' : 'facts'} • ${limitLabel} • ${timerLabel}`;
}

export const QuestCompletionCard: React.FC<QuestCompletionCardProps> = ({
  presets,
  sessions,
  attempts,
}) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const rows = useMemo<QuestSummaryRow[]>(() => {
    const attemptsBySession = new Map<string, AttemptRecord[]>();
    const sessionPresetFallback = new Map<string, string>();
    for (const att of attempts) {
      if (!attemptsBySession.has(att.sessionId)) {
        attemptsBySession.set(att.sessionId, []);
      }
      attemptsBySession.get(att.sessionId)!.push(att);
      if (att.customPresetId && !sessionPresetFallback.has(att.sessionId)) {
        sessionPresetFallback.set(att.sessionId, att.customPresetId);
      }
    }

    const presetById = new Map(presets.map((p) => [p.id, p]));
    const grouped = new Map<
      string,
      {
        name: string;
        subtitle: string;
        isSaved: boolean;
        sessions: PracticeSession[];
      }
    >();

    for (const p of presets) {
      grouped.set(`preset:${p.id}`, {
        name: p.name,
        subtitle: formatConfigSubtitle(p.config),
        isSaved: true,
        sessions: [],
      });
    }

    for (const s of sessions) {
      const presetId = s.customPresetId ?? sessionPresetFallback.get(s.id);
      if (presetId && presetById.has(presetId)) {
        grouped.get(`preset:${presetId}`)!.sessions.push(s);
      } else {
        const label = s.questLabel?.trim() || 'Custom Quest';
        const key = presetId ? `deleted:${presetId}` : `label:${label}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            name: label,
            subtitle: formatConfigSubtitle(s.customConfigSnapshot),
            isSaved: false,
            sessions: [],
          });
        }
        grouped.get(key)!.sessions.push(s);
      }
    }

    const list: QuestSummaryRow[] = [];
    for (const [key, entry] of grouped.entries()) {
      const completions = entry.sessions.length;
      const totalQuestions = entry.sessions.reduce((acc, s) => acc + s.totalQuestions, 0);
      const totalCorrect = entry.sessions.reduce((acc, s) => acc + s.correctCount, 0);
      const avgAccuracy = totalQuestions > 0 ? totalCorrect / totalQuestions : null;
      const totalTimeMs = entry.sessions.reduce(
        (acc, s) => acc + Math.max(0, (s.endedAt || s.startedAt) - s.startedAt),
        0
      );
      const lastCompletedAt =
        completions > 0
          ? Math.max(...entry.sessions.map((s) => s.endedAt || s.startedAt))
          : null;

      const allLatencies: number[] = [];
      const runs: QuestRunDetail[] = entry.sessions
        .map((s) => {
          const sAttempts = attemptsBySession.get(s.id) ?? [];
          const runLatencies = sAttempts
            .filter((a) => !a.wasInterrupted)
            .map((a) => clampLatency(a.latencyMs));
          allLatencies.push(...runLatencies);
          return {
            id: s.id,
            playedAt: s.endedAt || s.startedAt,
            correctCount: s.correctCount,
            totalQuestions: s.totalQuestions,
            durationMs: Math.max(0, (s.endedAt || s.startedAt) - s.startedAt),
            medianLatencyMs: computeMedian(runLatencies),
          };
        })
        .sort((a, b) => b.playedAt - a.playedAt);

      list.push({
        key,
        name: entry.name,
        subtitle: entry.subtitle,
        isSaved: entry.isSaved,
        completions,
        totalCorrect,
        totalQuestions,
        avgAccuracy,
        medianLatencyMs: computeMedian(allLatencies),
        totalTimeMs,
        lastCompletedAt,
        runs,
      });
    }

    list.sort((a, b) => {
      if (b.completions !== a.completions) return b.completions - a.completions;
      return (b.lastCompletedAt ?? 0) - (a.lastCompletedAt ?? 0);
    });

    return list;
  }, [attempts, presets, sessions]);

  return (
    <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
            Quest Completions
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Detailed completion counts, accuracy, speed, and time spent per quest.
          </p>
        </div>
        <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-1 text-xs font-extrabold text-neutral-700 dark:text-neutral-200">
          {sessions.length} total {sessions.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          No quests have been created or completed yet.
        </p>
      ) : (
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {rows.map((row) => {
            const isExpanded = expandedKey === row.key;
            return (
              <div key={row.key} className="py-3.5 first:pt-0 last:pb-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-neutral-900 dark:text-neutral-100">
                        {row.name}
                      </span>
                      {!row.isSaved && (
                        <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                          Past / Removed
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {row.subtitle}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-right">
                    {row.completions > 0 && (
                      <>
                        <div>
                          <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                            {row.totalCorrect}/{row.totalQuestions}
                          </div>
                          <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                            correct
                          </div>
                        </div>
                        {row.avgAccuracy !== null && (
                          <div>
                            <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                              {Math.round(row.avgAccuracy * 100)}%
                            </div>
                            <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                              avg acc
                            </div>
                          </div>
                        )}
                        {row.medianLatencyMs !== null && (
                          <div>
                            <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                              {(row.medianLatencyMs / 1000).toFixed(2)}s
                            </div>
                            <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                              med speed
                            </div>
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                            {formatDuration(row.totalTimeMs)}
                          </div>
                          <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                            time spent
                          </div>
                        </div>
                        {row.lastCompletedAt !== null && (
                          <div className="hidden sm:block">
                            <div className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                              {new Date(row.lastCompletedAt).toLocaleDateString()}
                            </div>
                            <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                              last played
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <div className="flex items-center gap-2">
                      <span
                        style={
                          row.completions > 0
                            ? { backgroundColor: 'var(--accent-500)' }
                            : undefined
                        }
                        className={`inline-block rounded-full px-3 py-1 text-xs font-black ${
                          row.completions > 0
                            ? 'text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {row.completions} {row.completions === 1 ? 'time' : 'times'}
                      </span>
                      {row.completions > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedKey(isExpanded ? null : row.key)}
                          className="rounded-xl border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-[11px] font-bold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          {isExpanded ? 'Hide runs' : 'Runs'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && row.runs.length > 0 && (
                  <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 p-3 space-y-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Recent Runs ({row.runs.length})
                    </div>
                    <div className="space-y-1.5">
                      {row.runs.slice(0, 8).map((run) => {
                        const acc =
                          run.totalQuestions > 0
                            ? Math.round((run.correctCount / run.totalQuestions) * 100)
                            : null;
                        return (
                          <div
                            key={run.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs border-b last:border-b-0 border-neutral-200/70 dark:border-neutral-700/70 pb-1.5 last:pb-0"
                          >
                            <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                              {new Date(run.playedAt).toLocaleString(undefined, {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                            <div className="flex items-center gap-3 font-bold text-neutral-800 dark:text-neutral-200">
                              <span>
                                {run.correctCount}/{run.totalQuestions}
                                {acc !== null ? ` (${acc}%)` : ''}
                              </span>
                              {run.medianLatencyMs !== null && (
                                <span className="text-neutral-500 dark:text-neutral-400">
                                  {(run.medianLatencyMs / 1000).toFixed(2)}s med
                                </span>
                              )}
                              <span className="text-neutral-500 dark:text-neutral-400">
                                {formatDuration(run.durationMs)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
