import React, { useMemo } from 'react';
import { buildEligiblePool } from '../engine/customPicker';
import { makeFactKey } from '../engine/mastery';
import { SavedCustomPreset } from '../engine/types';

export interface QuestCardStats {
  completions: number;
  bestScoreLabel: string | null;
  totalTimeMs: number;
  lastPlayedAt: number | null;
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

function formatLastPlayed(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

interface SavedQuestCardProps {
  preset: SavedCustomPreset;
  stats?: QuestCardStats;
  onLaunch?: (preset: SavedCustomPreset) => void;
  actions?: React.ReactNode;
}

const GRID_NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const SavedQuestCard: React.FC<SavedQuestCardProps> = ({
  preset,
  stats,
  onLaunch,
  actions,
}) => {
  const { config } = preset;

  const enabledKeys = useMemo(() => {
    const pool = buildEligiblePool(config);
    return new Set(pool.map((f) => f.factKey));
  }, [config]);

  const limitLabel =
    config.sessionLimitType === 'questions'
      ? `${config.questionCount} questions`
      : config.sessionLimitType === 'duration_seconds'
      ? `${config.durationSeconds}s Sprint`
      : 'Endless';

  const timerLabel =
    config.timerMode === 'none'
      ? 'Untimed'
      : config.timerMode === 'per_question_soft'
      ? `Soft ${config.perQuestionSeconds}s`
      : config.timerMode === 'per_question_hard'
      ? `Hard ${config.perQuestionSeconds}s`
      : `${config.durationSeconds}s Clock`;

  const orderLabel =
    config.questionOrder === 'smart_mix'
      ? 'Smart Mix'
      : config.questionOrder === 'random'
      ? 'Random'
      : 'Sequential';

  const content = (
    <>
      {/* Left: Quest details + Play CTA or custom actions */}
      <div className="flex flex-col justify-between gap-3.5 min-w-0 flex-1">
        <div className="space-y-1">
          <span className="block text-xl font-black text-slate-800 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
            {preset.name}
          </span>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">
            {enabledKeys.size} {enabledKeys.size === 1 ? 'fact' : 'facts'}
          </p>
        </div>

        {/* Mode & Aid Details */}
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
            {limitLabel}
          </span>
          <span className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
            {timerLabel}
          </span>
          <span className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
            {orderLabel}
          </span>
          {config.showVisualHintBeforeAnswer && (
            <span className="rounded-lg bg-sky-100 dark:bg-sky-900/50 px-2.5 py-1 text-[11px] font-bold text-sky-800 dark:text-sky-200">
              Helper Dots
            </span>
          )}
          {config.allowRetryOnWrong && (
            <span className="rounded-lg bg-sky-100 dark:bg-sky-900/50 px-2.5 py-1 text-[11px] font-bold text-sky-800 dark:text-sky-200">
              Gentle Retry
            </span>
          )}
          {config.bountiesEnabled && (
            <span className="rounded-lg bg-amber-100 dark:bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200">
              2× Bounties
            </span>
          )}
        </div>

        {/* Positive celebration stats */}
        {stats && stats.completions > 0 && (
          <div className="flex flex-wrap gap-2">
            <span className="rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-3 py-1 text-xs font-bold text-neutral-700 dark:text-neutral-200">
              Completed {stats.completions} {stats.completions === 1 ? 'time' : 'times'}
            </span>
            <span className="rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-3 py-1 text-xs font-bold text-neutral-700 dark:text-neutral-200">
              Time spent: {formatDuration(stats.totalTimeMs)}
            </span>
            {stats.lastPlayedAt && (
              <span className="rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-3 py-1 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                Last played: {formatLastPlayed(stats.lastPlayedAt)}
              </span>
            )}
          </div>
        )}

        {actions ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>
        ) : (
          <div>
            <span
              style={{ backgroundColor: 'var(--accent-500)' }}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-black text-white shadow-xs group-hover:brightness-105"
            >
              Start Quest ▶
            </span>
          </div>
        )}
      </div>

      {/* Right: Square 12x12 Times Table Array */}
      <div
        className="inline-block max-w-full overflow-x-auto rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 p-2.5 shrink-0 self-start md:self-center"
        aria-label={`${enabledKeys.size} enabled multiplication facts`}
      >
        <div
          className="grid gap-[2px] w-max"
          style={{ gridTemplateColumns: '22px repeat(12, 14px)' }}
        >
          <div className="h-3.5" />
          {GRID_NUMS.map((c) => (
            <div
              key={`col-${c}`}
              className="h-3.5 w-3.5 flex items-center justify-center text-[8px] font-extrabold text-neutral-500 dark:text-neutral-400"
            >
              ×{c}
            </div>
          ))}
          {GRID_NUMS.map((r) => (
            <React.Fragment key={`row-${r}`}>
              <div className="h-3.5 pr-1 flex items-center justify-end text-[8px] font-extrabold text-neutral-500 dark:text-neutral-400">
                {r}×
              </div>
              {GRID_NUMS.map((c) => {
                const active = enabledKeys.has(makeFactKey(r, c));
                return (
                  <span
                    key={`${r}-${c}`}
                    title={`${r} × ${c}`}
                    style={active ? { backgroundColor: 'var(--accent-500)' } : undefined}
                    className={`h-3.5 w-3.5 rounded-[3px] ${
                      active ? '' : 'bg-neutral-200/80 dark:bg-neutral-700/80'
                    }`}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </>
  );

  if (actions) {
    return (
      <div className="w-full rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 text-left shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onLaunch?.(preset)}
      className="group w-full rounded-3xl bg-white dark:bg-neutral-900 border-2 border-amber-200 dark:border-neutral-700 p-5 text-left shadow-sm hover:border-emerald-400 hover:shadow-md active:scale-[0.99] transition-transform flex flex-col md:flex-row md:items-center justify-between gap-5"
    >
      {content}
    </button>
  );
};
