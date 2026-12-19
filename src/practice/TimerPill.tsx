import React from 'react';
import { CustomTimerMode } from '../engine/types';

interface TimerPillProps {
  timerMode: CustomTimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  paused?: boolean;
}

export const TimerPill: React.FC<TimerPillProps> = ({
  timerMode,
  remainingSeconds,
  totalSeconds,
  paused = false,
}) => {
  if (timerMode === 'none') {
    return (
      <span className="inline-flex items-center rounded-full bg-teal-50 dark:bg-teal-900/40 border border-teal-200 dark:border-teal-700 px-3 py-1 text-xs font-bold text-teal-800 dark:text-teal-200">
        Untimed
      </span>
    );
  }

  if (timerMode === 'per_question_soft' || timerMode === 'per_question_hard') {
    return null;
  }

  const clampedRem = Math.max(0, remainingSeconds);
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (clampedRem / totalSeconds) * 100)) : 0;
  const isLow = clampedRem <= 5;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-extrabold transition-colors ${
        paused
          ? 'bg-slate-100 border-slate-300 text-slate-600'
          : isLow
          ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
          : 'bg-sky-50 border-sky-200 text-sky-800'
      }`}
    >
      <span>Sprint</span>
      <span className="tabular-nums">{Math.ceil(clampedRem)}s</span>
      <div className="h-2 w-12 overflow-hidden rounded-full bg-white/80 border border-slate-200">
        <div
          className={`h-full transition-all duration-200 ${
            isLow ? 'bg-rose-500' : 'bg-sky-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
