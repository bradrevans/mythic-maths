import { describe, expect, it, beforeEach, vi } from 'vitest';
import { createFixedClock } from '../../engine/clock';
import { LocalStorageAdapter } from '../../storage/LocalStorageAdapter';
import { CURRENT_SCHEMA_VERSION, migrateProfile } from '../../storage/migrations';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

describe('LocalStorageAdapter & migrations', () => {
  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', mockStorage);
    Object.defineProperty(window, 'localStorage', {
      value: mockStorage,
      writable: true,
      configurable: true,
    });
  });

  it('creates default profile with schemaVersion 1 and lockCustomSetupBehindGate = true', async () => {
    const adapter = new LocalStorageAdapter(createFixedClock(100000, '2026-12-19'));
    const profile = await adapter.loadProfile();
    expect(profile.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(profile.settings.lockCustomSetupBehindGate).toBe(true);
    expect(profile.settings.showTemplatesOnPracticeHub).toBe(false);
    expect(profile.savedCustomPresets).toEqual([]);
  });

  it('exports and imports JSON with exact fidelity', async () => {
    const adapter = new LocalStorageAdapter(createFixedClock(100000, '2026-12-19'));
    const profile = await adapter.loadProfile();
    profile.coins = 345;
    profile.unlockedItems = ['toy_bouncy_orb'];
    await adapter.saveProfile(profile);
    await adapter.recordAttempt({
      id: 'att-1',
      sessionId: 'sess-1',
      timestampMs: 100000,
      factorA: 2,
      factorB: 5,
      givenAnswer: 10,
      correctAnswer: 10,
      isCorrect: true,
      latencyMs: 1800,
      clampedLatencyMs: 1800,
      isTimed: true,
      wasInterrupted: false,
      isTimeout: false,
      mode: 'custom_practice',
      errorPattern: null,
      isBounty: false,
    });

    const exported = await adapter.exportJson();
    await adapter.resetAllData();
    const fresh = await adapter.loadProfile();
    expect(fresh.coins).toBe(0);

    await adapter.importJson(exported);
    const restored = await adapter.loadProfile();
    const restoredAttempts = await adapter.getAllAttempts();
    expect(restored.coins).toBe(345);
    expect(restored.unlockedItems).toEqual(['toy_bouncy_orb']);
    expect(restoredAttempts).toHaveLength(1);
    expect(restoredAttempts[0].factorB).toBe(5);
  });

  it('migrates partial/older profiles safely to schemaVersion 1', () => {
    const migrated = migrateProfile(
      { schemaVersion: 0, coins: 120, activePetId: 'unicorn' },
      '2026-12-19',
      5000
    );
    expect(migrated.schemaVersion).toBe(1);
    expect(migrated.coins).toBe(120);
    expect(migrated.activePetId).toBe('unicorn');
    expect(migrated.settings.lockCustomSetupBehindGate).toBe(true);
  });

  it('encrypts saved profile in localStorage and rejects tampered envelopes', async () => {
    const adapter = new LocalStorageAdapter(createFixedClock(100000, '2026-12-19'));
    const profile = await adapter.loadProfile();
    profile.coins = 777;
    profile.settings.parentPin = '4321';
    await adapter.saveProfile(profile);

    const rawStored = window.localStorage.getItem('mythic_tables_profile_v1') ?? '';
    expect(rawStored.startsWith('mm:enc:v')).toBe(true);
    expect(rawStored).not.toContain('777');
    expect(rawStored).not.toContain('4321');

    const loaded = await adapter.loadProfile();
    expect(loaded.coins).toBe(777);
    expect(loaded.settings.parentPin).toBe('4321');

    // Tamper with ciphertext -> rejected, falls back to clean profile rather than forged coins
    const tampered = `${rawStored.slice(0, -4)}AAAA`;
    window.localStorage.setItem('mythic_tables_profile_v1', tampered);
    const afterTamper = await adapter.loadProfile();
    expect(afterTamper.coins).toBe(0);
  });

  it('auto-migrates legacy plaintext localStorage data to encrypted storage without losing progress', async () => {
    window.localStorage.setItem(
      'mythic_tables_profile_v1',
      JSON.stringify({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        coins: 550,
        earnedRelics: ['silver_2'],
        onboardingCompleted: true,
      })
    );

    const adapter = new LocalStorageAdapter(createFixedClock(100000, '2026-12-19'));
    const loaded = await adapter.loadProfile();
    expect(loaded.coins).toBe(550);
    expect(loaded.earnedRelics).toEqual(['silver_2']);
    expect(loaded.onboardingCompleted).toBe(true);

    const rawAfter = window.localStorage.getItem('mythic_tables_profile_v1') ?? '';
    expect(rawAfter.startsWith('mm:enc:v')).toBe(true);
    expect(rawAfter).not.toContain('550');
  });
});
