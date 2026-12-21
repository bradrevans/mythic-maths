import { Clock, systemClock } from '../engine/clock';
import { makeFactKey } from '../engine/mastery';
import {
  AttemptRecord,
  LearnerProfile,
  PracticeSession,
  StorageAdapter,
} from '../engine/types';
import { CURRENT_SCHEMA_VERSION, createDefaultProfile, migrateProfile } from './migrations';
import { ExportedSanctuaryBundle } from './StorageAdapter';
import { decryptStorageText, encryptStorageText } from './storageCrypto';

const KEY_PROFILE = 'mythic_tables_profile_v1';
const KEY_ATTEMPTS = 'mythic_tables_attempts_v1';
const KEY_SESSIONS = 'mythic_tables_sessions_v1';
const KEY_EVER_FLUENT = 'mythic_tables_ever_fluent_v1';

const MAX_STORED_ATTEMPTS = 10000;

export class LocalStorageAdapter implements StorageAdapter {
  private clock: Clock;

  constructor(clock: Clock = systemClock) {
    this.clock = clock;
  }

  private getStorage(): Storage {
    return window.localStorage;
  }

  private async readEncryptedJson<T>(key: string): Promise<T | null> {
    const storage = this.getStorage();
    const raw = storage.getItem(key);
    if (!raw) return null;
    const decrypted = await decryptStorageText(raw, storage);
    if (!decrypted) return null;
    try {
      const parsed = JSON.parse(decrypted.text) as T;
      if (decrypted.wasPlaintext) {
        // Auto-migrate existing plaintext saves to encrypted storage without losing progress
        await this.writeEncryptedJson(key, parsed);
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private async writeEncryptedJson(key: string, value: unknown): Promise<void> {
    const storage = this.getStorage();
    const encrypted = await encryptStorageText(JSON.stringify(value), storage);
    storage.setItem(key, encrypted);
  }

  async loadProfile(): Promise<LearnerProfile> {
    const today = this.clock.todayDateString();
    const now = this.clock.nowMs();
    const parsed = await this.readEncryptedJson<Record<string, unknown>>(KEY_PROFILE);
    if (!parsed) {
      const created = createDefaultProfile(today, now);
      await this.saveProfile(created);
      return created;
    }
    const migrated = migrateProfile(parsed, today, now);
    if (parsed?.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      await this.saveProfile(migrated);
    }
    return migrated;
  }

  async saveProfile(profile: LearnerProfile): Promise<void> {
    await this.writeEncryptedJson(KEY_PROFILE, profile);
  }

  async recordAttempt(attempt: AttemptRecord): Promise<void> {
    const attempts = await this.getAllAttempts();
    attempts.push(attempt);
    // Keep at most MAX_STORED_ATTEMPTS newest attempts to prevent quota exhaustion
    const trimmed =
      attempts.length > MAX_STORED_ATTEMPTS
        ? attempts.slice(attempts.length - MAX_STORED_ATTEMPTS)
        : attempts;
    await this.writeEncryptedJson(KEY_ATTEMPTS, trimmed);
  }

  async recordSession(session: PracticeSession): Promise<void> {
    const sessions = await this.getAllSessions();
    sessions.push(session);
    await this.writeEncryptedJson(KEY_SESSIONS, sessions);
  }

  async getAllSessions(): Promise<PracticeSession[]> {
    const parsed = await this.readEncryptedJson<unknown>(KEY_SESSIONS);
    return Array.isArray(parsed) ? (parsed as PracticeSession[]) : [];
  }

  async getAttemptsForFact(
    factorA: number,
    factorB: number,
    limit: number
  ): Promise<AttemptRecord[]> {
    const all = await this.getAllAttempts();
    return all
      .filter((a) => a.factorA === factorA && a.factorB === factorB)
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, limit);
  }

  async getAllAttempts(sinceTimestamp?: number): Promise<AttemptRecord[]> {
    const parsed = await this.readEncryptedJson<unknown>(KEY_ATTEMPTS);
    if (!Array.isArray(parsed)) return [];
    const list = parsed as AttemptRecord[];
    if (sinceTimestamp !== undefined) {
      return list.filter((a) => a.timestampMs >= sinceTimestamp);
    }
    return list;
  }

  async getEverFluentMap(): Promise<Record<string, boolean>> {
    const parsed = await this.readEncryptedJson<unknown>(KEY_EVER_FLUENT);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, boolean>)
      : {};
  }

  async markFactEverFluent(factorA: number, factorB: number): Promise<void> {
    const map = await this.getEverFluentMap();
    const key = makeFactKey(factorA, factorB);
    if (!map[key]) {
      map[key] = true;
      await this.writeEncryptedJson(KEY_EVER_FLUENT, map);
    }
  }

  async exportJson(): Promise<string> {
    const profile = await this.loadProfile();
    const attempts = await this.getAllAttempts();
    const sessions = await this.getAllSessions();
    const everFluentMap = await this.getEverFluentMap();
    const bundle: ExportedSanctuaryBundle = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: this.clock.nowMs(),
      profile,
      attempts,
      sessions,
      everFluentMap,
    };
    return JSON.stringify(bundle, null, 2);
  }

  async importJson(jsonData: string): Promise<void> {
    const parsed = JSON.parse(jsonData) as Partial<ExportedSanctuaryBundle>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      throw new Error('Invalid Mythic Maths backup file.');
    }
    const today = this.clock.todayDateString();
    const now = this.clock.nowMs();
    const migratedProfile = migrateProfile(parsed.profile, today, now);
    const attempts = Array.isArray(parsed.attempts)
      ? (parsed.attempts as AttemptRecord[]).slice(-MAX_STORED_ATTEMPTS)
      : [];
    const sessions = Array.isArray(parsed.sessions)
      ? (parsed.sessions as PracticeSession[])
      : [];
    const everFluentMap =
      parsed.everFluentMap && typeof parsed.everFluentMap === 'object'
        ? parsed.everFluentMap
        : {};

    await Promise.all([
      this.writeEncryptedJson(KEY_PROFILE, migratedProfile),
      this.writeEncryptedJson(KEY_ATTEMPTS, attempts),
      this.writeEncryptedJson(KEY_SESSIONS, sessions),
      this.writeEncryptedJson(KEY_EVER_FLUENT, everFluentMap),
    ]);
  }

  async resetAllData(): Promise<void> {
    const storage = this.getStorage();
    storage.removeItem(KEY_PROFILE);
    storage.removeItem(KEY_ATTEMPTS);
    storage.removeItem(KEY_SESSIONS);
    storage.removeItem(KEY_EVER_FLUENT);
  }
}
