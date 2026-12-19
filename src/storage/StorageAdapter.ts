import { StorageAdapter } from '../engine/types';

export type { StorageAdapter };

export interface ExportedSanctuaryBundle {
  schemaVersion: number;
  exportedAt: number;
  profile: unknown;
  attempts: unknown[];
  sessions: unknown[];
  everFluentMap: Record<string, boolean>;
}
