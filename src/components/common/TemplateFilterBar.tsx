import React from 'react';
import { CurriculumStage, YEAR_GROUP_OPTIONS } from '../../data/starterTemplates';
import { MathOperation } from '../../engine/types';

interface TemplateFilterBarProps {
  selectedOperation: 'all' | MathOperation;
  onSelectOperation: (op: 'all' | MathOperation) => void;
  selectedStage: 'all' | CurriculumStage;
  onSelectStage: (stage: 'all' | CurriculumStage) => void;
}

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  shortLabel: string;
  title?: string;
}

const OPERATION_TABS: Array<SegmentedOption<'all' | MathOperation>> = [
  { id: 'all', label: 'All', shortLabel: 'All' },
  { id: 'addition', label: '+ Addition', shortLabel: '+ Add' },
  { id: 'subtraction', label: '− Subtraction', shortLabel: '− Sub' },
  { id: 'multiplication', label: '× Multiplication', shortLabel: '× Mult' },
  { id: 'division', label: '÷ Division', shortLabel: '÷ Div' },
];

const YEAR_SHORT_LABELS: Record<CurriculumStage, string> = {
  y1: 'R/Y1',
  y2: 'Y2',
  y3: 'Y3',
  y4: 'Y4',
  y5_6: 'Y5–6',
};

const YEAR_TABS: Array<SegmentedOption<'all' | CurriculumStage>> = [
  { id: 'all', label: 'All Years', shortLabel: 'All', title: 'All School Years' },
  ...YEAR_GROUP_OPTIONS.map((yg) => ({
    id: yg.id,
    label: yg.id === 'y1' ? 'Rec / Y1' : yg.label,
    shortLabel: YEAR_SHORT_LABELS[yg.id],
    title: `${yg.label} (${yg.ages})`,
  })),
];

function SegmentedFilterRow<T extends string>({
  label,
  options,
  selected,
  onSelect,
  gridColsClass,
}: {
  label: string;
  options: Array<SegmentedOption<T>>;
  selected: T;
  onSelect: (value: T) => void;
  gridColsClass: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
      <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400 sm:w-20 shrink-0">
        {label}
      </span>
      <div
        className={`grid ${gridColsClass} gap-1 flex-1 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-200/75 dark:bg-neutral-900 p-1`}
      >
        {options.map((opt) => {
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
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
              title={opt.title ?? opt.label}
            >
              <span className="hidden md:inline">{opt.label}</span>
              <span className="md:hidden">{opt.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Structured two-row filter bar for Starter Templates:
 * 1) Segmented Operation control (Addition, Subtraction, Multiplication, Division)
 * 2) Segmented School Year control (All Years, Reception/Year 1 through Year 5–6)
 */
export const TemplateFilterBar: React.FC<TemplateFilterBarProps> = ({
  selectedOperation,
  onSelectOperation,
  selectedStage,
  onSelectStage,
}) => {
  return (
    <div className="space-y-2 shrink-0">
      <SegmentedFilterRow
        label="Operation"
        options={OPERATION_TABS}
        selected={selectedOperation}
        onSelect={onSelectOperation}
        gridColsClass="grid-cols-5"
      />
      <SegmentedFilterRow
        label="School Year"
        options={YEAR_TABS}
        selected={selectedStage}
        onSelect={onSelectStage}
        gridColsClass="grid-cols-6"
      />
    </div>
  );
};
