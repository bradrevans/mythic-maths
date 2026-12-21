import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { TemplateFilterBar } from '../components/common/TemplateFilterBar';
import {
  CurriculumStage,
  getQuestTimerBadge,
  getTemplateOperation,
  getTemplateOperationBadge,
  resolveTemplateConfig,
  sortTemplatesByCurriculum,
  STARTER_TEMPLATES,
  StarterTemplate,
  YEAR_GROUP_OPTIONS,
} from '../data/starterTemplates';
import { RANGE_BAND_META } from '../engine/analytics';
import {
  estimatePoolSize,
  isCountsTowardFluency,
  normalizeCustomConfig,
} from '../engine/customPicker';
import {
  AdditionMode,
  CustomPracticeConfig,
  MathOperation,
  NUMBER_RANGE_BANDS,
  QuestionFormat,
  SavedCustomPreset,
} from '../engine/types';
import {
  ColumnArithmeticView,
  getColumnCount,
} from '../practice/ColumnArithmeticView';
import { SavedQuestCard } from '../practice/SavedQuestCard';
import { VisualArrayHint } from '../practice/VisualArrayHint';
import { useSanctuary } from '../state/SanctuaryContext';

const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const QUESTION_COUNTS = [5, 10, 15, 20, 25, 30];
const DURATION_OPTIONS = [30, 60, 90, 120, 180];
const PER_Q_SECONDS = [4, 6, 8, 10, 15];

const BLANK_CUSTOM_CONFIG: CustomPracticeConfig = {
  operation: 'multiplication',
  selectedTables: [],
  maxSecondFactor: 10,
  selectedSecondFactors: [],
  minNumber: 1,
  maxNumber: 20,
  additionMode: 'any',
  multiplierScope: 'selected_as_first',
  sessionLimitType: 'questions',
  questionCount: 10,
  durationSeconds: 60,
  timerMode: 'none',
  perQuestionSeconds: 10,
  questionOrder: 'smart_mix',
  showVisualHintBeforeAnswer: false,
  showVisualHintOnWrong: true,
  allowRetryOnWrong: true,
  bountiesEnabled: true,
  autoSubmitOverride: null,
  showColumnHelpers: true,
  questionFormat: 'standard',
};

const accentBtnStyle = (active: boolean): React.CSSProperties | undefined =>
  active
    ? { backgroundColor: 'var(--accent-500)', borderColor: 'var(--accent-600)' }
    : undefined;

const accentBtnClass = (active: boolean) =>
  active
    ? 'text-white shadow-xs'
    : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400';

interface BufferedNumberInputProps {
  id: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
  className?: string;
}

const BufferedNumberInput: React.FC<BufferedNumberInputProps> = ({
  id,
  value,
  min,
  max,
  onCommit,
  className = '',
}) => {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(String(value));
    }
  }, [focused, value]);

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={text}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^\d]/g, '');
        setText(cleaned);
        if (cleaned !== '') {
          const n = Number(cleaned);
          if (n >= min && n <= max) {
            onCommit(n);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = text === '' ? min : Number(text);
        const clamped = Math.max(min, Math.min(max, Number.isFinite(parsed) ? parsed : min));
        setText(String(clamped));
        onCommit(clamped);
      }}
      className={className}
    />
  );
};

function parseBuilderStepFromPath(rawPathname: string): 'manage' | 'choose' | 'configure' {
  const pathname = rawPathname.replace(/\/+$/, '') || '/';
  if (pathname === '/quests/new' || pathname.startsWith('/quests/new/')) return 'choose';
  if (pathname === '/quests/builder' || pathname.startsWith('/quests/builder/')) return 'configure';
  return 'manage';
}

export const CustomPracticeSetupScreen: React.FC = () => {
  const { state, navigate, saveCustomPreset, deleteCustomPreset } = useSanctuary();
  const profile = state.profile;

  const [builderStep, setBuilderStep] = useState<'manage' | 'choose' | 'configure'>(() =>
    typeof window !== 'undefined' ? parseBuilderStepFromPath(window.location.pathname) : 'manage'
  );
  const [chooseMode, setChooseMode] = useState<'custom' | 'template'>('custom');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [operationFilter, setOperationFilter] = useState<'all' | MathOperation>('all');
  const [stageFilter, setStageFilter] = useState<'all' | CurriculumStage>('all');

  const [draftConfig, setDraftConfig] = useState<CustomPracticeConfig>(BLANK_CUSTOM_CONFIG);
  const [questName, setQuestName] = useState<string>('');
  const [editingPresetId, setEditingPresetId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = (e: PopStateEvent) => {
      const bStep = e.state?.builderStep;
      if (bStep === 'manage' || bStep === 'choose' || bStep === 'configure') {
        setBuilderStep(bStep);
      } else {
        setBuilderStep(parseBuilderStepFromPath(window.location.pathname));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const goBuilderStep = (next: 'manage' | 'choose' | 'configure') => {
    if (typeof window !== 'undefined') {
      const path =
        next === 'manage'
          ? '/quests'
          : next === 'choose'
          ? '/quests/new'
          : '/quests/builder';
      window.history.pushState(
        { screen: 'custom_setup', shopOpen: false, builderStep: next },
        '',
        path
      );
    }
    setBuilderStep(next);
  };

  const activeOperation: MathOperation = draftConfig.operation ?? 'multiplication';
  const isGridOperation =
    activeOperation === 'multiplication' || activeOperation === 'division';

  const hasValidFactors = isGridOperation
    ? draftConfig.selectedTables.length > 0 &&
      (draftConfig.selectedSecondFactors?.length ?? 0) > 0
    : (draftConfig.maxNumber ?? 20) >= 2 &&
      (draftConfig.minNumber ?? 0) <= (draftConfig.maxNumber ?? 20);

  const normalized = useMemo(() => normalizeCustomConfig(draftConfig), [draftConfig]);
  const poolSize = useMemo(
    () => (hasValidFactors ? estimatePoolSize(normalized) : 0),
    [hasValidFactors, normalized]
  );
  const countsTowardFluency = useMemo(
    () => isCountsTowardFluency(normalized),
    [normalized]
  );

  if (!profile) return null;

  const activeSecondFactors = draftConfig.selectedSecondFactors ?? [];

  const toggleTable = (table: number) => {
    setDraftConfig((prev) => {
      const exists = prev.selectedTables.includes(table);
      const next = exists
        ? prev.selectedTables.filter((t) => t !== table)
        : [...prev.selectedTables, table].sort((a, b) => a - b);
      return { ...prev, selectedTables: next };
    });
  };

  const toggleSecondFactor = (factor: number) => {
    setDraftConfig((prev) => {
      const current = prev.selectedSecondFactors ?? [];
      const exists = current.includes(factor);
      const next = exists
        ? current.filter((f) => f !== factor)
        : [...current, factor].sort((a, b) => a - b);
      return {
        ...prev,
        selectedSecondFactors: next,
        maxSecondFactor: next.length > 0 ? Math.max(...next) : 10,
      };
    });
  };

  const updateConfig = (patch: Partial<CustomPracticeConfig>) => {
    setDraftConfig((prev) => {
      const merged = { ...prev, ...patch };
      let timerMode = merged.timerMode;
      if (merged.sessionLimitType === 'duration_seconds') {
        timerMode = 'global_countdown';
      } else if (timerMode === 'global_countdown') {
        timerMode = 'none';
      }
      const bountiesEnabled =
        merged.questionOrder === 'sequential' || merged.showVisualHintBeforeAnswer
          ? false
          : true;
      return { ...merged, timerMode, bountiesEnabled };
    });
  };

  const startFreshCustom = () => {
    setDraftConfig({ ...BLANK_CUSTOM_CONFIG, selectedTables: [], selectedSecondFactors: [] });
    setQuestName('');
    setEditingPresetId(undefined);
    goBuilderStep('configure');
  };

  const customiseFromTemplate = (t: StarterTemplate) => {
    const resolved = resolveTemplateConfig(t, state.factStats);
    const secondFactors =
      resolved.selectedSecondFactors ??
      Array.from({ length: resolved.maxSecondFactor }, (_, i) => i + 1);
    setDraftConfig({ ...resolved, selectedSecondFactors: secondFactors });
    setQuestName(t.name);
    setEditingPresetId(undefined);
    goBuilderStep('configure');
  };

  const handleEditPreset = (preset: SavedCustomPreset) => {
    const secondFactors =
      preset.config.selectedSecondFactors ??
      Array.from({ length: preset.config.maxSecondFactor }, (_, i) => i + 1);
    setDraftConfig({ ...preset.config, selectedSecondFactors: secondFactors });
    setQuestName(preset.name);
    setEditingPresetId(preset.id);
    goBuilderStep('configure');
  };

  const handleSaveAndReturn = async () => {
    if (!hasValidFactors) return;
    await saveCustomPreset(questName.trim() || 'Custom Quest', normalized, editingPresetId);
    navigate('practice');
  };

  const pageTitle =
    builderStep === 'manage'
      ? 'Manage Quests'
      : builderStep === 'choose'
      ? 'Create New Quest'
      : editingPresetId
      ? 'Edit Quest'
      : 'Custom Quest Builder';

  const pageSubtitle =
    builderStep === 'manage'
      ? 'Edit or delete saved maths sessions, or create a new one for your child.'
      : builderStep === 'choose'
      ? 'Choose a ready-made template or create a custom maths session for your child.'
      : 'Configure tables, timers, and visual scaffolding for your child.';

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100">
            {pageTitle}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">{pageSubtitle}</p>
        </div>
        <div className="flex gap-2">
          {builderStep === 'choose' && (
            <Button variant="secondary" onClick={() => setBuilderStep('manage')}>
              ← Manage Quests
            </Button>
          )}
          {builderStep === 'configure' && (
            <Button
              variant="secondary"
              onClick={() => setBuilderStep(editingPresetId ? 'manage' : 'choose')}
            >
              ← Back
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate('practice')}>
            Back to Hub
          </Button>
        </div>
      </div>

      {builderStep === 'manage' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5">
            <div>
              <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                Saved Quests ({profile.savedCustomPresets.length})
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                These appear on the Practice Hub for your child to play.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => {
                setSelectedTemplateIds([]);
                setChooseMode('custom');
                goBuilderStep('choose');
              }}
            >
              + Create New Quest
            </Button>
          </div>

          {profile.savedCustomPresets.length > 0 && (
            <div className="grid grid-cols-1 gap-3">
              {profile.savedCustomPresets.map((p) => (
                <SavedQuestCard
                  key={p.id}
                  preset={p}
                  actions={
                    <>
                      <Button size="sm" variant="secondary" onClick={() => handleEditPreset(p)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => void deleteCustomPreset(p.id)}
                        aria-label={`Delete ${p.name}`}
                      >
                        Delete
                      </Button>
                    </>
                  }
                />
              ))}
            </div>
          )}
        </div>
      ) : builderStep === 'choose' ? (
        <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 sm:p-6 space-y-4">
          {/* Isolated choice: Create Custom vs Starter Templates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setChooseMode('custom')}
              style={chooseMode === 'custom' ? { borderColor: 'var(--accent-500)' } : undefined}
              className={`rounded-2xl border-2 p-4 text-left ${
                chooseMode === 'custom'
                  ? 'bg-neutral-50 dark:bg-neutral-800 shadow-sm'
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-neutral-400'
              }`}
            >
              <div className="text-base font-black text-neutral-900 dark:text-neutral-100">
                Option 1: Create Custom Quest
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Start with a blank slate and choose tables, timers, order, and visual aids.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setChooseMode('template')}
              style={chooseMode === 'template' ? { borderColor: 'var(--accent-500)' } : undefined}
              className={`rounded-2xl border-2 p-4 text-left ${
                chooseMode === 'template'
                  ? 'bg-neutral-50 dark:bg-neutral-800 shadow-sm'
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-neutral-400'
              }`}
            >
              <div className="text-base font-black text-neutral-900 dark:text-neutral-100">
                Option 2: Use a Starter Template
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Browse curriculum-aligned sessions by school year, save one or more, or customise first.
              </div>
            </button>
          </div>

          {chooseMode === 'custom' ? (
            <div className="h-[580px] rounded-2xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-800/40 p-6 flex flex-col items-center justify-center text-center gap-5">
              <div className="space-y-2 max-w-md">
                <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                  Build Custom from Scratch
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
                  Choose exact first &amp; second multipliers (1×–12×), question count or timed sprint,
                  per-question timer mode, question order, and visual dot helpers.
                </p>
              </div>
              <Button variant="primary" size="lg" onClick={startFreshCustom}>
                Create Custom Quest →
              </Button>
            </div>
          ) : (
            (() => {
              const activeStageInfo =
                stageFilter === 'all'
                  ? null
                  : YEAR_GROUP_OPTIONS.find((y) => y.id === stageFilter) ?? null;
              const displayedTemplates = sortTemplatesByCurriculum(
                STARTER_TEMPLATES.filter((t) => {
                  if (operationFilter !== 'all' && getTemplateOperation(t) !== operationFilter) {
                    return false;
                  }
                  if (stageFilter !== 'all' && t.stage !== stageFilter) return false;
                  return true;
                })
              );
              const singlePicked =
                selectedTemplateIds.length === 1
                  ? STARTER_TEMPLATES.find((t) => t.id === selectedTemplateIds[0]) ?? null
                  : null;
              const savedNames = new Set(
                profile.savedCustomPresets.map((p) => p.name.trim().toLowerCase())
              );
              const hasAlreadyAddedSelected = selectedTemplateIds.some((id) => {
                const tmpl = STARTER_TEMPLATES.find((t) => t.id === id);
                return tmpl ? savedNames.has(tmpl.name.trim().toLowerCase()) : false;
              });
              const toggleTemplate = (id: string) => {
                setSelectedTemplateIds((prev) =>
                  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                );
              };

              return (
                <div className="h-[580px] flex flex-col justify-between gap-3 pt-1">
                  <div className="space-y-2.5 min-h-0 flex-1 flex flex-col">
                    <TemplateFilterBar
                      selectedOperation={operationFilter}
                      onSelectOperation={setOperationFilter}
                      selectedStage={stageFilter}
                      onSelectStage={setStageFilter}
                    />

                    {/* Fixed-height curriculum guidance box */}
                    <div className="h-[60px] shrink-0 flex items-center rounded-2xl bg-amber-50 dark:bg-neutral-800/80 border border-amber-200 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-100 overflow-y-auto">
                      {activeStageInfo
                        ? activeStageInfo.guidance
                        : 'Showing all templates across Reception / Year 1 through Year 6. Pick a school year above for curriculum guidance.'}
                    </div>

                    {/* Scrollable 2-column template grid */}
                    <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {displayedTemplates.map((t) => {
                          const active = selectedTemplateIds.includes(t.id);
                          const alreadyAdded = savedNames.has(t.name.trim().toLowerCase());
                          const opBadge = getTemplateOperationBadge(t);
                          const timerBadge = getQuestTimerBadge(t.config);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => toggleTemplate(t.id)}
                              className={`rounded-2xl border-2 p-3 text-left ${
                                active
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 shadow-sm'
                                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-amber-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-black text-sm text-neutral-900 dark:text-neutral-100">
                                  {active ? '✓ ' : ''}
                                  {t.name}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {alreadyAdded && (
                                    <span className="rounded-full bg-sky-100 dark:bg-sky-900/50 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:text-sky-200">
                                      Already Added
                                    </span>
                                  )}
                                  <span
                                    title={opBadge.fullLabel}
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${opBadge.className}`}
                                  >
                                    {opBadge.label}
                                  </span>
                                  <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                                    {t.badge}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1.5 flex items-end justify-between gap-2">
                                <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                                  {t.subtitle}
                                </p>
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
                    </div>
                  </div>

                  {/* Selected counter + Save / Customise actions */}
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 px-3.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-extrabold text-neutral-700 dark:text-neutral-200">
                        Selected Sessions: {selectedTemplateIds.length}
                      </span>
                      {selectedTemplateIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedTemplateIds([])}
                          className="font-bold text-neutral-500 dark:text-neutral-400 underline hover:text-neutral-800 dark:hover:text-neutral-100"
                        >
                          Clear all
                        </button>
                      )}
                      {hasAlreadyAddedSelected && (
                        <span className="font-bold text-rose-600 dark:text-rose-400">
                          {singlePicked
                            ? 'Already added — click Customise First to save under a new name.'
                            : 'Already-added templates cannot be saved again.'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {singlePicked && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => customiseFromTemplate(singlePicked)}
                        >
                          Customise First
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={selectedTemplateIds.length === 0 || hasAlreadyAddedSelected}
                        onClick={async () => {
                          for (const id of selectedTemplateIds) {
                            const tmpl = STARTER_TEMPLATES.find((t) => t.id === id);
                            if (tmpl) {
                              const resolved = resolveTemplateConfig(tmpl, state.factStats);
                              await saveCustomPreset(tmpl.name, resolved);
                            }
                          }
                          navigate('practice');
                        }}
                      >
                        {selectedTemplateIds.length > 1
                          ? `Save ${selectedTemplateIds.length} Sessions`
                          : 'Save'}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      ) : (
        /* Step 2: Configure Custom Quest */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            {/* 1. Operation, Tables & Range */}
            <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
              <div>
                <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                  1. Operation &amp; Range
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Choose which maths operation this quest practises, then set the tables or number range.
                </p>
              </div>

              {/* Operation Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'multiplication', symbol: '×', label: 'Multiplication' },
                    { id: 'division', symbol: '÷', label: 'Division' },
                    { id: 'addition', symbol: '+', label: 'Addition' },
                    { id: 'subtraction', symbol: '−', label: 'Subtraction' },
                  ] as const
                ).map((op) => {
                  const active = activeOperation === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => {
                        if (op.id === 'addition' || op.id === 'subtraction') {
                          updateConfig({
                            operation: op.id,
                            maxNumber: draftConfig.maxNumber ?? 20,
                            minNumber: draftConfig.minNumber ?? 1,
                            additionMode:
                              op.id === 'subtraction' &&
                              draftConfig.additionMode === 'bonds'
                                ? 'any'
                                : draftConfig.additionMode ?? 'any',
                          });
                        } else {
                          updateConfig({
                            operation: op.id,
                            multiplierScope:
                              op.id === 'division'
                                ? 'selected_as_first'
                                : draftConfig.multiplierScope,
                          });
                        }
                      }}
                      style={accentBtnStyle(active)}
                      className={`min-h-[48px] rounded-2xl font-black text-xs sm:text-sm border-2 px-2 flex items-center justify-center gap-1.5 ${accentBtnClass(
                        active
                      )}`}
                    >
                      <span className="text-base">{op.symbol}</span>
                      <span>{op.label}</span>
                    </button>
                  );
                })}
              </div>

              {isGridOperation ? (
                <>
                  {/* Curriculum Table Presets by School Year */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                      Curriculum Tables (By School Year)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          {
                            id: 'y2',
                            label: activeOperation === 'division' ? '÷2, 5, 10' : '2×, 5×, 10×',
                            yearLabel: 'Year 2',
                            tables: [2, 5, 10],
                            secondFactors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                          },
                          {
                            id: 'y3_focus',
                            label: activeOperation === 'division' ? '÷3, 4, 8' : '3×, 4×, 8×',
                            yearLabel: 'Year 3 Focus',
                            tables: [3, 4, 8],
                            secondFactors: [...ALL_TABLES],
                          },
                          {
                            id: 'y3_all',
                            label:
                              activeOperation === 'division' ? '÷2–5, 8, 10' : '2–5×, 8×, 10×',
                            yearLabel: 'Year 3 All',
                            tables: [2, 3, 4, 5, 8, 10],
                            secondFactors: [...ALL_TABLES],
                          },
                          {
                            id: 'y4_6',
                            label: activeOperation === 'division' ? 'All ÷1–12' : 'All 1×–12×',
                            yearLabel: 'Year 4–6',
                            tables: [...ALL_TABLES],
                            secondFactors: [...ALL_TABLES],
                          },
                        ] as const
                      ).map((preset) => {
                        const sortedSelected = [...draftConfig.selectedTables].sort((a, b) => a - b);
                        const sortedSecond = [...activeSecondFactors].sort((a, b) => a - b);
                        const active =
                          sortedSelected.length === preset.tables.length &&
                          preset.tables.every((t, idx) => sortedSelected[idx] === t) &&
                          sortedSecond.length === preset.secondFactors.length &&
                          preset.secondFactors.every((f, idx) => sortedSecond[idx] === f);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                selectedTables: [...preset.tables],
                                selectedSecondFactors: [...preset.secondFactors],
                                maxSecondFactor:
                                  preset.secondFactors[preset.secondFactors.length - 1],
                              })
                            }
                            style={accentBtnStyle(active)}
                            className={`min-h-[48px] rounded-2xl border-2 px-2 py-1.5 text-center ${accentBtnClass(
                              active
                            )}`}
                          >
                            <div className="text-[11px] sm:text-xs font-black whitespace-nowrap">
                              {preset.label}
                            </div>
                            <div
                              className={`text-[10px] font-semibold whitespace-nowrap ${
                                active ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                              }`}
                            >
                              {preset.yearLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                        {activeOperation === 'division'
                          ? 'First Choice (Divisors ÷)'
                          : 'First Number (Times Tables)'}
                      </div>
                      <div className="flex gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => updateConfig({ selectedTables: [...ALL_TABLES] })}
                          className="text-neutral-600 dark:text-neutral-300 hover:underline"
                        >
                          Select All
                        </button>
                        <span className="text-neutral-400">·</span>
                        <button
                          type="button"
                          onClick={() => updateConfig({ selectedTables: [] })}
                          className="text-neutral-600 dark:text-neutral-300 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {ALL_TABLES.map((t) => {
                        const active = draftConfig.selectedTables.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => toggleTable(t)}
                            style={accentBtnStyle(active)}
                            className={`min-h-[48px] rounded-2xl font-black text-sm border-2 ${accentBtnClass(
                              active
                            )}`}
                          >
                            {activeOperation === 'division' ? `÷${t}` : `${t}×`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                        {activeOperation === 'division'
                          ? 'Quotients (Answers 1–12)'
                          : 'Second Number (Multipliers)'}
                      </div>
                      <div className="flex gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({
                              selectedSecondFactors: [...ALL_TABLES],
                              maxSecondFactor: 12,
                            })
                          }
                          className="text-neutral-600 dark:text-neutral-300 hover:underline"
                        >
                          Select All
                        </button>
                        <span className="text-neutral-400">·</span>
                        <button
                          type="button"
                          onClick={() => updateConfig({ selectedSecondFactors: [] })}
                          className="text-neutral-600 dark:text-neutral-300 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {ALL_TABLES.map((f) => {
                        const active = activeSecondFactors.includes(f);
                        return (
                          <button
                            key={f}
                            type="button"
                            onClick={() => toggleSecondFactor(f)}
                            style={accentBtnStyle(active)}
                            className={`min-h-[48px] rounded-2xl font-black text-sm border-2 ${accentBtnClass(
                              active
                            )}`}
                          >
                            {activeOperation === 'division' ? `=${f}` : `×${f}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeOperation === 'multiplication' && (
                    <div className="pt-1">
                      <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400 mb-2">
                        Direction Scope
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateConfig({ multiplierScope: 'selected_as_first' })}
                          style={accentBtnStyle(draftConfig.multiplierScope === 'selected_as_first')}
                          className={`min-h-[44px] flex-1 rounded-xl font-bold text-xs px-2 border-2 ${accentBtnClass(
                            draftConfig.multiplierScope === 'selected_as_first'
                          )}`}
                        >
                          Selected First (2×4)
                        </button>
                        <button
                          type="button"
                          onClick={() => updateConfig({ multiplierScope: 'both_directions' })}
                          style={accentBtnStyle(draftConfig.multiplierScope === 'both_directions')}
                          className={`min-h-[44px] flex-1 rounded-xl font-bold text-xs px-2 border-2 ${accentBtnClass(
                            draftConfig.multiplierScope === 'both_directions'
                          )}`}
                        >
                          Both Ways (2×4 &amp; 4×2)
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  {/* Curriculum Range Tier Pills */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                      Curriculum Range (Up to 10,000)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {NUMBER_RANGE_BANDS.map((bandMax) => {
                        const active = (draftConfig.maxNumber ?? 20) === bandMax;
                        const bandMeta = RANGE_BAND_META[bandMax];
                        return (
                          <button
                            key={bandMax}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                maxNumber: bandMax,
                                minNumber:
                                  bandMax <= 20 ? 1 : bandMax <= 100 ? 1 : bandMax <= 1000 ? 10 : 100,
                              })
                            }
                            style={accentBtnStyle(active)}
                            className={`min-h-[48px] rounded-2xl border-2 px-1 py-1.5 text-center ${accentBtnClass(
                              active
                            )}`}
                          >
                            <div className="text-[11px] font-black whitespace-nowrap">
                              {bandMeta.label}
                            </div>
                            <div
                              className={`text-[10px] font-semibold whitespace-nowrap ${
                                active ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                              }`}
                            >
                              {bandMeta.yearLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Min / Max */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2.5">
                      <div>
                        <label
                          htmlFor="custom-min-number"
                          className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200"
                        >
                          Minimum Number
                        </label>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Lowest value (0–9,999)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease minimum number"
                          onClick={() =>
                            updateConfig({
                              minNumber: Math.max(0, (draftConfig.minNumber ?? 0) - 1),
                            })
                          }
                          className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          -
                        </button>
                        <BufferedNumberInput
                          id="custom-min-number"
                          min={0}
                          max={Math.max(0, (draftConfig.maxNumber ?? 20) - 1)}
                          value={draftConfig.minNumber ?? 0}
                          onCommit={(v) => updateConfig({ minNumber: v })}
                          className="no-spinner w-20 h-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 text-center text-sm font-black text-neutral-900 dark:text-neutral-100"
                        />
                        <button
                          type="button"
                          aria-label="Increase minimum number"
                          onClick={() =>
                            updateConfig({
                              minNumber: Math.min(
                                Math.max(0, (draftConfig.maxNumber ?? 20) - 1),
                                (draftConfig.minNumber ?? 0) + 1
                              ),
                            })
                          }
                          className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2.5">
                      <div>
                        <label
                          htmlFor="custom-max-number"
                          className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200"
                        >
                          Maximum Number
                        </label>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Highest value (2–10,000)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease maximum number"
                          onClick={() =>
                            updateConfig({
                              maxNumber: Math.max(2, (draftConfig.maxNumber ?? 20) - 1),
                            })
                          }
                          className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          -
                        </button>
                        <BufferedNumberInput
                          id="custom-max-number"
                          min={2}
                          max={10000}
                          value={draftConfig.maxNumber ?? 20}
                          onCommit={(v) => updateConfig({ maxNumber: v })}
                          className="no-spinner w-20 h-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 text-center text-sm font-black text-neutral-900 dark:text-neutral-100"
                        />
                        <button
                          type="button"
                          aria-label="Increase maximum number"
                          onClick={() =>
                            updateConfig({
                              maxNumber: Math.min(10000, (draftConfig.maxNumber ?? 20) + 1),
                            })
                          }
                          className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Addition / Subtraction Question Mode */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                      Question Focus
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: 'any' as AdditionMode,
                            label: 'All Combinations',
                            desc:
                              activeOperation === 'addition'
                                ? 'Sums up to max number'
                                : 'Differences within range',
                          },
                          {
                            id: 'mental_tens' as AdditionMode,
                            label: 'Mental 1s & 10s',
                            desc: 'Add/subtract 1s or multiples of 10',
                          },
                          ...(activeOperation === 'addition'
                            ? [
                                {
                                  id: 'bonds' as AdditionMode,
                                  label: `Number Bonds to ${draftConfig.maxNumber ?? 20}`,
                                  desc: 'Exact pairs that sum to max',
                                },
                              ]
                            : []),
                        ] as const
                      ).map((mode) => {
                        const active = (draftConfig.additionMode ?? 'any') === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                additionMode: mode.id,
                                ...(mode.id === 'bonds' ? { questionFormat: 'missing_number' } : {}),
                              })
                            }
                            style={accentBtnStyle(active)}
                            className={`rounded-2xl border-2 p-3 text-left ${accentBtnClass(active)}`}
                          >
                            <div className="text-xs font-black">{mode.label}</div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                active ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                              }`}
                            >
                              {mode.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Question Style: Standard vs Missing Number vs Mixed (all operations) */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70">
                <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Question Style
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'standard' as QuestionFormat,
                        label: 'Standard',
                        desc:
                          activeOperation === 'division'
                            ? '12 ÷ 3 = ?'
                            : activeOperation === 'addition'
                            ? '3 + 4 = ?'
                            : activeOperation === 'subtraction'
                            ? '7 − 3 = ?'
                            : '3 × 4 = ?',
                      },
                      {
                        id: 'missing_number' as QuestionFormat,
                        label: 'Missing Number',
                        desc:
                          activeOperation === 'division'
                            ? '? ÷ 3 = 4 or 12 ÷ ? = 4'
                            : activeOperation === 'addition'
                            ? '3 + ? = 10 or ? + 7 = 10'
                            : activeOperation === 'subtraction'
                            ? '7 − ? = 4 or ? − 3 = 4'
                            : '3 × ? = 12 or ? × 4 = 12',
                      },
                      {
                        id: 'mixed' as QuestionFormat,
                        label: 'Mixed',
                        desc: 'Mix of standard & missing number',
                      },
                    ] as const
                  ).map((fmt) => {
                    const effectiveFormat: QuestionFormat =
                      draftConfig.questionFormat ??
                      (draftConfig.additionMode === 'bonds' ? 'missing_number' : 'standard');
                    const active = effectiveFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => updateConfig({ questionFormat: fmt.id })}
                        style={accentBtnStyle(active)}
                        className={`rounded-2xl border-2 p-3 text-left ${accentBtnClass(active)}`}
                      >
                        <div className="text-xs font-black">{fmt.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {fmt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 2. Session Length & Timer */}
            <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
              <div>
                <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                  2. Session Length &amp; Timer
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Choose how the session ends (number of questions, timed sprint, or endless) and whether each question has a countdown.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'questions', label: 'Question Count' },
                    { id: 'duration_seconds', label: 'Timed Sprint' },
                    { id: 'endless', label: 'Endless' },
                  ] as const
                ).map((opt) => {
                  const active = draftConfig.sessionLimitType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateConfig({ sessionLimitType: opt.id })}
                      style={accentBtnStyle(active)}
                      className={`min-h-[44px] px-4 rounded-xl font-bold text-sm border-2 ${accentBtnClass(active)}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {draftConfig.sessionLimitType === 'questions' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {QUESTION_COUNTS.map((cnt) => {
                      const active = draftConfig.questionCount === cnt;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => updateConfig({ questionCount: cnt })}
                          style={accentBtnStyle(active)}
                          className={`min-h-[44px] rounded-xl font-bold text-sm border-2 ${accentBtnClass(active)}`}
                        >
                          {cnt}
                        </button>
                      );
                    })}
                  </div>
                  <div
                    style={
                      !QUESTION_COUNTS.includes(draftConfig.questionCount)
                        ? { borderColor: 'var(--accent-500)' }
                        : undefined
                    }
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2.5"
                  >
                    <div>
                      <label
                        htmlFor="custom-q-count"
                        className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200"
                      >
                        Custom Question Count
                      </label>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Pick any amount from 1 to 100
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease question count"
                        onClick={() =>
                          updateConfig({ questionCount: Math.max(1, draftConfig.questionCount - 1) })
                        }
                        className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        -
                      </button>
                      <BufferedNumberInput
                        id="custom-q-count"
                        min={1}
                        max={100}
                        value={draftConfig.questionCount}
                        onCommit={(val) => updateConfig({ questionCount: val })}
                        className="no-spinner w-16 h-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 text-center text-sm font-black text-neutral-900 dark:text-neutral-100"
                      />
                      <button
                        type="button"
                        aria-label="Increase question count"
                        onClick={() =>
                          updateConfig({ questionCount: Math.min(100, draftConfig.questionCount + 1) })
                        }
                        className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {draftConfig.sessionLimitType === 'duration_seconds' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {DURATION_OPTIONS.map((sec) => {
                      const active = draftConfig.durationSeconds === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateConfig({ durationSeconds: sec })}
                          style={accentBtnStyle(active)}
                          className={`min-h-[44px] rounded-xl font-bold text-sm border-2 ${accentBtnClass(active)}`}
                        >
                          {sec}s
                        </button>
                      );
                    })}
                  </div>
                  <div
                    style={
                      !DURATION_OPTIONS.includes(draftConfig.durationSeconds)
                        ? { borderColor: 'var(--accent-500)' }
                        : undefined
                    }
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2.5"
                  >
                    <div>
                      <label
                        htmlFor="custom-duration-sec"
                        className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200"
                      >
                        Custom Sprint Duration
                      </label>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Pick any length from 10 to 600 seconds
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease sprint duration"
                        onClick={() =>
                          updateConfig({
                            durationSeconds: Math.max(10, draftConfig.durationSeconds - 5),
                          })
                        }
                        className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        -
                      </button>
                      <div className="flex items-center gap-1">
                        <input
                          id="custom-duration-sec"
                          type="number"
                          min={10}
                          max={600}
                          value={draftConfig.durationSeconds}
                          onChange={(e) => {
                            const val = Math.max(10, Math.min(600, Number(e.target.value) || 10));
                            updateConfig({ durationSeconds: val });
                          }}
                          className="no-spinner w-16 h-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 text-center text-sm font-black text-neutral-900 dark:text-neutral-100"
                        />
                        <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                          s
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Increase sprint duration"
                        onClick={() =>
                          updateConfig({
                            durationSeconds: Math.min(600, draftConfig.durationSeconds + 5),
                          })
                        }
                        className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {draftConfig.sessionLimitType !== 'duration_seconds' && (
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                    Per-Question Timer
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'none', label: 'Untimed' },
                        { id: 'per_question_soft', label: 'Soft Visual Ring' },
                        { id: 'per_question_hard', label: 'Hard Countdown' },
                      ] as const
                    ).map((tm) => {
                      const active = draftConfig.timerMode === tm.id;
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => updateConfig({ timerMode: tm.id })}
                          style={accentBtnStyle(active)}
                          className={`min-h-[44px] px-3.5 rounded-xl font-bold text-sm border-2 ${accentBtnClass(active)}`}
                        >
                          {tm.label}
                        </button>
                      );
                    })}
                  </div>
                  {draftConfig.timerMode === 'per_question_hard' ? (
                    <p className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
                      Strict Cutoff: Automatically ends the question and marks it timed out when the clock hits 0s. Best reserved for Year 4 MTC exam practice — consider Soft Visual Ring for everyday learning to avoid time anxiety.
                    </p>
                  ) : (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {draftConfig.timerMode === 'none'
                        ? 'Untimed: No clock or countdown. Your child can take all the time they need.'
                        : 'Soft Visual Ring: Shows a gentle countdown bar to encourage steady recall, but never cuts off or fails a question if time runs out.'}
                    </p>
                  )}

                  {(draftConfig.timerMode === 'per_question_soft' ||
                    draftConfig.timerMode === 'per_question_hard') && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-5 gap-2">
                        {PER_Q_SECONDS.map((s) => {
                          const active = draftConfig.perQuestionSeconds === s;
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => updateConfig({ perQuestionSeconds: s })}
                              style={accentBtnStyle(active)}
                              className={`min-h-[40px] rounded-xl font-bold text-xs border-2 ${accentBtnClass(active)}`}
                            >
                              {s}s
                            </button>
                          );
                        })}
                      </div>
                      <div
                        style={
                          !PER_Q_SECONDS.includes(draftConfig.perQuestionSeconds)
                            ? { borderColor: 'var(--accent-500)' }
                            : undefined
                        }
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 px-4 py-2.5"
                      >
                        <div>
                          <label
                            htmlFor="custom-per-q-sec"
                            className="block text-xs font-extrabold text-neutral-800 dark:text-neutral-200"
                          >
                            Custom Time per Question
                          </label>
                          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            Pick any time from 2 to 60 seconds
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Decrease seconds per question"
                            onClick={() =>
                              updateConfig({
                                perQuestionSeconds: Math.max(2, draftConfig.perQuestionSeconds - 1),
                              })
                            }
                            className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                          >
                            -
                          </button>
                          <div className="flex items-center gap-1">
                            <input
                              id="custom-per-q-sec"
                              type="number"
                              min={2}
                              max={60}
                              value={draftConfig.perQuestionSeconds}
                              onChange={(e) => {
                                const val = Math.max(2, Math.min(60, Number(e.target.value) || 2));
                                updateConfig({ perQuestionSeconds: val });
                              }}
                              className="no-spinner w-16 h-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 text-center text-sm font-black text-neutral-900 dark:text-neutral-100"
                            />
                            <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                              s
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label="Increase seconds per question"
                            onClick={() =>
                              updateConfig({
                                perQuestionSeconds: Math.min(60, draftConfig.perQuestionSeconds + 1),
                              })
                            }
                            className="h-10 w-10 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-black text-base text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Question Style: Standard vs Missing Number vs Mixed (all operations) */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70">
                <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Question Style
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'standard' as QuestionFormat,
                        label: 'Standard',
                        desc:
                          activeOperation === 'division'
                            ? '12 ÷ 3 = ?'
                            : activeOperation === 'addition'
                            ? '3 + 4 = ?'
                            : activeOperation === 'subtraction'
                            ? '7 − 3 = ?'
                            : '3 × 4 = ?',
                      },
                      {
                        id: 'missing_number' as QuestionFormat,
                        label: 'Missing Number',
                        desc:
                          activeOperation === 'division'
                            ? '? ÷ 3 = 4 or 12 ÷ ? = 4'
                            : activeOperation === 'addition'
                            ? '3 + ? = 10 or ? + 7 = 10'
                            : activeOperation === 'subtraction'
                            ? '7 − ? = 4 or ? − 3 = 4'
                            : '3 × ? = 12 or ? × 4 = 12',
                      },
                      {
                        id: 'mixed' as QuestionFormat,
                        label: 'Mixed',
                        desc: 'Mix of standard & missing number',
                      },
                    ] as const
                  ).map((fmt) => {
                    const effectiveFormat: QuestionFormat =
                      draftConfig.questionFormat ??
                      (draftConfig.additionMode === 'bonds' ? 'missing_number' : 'standard');
                    const active = effectiveFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => updateConfig({ questionFormat: fmt.id })}
                        style={accentBtnStyle(active)}
                        className={`rounded-2xl border-2 p-3 text-left ${accentBtnClass(active)}`}
                      >
                        <div className="text-xs font-black">{fmt.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {fmt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3. Order & Learning Aids */}
            <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
              <div>
                <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">
                  3. Order &amp; Learning Aids
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Control how questions are ordered and whether your child sees visual dot helpers or gets a gentle retry on mistakes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'smart_mix', label: 'Smart Mix (Recommended)' },
                    { id: 'random', label: 'Random Shuffle' },
                    { id: 'sequential', label: 'Sequential (1, 2, 3...)' },
                  ] as const
                ).map((ord) => {
                  const active = draftConfig.questionOrder === ord.id;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => updateConfig({ questionOrder: ord.id })}
                      style={accentBtnStyle(active)}
                      className={`min-h-[44px] px-3.5 rounded-xl font-bold text-sm border-2 ${accentBtnClass(active)}`}
                    >
                      {ord.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {draftConfig.questionOrder === 'smart_mix'
                  ? 'Smart Mix: Prioritises facts your child finds tricky or hasn’t practiced much (approx. 70%), while mixing in confident facts (approx. 30%) to keep momentum high.'
                  : draftConfig.questionOrder === 'random'
                  ? 'Random Shuffle: Picks evenly at random from all selected facts.'
                  : 'Sequential: Walks through each selected fact in order (1, 2, 3...) to build pattern recognition.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.showVisualHintBeforeAnswer}
                    onChange={(e) =>
                      updateConfig({ showVisualHintBeforeAnswer: e.target.checked })
                    }
                    style={{ accentColor: 'var(--accent-500)' }}
                    className="h-5 w-5"
                  />
                  <div>
                    <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Helper Dots On</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      Show dot array before answering (disables 2× Coin Bounties)
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.showVisualHintOnWrong}
                    onChange={(e) =>
                      updateConfig({ showVisualHintOnWrong: e.target.checked })
                    }
                    style={{ accentColor: 'var(--accent-500)' }}
                    className="h-5 w-5"
                  />
                  <div>
                    <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Visual Explanation on Mistakes</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">Show dot array with the answer</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.allowRetryOnWrong}
                    onChange={(e) => updateConfig({ allowRetryOnWrong: e.target.checked })}
                    style={{ accentColor: 'var(--accent-500)' }}
                    className="h-5 w-5"
                  />
                  <div>
                    <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Gentle Retry</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">Re-queue missed facts once</div>
                  </div>
                </label>

                {(activeOperation === 'addition' || activeOperation === 'subtraction') && (
                  <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={draftConfig.showColumnHelpers !== false}
                      onChange={(e) => updateConfig({ showColumnHelpers: e.target.checked })}
                      style={{ accentColor: 'var(--accent-500)' }}
                      className="h-5 w-5"
                    />
                    <div>
                      <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                        Column Working Helpers (Recommended)
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        Show place-value columns (Th/H/T/O), tap-to-carry/borrow marks, and ones-first answer entry
                      </div>
                    </div>
                  </label>
                )}
              </div>

              {/* Live Preview of Learning Aids */}
              {(() => {
                const maxRange = draftConfig.maxNumber ?? 20;
                const firstTable = draftConfig.selectedTables[0] ?? 3;
                let sampleA = 3;
                let sampleB = 4;
                let sampleAns = 12;
                let opSym = '×';

                if (activeOperation === 'addition') {
                  opSym = '+';
                  if (maxRange <= 20) {
                    sampleA = 3;
                    sampleB = 4;
                  } else if (maxRange <= 100) {
                    sampleA = 47;
                    sampleB = 28;
                  } else if (maxRange <= 1000) {
                    sampleA = 347;
                    sampleB = 285;
                  } else {
                    sampleA = 2468;
                    sampleB = 1357;
                  }
                  sampleAns = sampleA + sampleB;
                } else if (activeOperation === 'subtraction') {
                  opSym = '−';
                  if (maxRange <= 20) {
                    sampleA = 7;
                    sampleB = 3;
                  } else if (maxRange <= 100) {
                    sampleA = 52;
                    sampleB = 17;
                  } else if (maxRange <= 1000) {
                    sampleA = 432;
                    sampleB = 178;
                  } else {
                    sampleA = 3214;
                    sampleB = 1458;
                  }
                  sampleAns = sampleA - sampleB;
                } else if (activeOperation === 'division') {
                  opSym = '÷';
                  sampleB = firstTable;
                  sampleAns = 4;
                  sampleA = sampleB * sampleAns;
                } else {
                  opSym = '×';
                  sampleA = firstTable;
                  sampleB = 4;
                  sampleAns = sampleA * sampleB;
                }

                const isAddOrSub =
                  activeOperation === 'addition' || activeOperation === 'subtraction';
                const effectiveFormat: QuestionFormat =
                  draftConfig.questionFormat ??
                  (draftConfig.additionMode === 'bonds' ? 'missing_number' : 'standard');
                const previewMissingNumber = effectiveFormat === 'missing_number';
                const previewColumnHelpers =
                  isAddOrSub && !previewMissingNumber && draftConfig.showColumnHelpers !== false;
                const hasAnyPreview =
                  draftConfig.showVisualHintBeforeAnswer ||
                  draftConfig.showVisualHintOnWrong ||
                  draftConfig.allowRetryOnWrong ||
                  draftConfig.bountiesEnabled ||
                  previewColumnHelpers ||
                  previewMissingNumber;

                return (
                  <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-4 space-y-3">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Preview: What Your Child Will See
                    </div>
                    {!hasAnyPreview ? (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Clean focus mode: questions appear without column helpers, dot helpers, mistake explanations, retries, or bonus bounties.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(draftConfig.bountiesEnabled ||
                          draftConfig.allowRetryOnWrong ||
                          draftConfig.showVisualHintBeforeAnswer ||
                          previewColumnHelpers ||
                          previewMissingNumber) && (
                          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 p-3 space-y-2.5 text-center flex flex-col justify-between">
                            <div className="space-y-2">
                              <div className="text-[11px] font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                                Question Card
                              </div>
                              {(draftConfig.bountiesEnabled || draftConfig.allowRetryOnWrong) && (
                                <div className="flex flex-wrap justify-center gap-1.5">
                                  {draftConfig.bountiesEnabled && (
                                    <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-neutral-900 shadow-xs">
                                      2× Bounty Fact
                                    </span>
                                  )}
                                  {draftConfig.allowRetryOnWrong && (
                                    <span className="rounded-full bg-sky-100 dark:bg-sky-900/50 px-3 py-1 text-xs font-bold text-sky-800 dark:text-sky-200">
                                      Second Look
                                    </span>
                                  )}
                                </div>
                              )}
                              {previewMissingNumber ? (
                                <div className="text-lg font-black text-neutral-900 dark:text-neutral-100 py-1">
                                  {sampleA.toLocaleString()} {opSym}{' '}
                                  <span className="inline-block min-w-[34px] rounded-lg bg-amber-50 dark:bg-neutral-800 border-2 border-amber-300 dark:border-amber-500 px-1.5 py-0.5 text-amber-900 dark:text-amber-200">
                                    ?
                                  </span>{' '}
                                  = {sampleAns.toLocaleString()}
                                </div>
                              ) : isAddOrSub ? (
                                previewColumnHelpers ? (
                                  <div className="flex justify-center overflow-x-auto pointer-events-none">
                                    <ColumnArithmeticView
                                      key={`preview-${activeOperation}-${maxRange}`}
                                      operation={activeOperation}
                                      factorA={sampleA}
                                      factorB={sampleB}
                                      numCols={getColumnCount(sampleA, sampleB, sampleAns)}
                                      columnDigits={Array(
                                        getColumnCount(sampleA, sampleB, sampleAns)
                                      ).fill('')}
                                      activePlace={0}
                                      onSelectPlace={() => {}}
                                      compact
                                      disabled
                                    />
                                  </div>
                                ) : (
                                  <div className="py-1 flex justify-center">
                                    <div className="inline-grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0.5 text-2xl font-black tabular-nums text-neutral-900 dark:text-neutral-100">
                                      <span />
                                      <span className="text-right pr-2">{sampleA}</span>
                                      <span className="text-neutral-500 dark:text-neutral-400">{opSym}</span>
                                      <span className="text-right pr-2">{sampleB}</span>
                                      <div className="col-span-2 border-b-2 border-neutral-800 dark:border-neutral-200 my-1" />
                                      <div className="col-span-2 flex justify-end">
                                        <span className="inline-block min-w-[56px] rounded-xl bg-amber-50 dark:bg-neutral-800 border-2 border-amber-300 dark:border-amber-500 px-2.5 py-0.5 text-right text-amber-900 dark:text-amber-200">
                                          ?
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )
                              ) : (
                                <div className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                                  {sampleA} {opSym} {sampleB} = ?
                                </div>
                              )}
                              {draftConfig.showVisualHintBeforeAnswer && (
                                <VisualArrayHint
                                  factorA={sampleA}
                                  factorB={sampleB}
                                  operation={activeOperation}
                                />
                              )}
                            </div>
                            {(draftConfig.bountiesEnabled || draftConfig.allowRetryOnWrong) && (
                              <div className="space-y-1 text-[10px] text-neutral-500 dark:text-neutral-400 pt-1">
                                {draftConfig.bountiesEnabled && (
                                  <div>
                                    <strong>2× Bounty Fact:</strong> Tricky facts worth double coins.
                                  </div>
                                )}
                                {draftConfig.allowRetryOnWrong && (
                                  <div>
                                    <strong>Second Look:</strong> Shown when a missed fact returns.
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {draftConfig.showVisualHintOnWrong && (
                          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 p-3 space-y-2 text-center">
                            <div className="text-[11px] font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                              After a Mistake (Visual Explanation)
                            </div>
                            <div className="text-lg font-black text-orange-700 dark:text-orange-300">
                              {sampleA.toLocaleString()} {opSym} {sampleB.toLocaleString()} ={' '}
                              {sampleAns.toLocaleString()}
                            </div>
                            <VisualArrayHint
                              factorA={sampleA}
                              factorB={sampleB}
                              operation={activeOperation}
                              showAnswer
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          </div>

          {/* Right Sidebar: Live Preview & Save */}
          <div className="space-y-5">
            <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-black text-neutral-900 dark:text-neutral-100">Quest Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400 font-semibold">Eligible Facts</span>
                  <span className="font-black text-neutral-900 dark:text-neutral-100">{poolSize} facts</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400 font-semibold">Fluency Tracking</span>
                  <span
                    className={`font-bold ${
                      countsTowardFluency ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    {countsTowardFluency ? 'Timed Fluency' : 'Untimed / Guided'}
                  </span>
                </div>
              </div>

              {!hasValidFactors && (
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {isGridOperation
                    ? 'Pick at least one first number and one second number to save.'
                    : 'Set a valid minimum and maximum number (up to 10,000) to save.'}
                </p>
              )}

              <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                  Quest Name (max 24 chars)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={questName}
                  placeholder="My Custom Quest"
                  onChange={(e) => setQuestName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 text-sm font-bold text-neutral-900 dark:text-neutral-100 focus:border-neutral-400 focus:outline-none"
                />
                {(() => {
                  const candidateName = (questName.trim() || 'My Custom Quest').toLowerCase();
                  const isDuplicateName = profile.savedCustomPresets.some(
                    (p) =>
                      p.id !== editingPresetId && p.name.trim().toLowerCase() === candidateName
                  );
                  return (
                    <>
                      {isDuplicateName && (
                        <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                          A quest with this name already exists. Please choose a different name.
                        </p>
                      )}
                      <Button
                        variant="primary"
                        disabled={!hasValidFactors || isDuplicateName}
                        onClick={() => void handleSaveAndReturn()}
                        className="w-full"
                      >
                        Save
                      </Button>
                    </>
                  );
                })()}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
