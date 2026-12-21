import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { ACCENT_COLOR_OPTIONS, FLUENCY_THRESHOLD_PRESETS } from '../../data/constants';
import { RANGE_BAND_META } from '../../engine/analytics';
import { getBandFluencyThresholdMs } from '../../engine/mastery';
import {
  DEFAULT_ADD_SUB_BAND_FLUENCY_MS,
  DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS,
  DEFAULT_FLUENCY_THRESHOLD_MS,
  NUMBER_RANGE_BANDS,
  NumberRangeBand,
} from '../../engine/types';
import { useSanctuary } from '../../state/SanctuaryContext';

export const ParentSettingsView: React.FC = () => {
  const { state, updateSettings, exportDataJson, importDataJson, resetAllData } = useSanctuary();
  const profile = state.profile;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pinInput, setPinInput] = useState(profile?.settings.parentPin ?? '');
  const [statusMsg, setStatusMsg] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetCountdown, setResetCountdown] = useState(5);

  useEffect(() => {
    if (!resetModalOpen) return;
    setResetCountdown(5);
    const interval = setInterval(() => {
      setResetCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [resetModalOpen]);

  if (!profile) return null;
  const { settings } = profile;

  const handleExport = async () => {
    const json = await exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mythic-maths-backup-${profile.lastLoginDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importDataJson(text);
      setStatusMsg('Backup imported successfully!');
    } catch {
      setStatusMsg('Could not import file. Please check it is a valid Mythic Maths JSON backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
        <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">
          Practice & Access Controls
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.lockCustomSetupBehindGate}
              onChange={(e) =>
                updateSettings({ lockCustomSetupBehindGate: e.target.checked })
              }
              className="h-5 w-5 accent-emerald-600"
            />
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Lock Quest Setup Behind Parent Gate
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                Default On: keeps Custom Quest editing behind the Adult Gate.
              </div>
            </div>
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showTemplatesOnPracticeHub}
              onChange={(e) =>
                updateSettings({ showTemplatesOnPracticeHub: e.target.checked })
              }
              className="h-5 w-5 accent-emerald-600"
            />
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Show Starter Templates on Hub
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                Lets children launch Starter Templates directly alongside Saved Quests.
              </div>
            </div>
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              className="h-5 w-5 accent-emerald-600"
            />
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Sound Chimes Enabled</div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Gentle Web Audio chimes & woodblocks</div>
            </div>
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
              className="h-5 w-5 accent-emerald-600"
            />
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Reduced Motion</div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Disables wobbles and bounce animations</div>
            </div>
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoSubmitOnMatch}
              onChange={(e) => updateSettings({ autoSubmitOnMatch: e.target.checked })}
              className="h-5 w-5 accent-emerald-600"
            />
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Auto-Submit on Exact Match</div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Helpful on touch tablets (default Off)</div>
            </div>
          </label>
        </div>

        {/* Theme & Favourite Colour */}
        <div className="pt-2 space-y-3">
          <div>
            <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400 mb-2">
              Colour Scheme
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`min-h-[44px] flex-1 rounded-2xl border-2 px-4 text-sm font-black transition-colors ${
                  (settings.theme ?? 'light') === 'light'
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                }`}
              >
                ☀️ Light Mode
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`min-h-[44px] flex-1 rounded-2xl border-2 px-4 text-sm font-black transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-amber-400 bg-neutral-800 text-neutral-100'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                }`}
              >
                🌙 Dark Mode
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400 mb-2">
              Favourite Accent Colour
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {ACCENT_COLOR_OPTIONS.map((c) => {
                const active = (settings.accentColor ?? 'orange') === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateSettings({ accentColor: c.id })}
                    className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-black transition-all ${
                      active
                        ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: c.hex500 }}
                    />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fluency Threshold: Multiplication & Division */}
        <div className="pt-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
              Multiplication &amp; Division Fluency Target ({(settings.fluencyThresholdMs / 1000).toFixed(1)}s)
            </label>
            <div className="flex items-center gap-2">
              {settings.fluencyThresholdMs !== DEFAULT_FLUENCY_THRESHOLD_MS && (
                <button
                  type="button"
                  onClick={() => updateSettings({ fluencyThresholdMs: DEFAULT_FLUENCY_THRESHOLD_MS })}
                  className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 underline hover:text-neutral-800 dark:hover:text-neutral-200"
                >
                  Reset to Default (6.0s)
                </button>
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Decrease Multiplication and Division target"
                  onClick={() =>
                    updateSettings({
                      fluencyThresholdMs: Math.max(2000, settings.fluencyThresholdMs - 500),
                    })
                  }
                  className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 font-black text-xs text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                >
                  -
                </button>
                <button
                  type="button"
                  aria-label="Increase Multiplication and Division target"
                  onClick={() =>
                    updateSettings({
                      fluencyThresholdMs: Math.min(30000, settings.fluencyThresholdMs + 500),
                    })
                  }
                  className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 font-black text-xs text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FLUENCY_THRESHOLD_PRESETS.map((preset) => (
              <button
                key={preset.ms}
                type="button"
                onClick={() => updateSettings({ fluencyThresholdMs: preset.ms })}
                className={`rounded-2xl border-2 p-2.5 text-left transition-colors ${
                  settings.fluencyThresholdMs === preset.ms
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-amber-300'
                }`}
              >
                <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">{preset.label}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{preset.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Fluency Threshold: Addition & Subtraction (Per Range) */}
        {(() => {
          const addSubMs = settings.addSubFluencyThresholdMs ?? DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS;
          const bandMap: Record<NumberRangeBand, number> = {
            10: getBandFluencyThresholdMs(10, addSubMs, settings.addSubBandFluencyMs),
            20: getBandFluencyThresholdMs(20, addSubMs, settings.addSubBandFluencyMs),
            100: getBandFluencyThresholdMs(100, addSubMs, settings.addSubBandFluencyMs),
            1000: getBandFluencyThresholdMs(1000, addSubMs, settings.addSubBandFluencyMs),
            10000: getBandFluencyThresholdMs(10000, addSubMs, settings.addSubBandFluencyMs),
          };
          const updateBandMs = (band: NumberRangeBand, nextMs: number) => {
            const clamped = Math.max(2000, Math.min(60000, nextMs));
            void updateSettings({
              addSubBandFluencyMs: {
                ...bandMap,
                [band]: clamped,
              },
            });
          };
          return (
            <div className="pt-2 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400">
                  Addition &amp; Subtraction Fluency Targets (By Range)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      addSubFluencyThresholdMs: DEFAULT_ADD_SUB_FLUENCY_THRESHOLD_MS,
                      addSubBandFluencyMs: { ...DEFAULT_ADD_SUB_BAND_FLUENCY_MS },
                    })
                  }
                  className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 underline hover:text-neutral-800 dark:hover:text-neutral-200"
                >
                  Reset to Defaults
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {NUMBER_RANGE_BANDS.map((band) => {
                  const meta = RANGE_BAND_META[band];
                  const ms = bandMap[band];
                  return (
                    <div
                      key={band}
                      className="rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-2.5 space-y-2"
                    >
                      <div>
                        <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                          {meta.label}
                        </div>
                        <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                          {meta.yearLabel}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          aria-label={`Decrease ${meta.label} target`}
                          onClick={() => updateBandMs(band, ms - 500)}
                          className="h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 font-black text-sm text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          -
                        </button>
                        <span className="text-xs font-black text-neutral-900 dark:text-neutral-100 tabular-nums">
                          {Number((ms / 1000).toFixed(1))}s
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${meta.label} target`}
                          onClick={() => updateBandMs(band, ms + 500)}
                          className="h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 font-black text-sm text-neutral-700 dark:text-neutral-200 hover:border-neutral-400"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 4-digit PIN */}
        <div className="pt-2 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-extrabold uppercase text-neutral-500 dark:text-neutral-400 mb-1">
              Parent 4-Digit PIN
            </label>
            <input
              type="password"
              maxLength={4}
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4 digits"
              className="min-h-[44px] w-48 rounded-xl border-2 border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 text-sm font-bold text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              if (pinInput.length === 4) {
                await updateSettings({ parentPin: pinInput });
                setStatusMsg('4-digit Parent PIN saved.');
              } else {
                setStatusMsg('PIN must be 4 digits.');
              }
            }}
          >
            Update PIN
          </Button>
        </div>
      </section>

      {/* Data Portability & Reset */}
      <section className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 p-5 space-y-4">
        <h2 className="text-lg font-black text-neutral-900 dark:text-neutral-100">Backup, Import & Reset</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleExport}>
            ⬇ Export JSON Backup
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            ⬆ Import JSON Backup
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button variant="danger" onClick={() => setResetModalOpen(true)}>
            🗑 Reset All Data
          </Button>
        </div>
        {statusMsg && <p className="text-xs font-bold text-emerald-700">{statusMsg}</p>}
      </section>

      {/* Two-step Reset Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Confirm Full Sanctuary Reset"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            This permanently erases all local coins, companions, shop items, and practice history.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={resetCountdown > 0}
              onClick={async () => {
                await resetAllData();
                setResetModalOpen(false);
              }}
            >
              {resetCountdown > 0 ? `Erase Everything (${resetCountdown}s)` : 'Erase Everything'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
