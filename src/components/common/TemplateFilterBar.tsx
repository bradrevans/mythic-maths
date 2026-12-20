import React from 'react';
import { CurriculumStage, YEAR_GROUP_OPTIONS } from '../../data/starterTemplates';
import { MathOperation } from '../../engine/types';

interface TemplateFilterBarProps {
  selectedOperation: 'all' | MathOperation;
  onSelectOperation: (op: 'all' | MathOperation) => void;
  selectedStage: 'all' | CurriculumStage;
  onSelectStage: (stage: 'all' | CurriculumStage) => void;
}

const OPERATION_TABS: Array<{ id: 'all' | MathOperation; label: string; shortLabel: string }> = [
  { id: 'all', label: 'All', shortLabel: 'All' },
  { id: 'addition', label: '+ Addition', shortLabel: '+ Add' },
  { id: 'subtraction', label: '− Subtraction', shortLabel: '− Sub' },
  { id: 'multiplication', label: '× Multiplication', shortLabel: '× Mult' },
  { id: 'division', label: '÷ Division', shortLabel: '÷ Div' },
];

/**
 * Structured two-row filter bar for Starter Templates:
 * 1) Segmented Operation control (Addition, Subtraction, Multiplication, Division)
 * 2) School Year filter pills (Reception/Year 1 through Year 5–6)
 */
export const TemplateFilterBar: React.FC<TemplateFilterBarProps> = ({
  selectedOperation,
  onSelectOperation,
  selectedStage,
  onSelectStage,
}) => {
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-800/40 p-2.5 space-y-2 shrink-0">
      {/* Row 1: Operation Segmented Control */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 sm:w-20 shrink-0">
          Operation
        </span>
        <div className="grid grid-cols-5 gap-1 flex-1 rounded-xl bg-neutral-200/75 dark:bg-neutral-900 p-1">
          {OPERATION_TABS.map((op) => {
            const active = selectedOperation === op.id;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => onSelectOperation(op.id)}
                style={
                  active
                    ? { backgroundColor: 'var(--accent-500)', color: '#ffffff' }
                    : undefined
                }
                className={`rounded-lg px-1.5 py-1.5 text-[11px] font-black transition-colors truncate ${
                  active
                    ? 'shadow-xs'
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

      {/* Row 2: School Year Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 sm:w-20 shrink-0">
          School Year
        </span>
        <div className="flex flex-wrap gap-1 flex-1">
          <button
            type="button"
            onClick={() => onSelectStage('all')}
            style={
              selectedStage === 'all'
                ? { borderColor: 'var(--accent-500)', color: 'var(--accent-600)' }
                : undefined
            }
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              selectedStage === 'all'
                ? 'bg-white dark:bg-neutral-900 font-black shadow-xs'
                : 'border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
            }`}
          >
            All Years
          </button>
          {YEAR_GROUP_OPTIONS.map((yg) => {
            const active = selectedStage === yg.id;
            return (
              <button
                key={yg.id}
                type="button"
                onClick={() => onSelectStage(yg.id)}
                title={`${yg.label} (${yg.ages})`}
                style={
                  active
                    ? { borderColor: 'var(--accent-500)', color: 'var(--accent-600)' }
                    : undefined
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? 'bg-white dark:bg-neutral-900 font-black shadow-xs'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
                }`}
              >
                {yg.id === 'y1' ? 'Rec / Y1' : yg.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
