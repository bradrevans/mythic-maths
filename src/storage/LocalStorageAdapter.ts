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

  loadProfileSync(): LearnerProfile {
    const storage = this.getStorage();
    const raw = storage.getItem(KEY_PROFILE);
    const today = this.clock.todayDateString();
    const now = this.clock.nowMs();
    if (!raw) {
      const created = createDefaultProfile(today, now);
      storage.setItem(KEY_PROFILE, JSON.stringify(created));
      return created;
    }
    try {
      const parsed = JSON.parse(raw);
      const migrated = migrateProfile(parsed, today, now);
      if (parsed?.schemaVersion !== CURRENT_SCHEMA_VERSION) {
        storage.setItem(KEY_PROFILE, JSON.stringify(migrated));
      }
      return migrated;
    } catch {
      const fallback = createDefaultProfile(today, now);
      storage.setItem(KEY_PROFILE, JSON.stringify(fallback));
      return fallback;
    }
  }

  async loadProfile(): Promise<LearnerProfile> {
    return this.loadProfileSync();
  }

  async saveProfile(profile: LearnerProfile): Promise<void> {
    const storage = this.getStorage();
    storage.setItem(KEY_PROFILE, JSON.stringify(profile));
  }

  async recordAttempt(attempt: AttemptRecord): Promise<void> {
    const attempts = await this.getAllAttempts();
    attempts.push(attempt);
    // Keep at most MAX_STORED_ATTEMPTS newest attempts to prevent quota exhaustion
    const trimmed =
      attempts.length > MAX_STORED_ATTEMPTS
        ? attempts.slice(attempts.length - MAX_STORED_ATTEMPTS)
        : attempts;
    this.getStorage().setItem(KEY_ATTEMPTS, JSON.stringify(trimmed));
  }

  async recordSession(session: PracticeSession): Promise<void> {
    const sessions = await this.getAllSessions();
    sessions.push(session);
    this.getStorage().setItem(KEY_SESSIONS, JSON.stringify(sessions));
  }

  async getAllSessions(): Promise<PracticeSession[]> {
    const raw = this.getStorage().getItem(KEY_SESSIONS);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PracticeSession[]) : [];
    } catch {
      return [];
    }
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
    const raw = this.getStorage().getItem(KEY_ATTEMPTS);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const list = parsed as AttemptRecord[];
      if (sinceTimestamp !== undefined) {
        return list.filter((a) => a.timestampMs >= sinceTimestamp);
      }
      return list;
    } catch {
      return [];
    }
  }

  async getEverFluentMap(): Promise<Record<string, boolean>> {
    const raw = this.getStorage().getItem(KEY_EVER_FLUENT);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  }

  async markFactEverFluent(factorA: number, factorB: number): Promise<void> {
    const map = await this.getEverFluentMap();
    const key = makeFactKey(factorA, factorB);
    if (!map[key]) {
      map[key] = true;
      this.getStorage().setItem(KEY_EVER_FLUENT, JSON.stringify(map));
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

    const storage = this.getStorage();
    storage.setItem(KEY_PROFILE, JSON.stringify(migratedProfile));
    storage.setItem(KEY_ATTEMPTS, JSON.stringify(attempts));
    storage.setItem(KEY_SESSIONS, JSON.stringify(sessions));
    storage.setItem(KEY_EVER_FLUENT, JSON.stringify(everFluentMap));
  }

  async resetAllData(): Promise<void> {
    const storage = this.getStorage();
    storage.removeItem(KEY_PROFILE);
    storage.removeItem(KEY_ATTEMPTS);
    storage.removeItem(KEY_SESSIONS);
    storage.removeItem(KEY_EVER_FLUENT);
  }
}
