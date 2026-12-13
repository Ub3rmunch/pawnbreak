// Everything the app remembers lives in the browser's localStorage, under keys that start with "pawnbreak-".
// Nothing leaves the browser; the Export button on History saves it all as a JSON file.
import type { PlanSource } from './state.ts';

const PREFIX = 'pawnbreak-';

/** One opened plan, for the History screen. */
export interface HistoryEntry {
  at: number;            // when, in milliseconds since 1970
  context: string;       // e.g. "Your lone d-pawn"
  source: PlanSource;    // how the user got there, to reopen it
  first: string;         // the first plan's verdict
  secs: number | null;   // seconds from picking the phase to seeing plans
  helped: boolean | null; // the user's "Did it help?" answer
}

export interface Saved {
  seen: Record<string, number>;  // plan id -> times shown first
  history: HistoryEntry[];       // newest first, at most 30
  debug: boolean;
}

const DEFAULTS: Saved = { seen: {}, history: [], debug: false };

export function load<K extends keyof Saved>(key: K): Saved[K] {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? structuredClone(DEFAULTS[key]) : JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULTS[key]);
  }
}

export function save<K extends keyof Saved>(key: K, value: Saved[K]): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, it just forgets.
  }
}

export const HISTORY_LIMIT = 30;

/** Everything saved, as one object for the Export button. */
export function exportAll(): Saved & { app: string; exportedAt: string } {
  return { app: 'Pawnbreak', exportedAt: new Date().toISOString(), seen: load('seen'), history: load('history'), debug: load('debug') };
}
