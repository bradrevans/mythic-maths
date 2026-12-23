import React, { useEffect, useState } from 'react';
import { AdultGateModal } from './components/common/AdultGateModal';
import { GameIcon } from './components/common/GameIcon';
import { MYTHIC_GOLD, MythicLogo } from './components/common/MythicLogo';
import { StickerAtlas } from './components/heatmap/StickerAtlas';
import { ACCENT_COLOR_OPTIONS } from './data/constants';
import { ActivePracticeScreen } from './screens/ActivePracticeScreen';
import { CustomPracticeSetupScreen } from './screens/CustomPracticeSetupScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ParentConsoleScreen } from './screens/ParentConsoleScreen';
import { ParentPinScreen } from './screens/ParentPinScreen';
import { PracticeHubScreen } from './screens/PracticeHubScreen';
import { SanctuaryScreen } from './screens/SanctuaryScreen';
import { SessionSummaryScreen } from './screens/SessionSummaryScreen';
import { AppScreen, useSanctuary } from './state/SanctuaryContext';
import { SanctuaryProvider } from './state/SanctuaryProvider';

const SCREEN_TITLES: Record<AppScreen, string> = {
  sanctuary: 'Mythic Maths - Sanctuary',
  practice: 'Mythic Maths - Practice Hub',
  atlas: 'Mythic Maths - Trophies',
  parents: 'Mythic Maths - Parent Console',
  custom_setup: 'Mythic Maths - Quest Manager',
  active_practice: 'Mythic Maths - Practice',
  session_summary: 'Mythic Maths - Summary',
};

const AppShell: React.FC = () => {
  const { state, navigate, setParentUnlocked, updateSettings, setDebugCoins, triggerDebugDailyBonus } = useSanctuary();
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [pendingProtectedScreen, setPendingProtectedScreen] = useState<AppScreen>('parents');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coinEditorOpen, setCoinEditorOpen] = useState(false);
  const [coinDraft, setCoinDraft] = useState('');
  const isDev = Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV);

  const isDark = state.profile?.settings.theme === 'dark';
  const isReducedMotion = Boolean(state.profile?.settings.reducedMotion);
  const accentId = state.profile?.settings.accentColor ?? 'orange';

  useEffect(() => {
    if (state.isLoading || !state.profile) return;
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('reduced-motion', isReducedMotion);
    try {
      localStorage.setItem('mythic_maths_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark, isReducedMotion, state.isLoading, state.profile]);

  useEffect(() => {
    const accent =
      ACCENT_COLOR_OPTIONS.find((c) => c.id === accentId) ?? ACCENT_COLOR_OPTIONS[0];
    document.documentElement.style.setProperty('--accent-500', accent.hex500);
    document.documentElement.style.setProperty('--accent-600', accent.hex600);
    document.documentElement.style.setProperty('--accent-700', accent.hex700);
    try {
      localStorage.setItem('mythic_maths_accent', accent.hex500);
    } catch {
      // ignore storage errors
    }
  }, [accentId]);

  useEffect(() => {
    if (!state.isLoading && state.profile) {
      (window as unknown as { __MM_APP_READY__?: boolean }).__MM_APP_READY__ = true;
    }
  }, [state.isLoading, state.profile]);

  useEffect(() => {
    if (!state.profile?.onboardingCompleted) {
      document.title = 'Mythic Maths';
    } else {
      document.title = SCREEN_TITLES[state.activeScreen] ?? 'Mythic Maths';
    }
  }, [state.activeScreen, state.profile?.onboardingCompleted]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [state.activeScreen, state.shopOpen]);

  if (state.isLoading || !state.profile) {
    return null;
  }

  const profile = state.profile;

  const needsPinGate =
    state.activeScreen === 'parents' ||
    (state.activeScreen === 'custom_setup' && profile.settings.lockCustomSetupBehindGate);

  if (!profile.onboardingCompleted) {
    return <OnboardingScreen />;
  }

  // Full-focus screens without top nav distraction
  if (state.activeScreen === 'active_practice') {
    return <ActivePracticeScreen />;
  }

  if (state.activeScreen === 'session_summary') {
    return <SessionSummaryScreen />;
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b-2 border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              navigate('sanctuary');
              setMobileMenuOpen(false);
            }}
            aria-label="Mythic Maths — Go to Sanctuary"
            className="min-h-[48px] flex items-center gap-2.5 text-left shrink-0"
          >
            <MythicLogo size={44} className="shrink-0" />
            <span
              className="font-logo text-lg sm:text-2xl font-black tracking-wider uppercase"
              style={{ color: MYTHIC_GOLD }}
            >
              Mythic Maths
            </span>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-2" aria-label="Main navigation">
            {(
              [
                { id: 'sanctuary', label: 'Sanctuary' },
                { id: 'practice', label: 'Practice Hub' },
                { id: 'atlas', label: 'Trophies' },
              ] as const
            ).map((item) => {
              const active = state.activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-500)',
                          borderColor: 'var(--accent-600)',
                        }
                      : undefined
                  }
                  className={`min-h-[46px] rounded-2xl border-2 px-4 text-sm font-black transition-colors ${
                    active
                      ? 'text-white shadow-md'
                      : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-amber-300 dark:hover:border-neutral-500'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Desktop Actions + Mobile Coins & Hamburger */}
          <div className="flex items-center gap-2">
            <div className="relative">
              {isDev ? (
                <button
                  type="button"
                  onClick={() => {
                    setCoinDraft(String(profile.coins));
                    setCoinEditorOpen((prev) => !prev);
                  }}
                  title="Dev Mode: Click to set coins"
                  aria-label={`${profile.coins} coins (click to edit in dev mode)`}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border-2 border-amber-300 dark:border-amber-500/50 hover:bg-amber-200/80 dark:hover:bg-amber-500/30 px-3.5 sm:px-4 text-sm font-black text-amber-900 dark:text-amber-200 cursor-pointer transition-colors"
                >
                  <GameIcon name="coin" className="w-5 h-5" />
                  <span>{profile.coins}</span>
                </button>
              ) : (
                <span
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border-2 border-amber-200 dark:border-amber-500/40 px-3.5 sm:px-4 text-sm font-black text-amber-900 dark:text-amber-200"
                  aria-label={`${profile.coins} coins`}
                >
                  <GameIcon name="coin" className="w-5 h-5" />
                  <span>{profile.coins}</span>
                </span>
              )}

              {isDev && coinEditorOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number(coinDraft);
                    if (Number.isFinite(parsed)) {
                      void setDebugCoins(parsed);
                    }
                    setCoinEditorOpen(false);
                  }}
                  className="absolute right-0 top-full mt-2 w-56 rounded-2xl border-2 border-amber-300 dark:border-amber-600 bg-white dark:bg-neutral-900 p-3 shadow-xl z-50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      Dev Coins
                    </span>
                    <button
                      type="button"
                      onClick={() => setCoinEditorOpen(false)}
                      className="text-xs font-bold text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={coinDraft}
                      onChange={(e) => setCoinDraft(e.target.value)}
                      autoFocus
                      className="w-full rounded-xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-2.5 py-1.5 text-sm font-bold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 text-xs font-black shrink-0"
                    >
                      Set
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    {[1000, 3000, 10000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          void setDebugCoins(preset);
                          setCoinEditorOpen(false);
                        }}
                        className="flex-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-800/60 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void triggerDebugDailyBonus();
                      setCoinEditorOpen(false);
                    }}
                    className="w-full rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 py-1.5 text-xs font-extrabold text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700"
                  >
                    Test Daily Chest
                  </button>
                </form>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ theme: isDark ? 'light' : 'dark' })
                }
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light Mode' : 'Dark Mode'}
                className="min-h-[48px] min-w-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-base flex items-center justify-center"
              >
                <GameIcon name={isDark ? 'sun' : 'moon'} className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: !profile.settings.soundEnabled })}
                aria-label={profile.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                title={profile.settings.soundEnabled ? 'Sound On' : 'Sound Muted'}
                className="min-h-[48px] min-w-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-base flex items-center justify-center"
              >
                <GameIcon
                  name={profile.settings.soundEnabled ? 'sound_on' : 'sound_off'}
                  className="w-6 h-6"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (state.activeScreen !== 'parents') {
                    setPendingProtectedScreen('parents');
                    setParentGateOpen(true);
                  }
                }}
                aria-label="Parent Console"
                title="Parent Console"
                className="min-h-[48px] min-w-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-base flex items-center justify-center"
              >
                <GameIcon name="parent" className="w-6 h-6" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[48px] min-w-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-xl font-black flex items-center justify-center"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-amber-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 space-y-2.5 shadow-lg">
            <nav className="grid grid-cols-1 gap-2" aria-label="Mobile navigation">
              {(
                [
                  { id: 'sanctuary', label: 'Sanctuary' },
                  { id: 'practice', label: 'Practice Hub' },
                  { id: 'atlas', label: 'Trophies' },
                ] as const
              ).map((item) => {
                const active = state.activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-500)',
                            borderColor: 'var(--accent-600)',
                          }
                        : undefined
                    }
                    className={`min-h-[48px] w-full rounded-2xl border-2 px-4 text-left text-sm font-black transition-colors ${
                      active
                        ? 'text-white shadow-sm'
                        : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
                className="min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-800 dark:text-neutral-100 flex items-center justify-center gap-1.5"
              >
                <GameIcon name={isDark ? 'sun' : 'moon'} className="w-5 h-5" />
                <span>{isDark ? 'Light' : 'Dark'}</span>
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: !profile.settings.soundEnabled })}
                className="min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-800 dark:text-neutral-100 flex items-center justify-center gap-1.5"
              >
                <GameIcon
                  name={profile.settings.soundEnabled ? 'sound_on' : 'sound_off'}
                  className="w-5 h-5"
                />
                <span>{profile.settings.soundEnabled ? 'Sound' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (state.activeScreen !== 'parents') {
                    setPendingProtectedScreen('parents');
                    setParentGateOpen(true);
                  }
                }}
                className="min-h-[48px] rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-black text-neutral-800 dark:text-neutral-100 flex items-center justify-center gap-1.5"
              >
                <GameIcon name="parent" className="w-5 h-5" />
                <span>Parent</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {needsPinGate && !state.parentUnlocked ? (
          <ParentPinScreen
            targetScreen={state.activeScreen}
            onUnlocked={() => setParentUnlocked(true)}
            onCancel={() => navigate('sanctuary')}
          />
        ) : (
          <>
            {state.activeScreen === 'sanctuary' && <SanctuaryScreen />}
            {state.activeScreen === 'practice' && <PracticeHubScreen />}
            {state.activeScreen === 'atlas' && (
              <StickerAtlas
                factStats={state.factStats}
                earnedRelics={profile.earnedRelics}
                attempts={state.attempts}
              />
            )}
            {state.activeScreen === 'custom_setup' && <CustomPracticeSetupScreen />}
            {state.activeScreen === 'parents' && <ParentConsoleScreen />}
          </>
        )}
      </main>

      <AdultGateModal
        open={parentGateOpen}
        onClose={() => setParentGateOpen(false)}
        purpose={pendingProtectedScreen === 'custom_setup' ? 'Manage Quests' : 'Parent Console'}
        onUnlock={() => {
          setParentUnlocked(true);
          navigate(pendingProtectedScreen);
        }}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <SanctuaryProvider>
      <AppShell />
    </SanctuaryProvider>
  );
};

export default App;
