export interface Clock {
  nowMs(): number;
  todayDateString(): string;
}

/**
 * Formats a UTC/epoch timestamp into YYYY-MM-DD using local calendar fields.
 */
export function formatLocalDateString(ms: number): string {
  const date = new Date(ms);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Deterministic fixed clock for unit tests.
 */
export function createFixedClock(fixedMs: number, dateOverride?: string): Clock {
  return {
    nowMs: () => fixedMs,
    todayDateString: () => dateOverride ?? formatLocalDateString(fixedMs),
  };
}

/**
 * Production system clock; only invoked at UI/storage boundaries, never inside pure domain functions.
 */
export const systemClock: Clock = {
  nowMs: () => Date.now(),
  todayDateString: () => formatLocalDateString(Date.now()),
};
