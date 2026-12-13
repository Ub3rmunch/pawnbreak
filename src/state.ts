// What the app is showing right now, and the Back history.
// Screens read `app.view`; actions change it with go() and then the app re-renders.
import type { Passer } from './types.ts';
import type { Answers } from './logic/rank.ts';
import type { PieceCounts } from './logic/endgame.ts';
import { load } from './store.ts';

/** How the user reached the plans screen. Stored in History, so it can be reopened. */
export type PlanSource =
  | { kind: 'shape'; side: string }
  | { kind: 'questions'; answers: Answers }
  | { kind: 'endgame'; end: string; passer: Passer; pieces?: PieceCounts | null; first?: string[]; label?: string | null };

export type View =
  | { name: 'home' }
  | { name: 'middlegame' }
  | { name: 'questions'; answers: Answers }
  | { name: 'endgame'; passer: Passer; pieces: PieceCounts; pending?: { label: string; first: string[] } }
  | {
      name: 'plans';
      source: PlanSource;
      ids: string[];
      context: string;
      index: number;                  // which plan is open
      showHow: boolean;               // showing the "how" steps
      step: number;                   // which step
      seenBefore: Record<string, number>; // times each plan was shown first, before this visit
      whyOpen: boolean;               // a shrunk card was opened with "Why, and when to wait"
      secs: number | null;            // seconds from picking the phase to here (debug)
    }
  | { name: 'history' }
  | { name: 'learn' }
  | { name: 'learn-shape'; index: number };

/** A side sheet on top of the screen: pick your side of a shape, or answer an endgame group's question. */
export type Sheet =
  | { kind: 'side'; shape: number }
  | { kind: 'group'; group: string };

export const app: {
  view: View;
  back: View[];
  sheet: Sheet | null;
  debug: boolean;
} = {
  view: { name: 'home' },
  back: [],
  sheet: null,
  debug: load('debug'),
};

/** Show a new screen; Back returns to the current one. */
export function go(view: View, remember = true): void {
  if (remember) app.back.push(structuredClone(app.view));
  app.view = view;
  app.sheet = null;
  window.scrollTo(0, 0);
}

/** Close the sheet if one is open, else return to the previous screen. Returns false if there was nowhere to go. */
export function goBack(): boolean {
  if (app.sheet) { app.sheet = null; return true; }
  const previous = app.back.pop();
  if (!previous) return false;
  app.view = previous;
  return true;
}

// The debug timer: seconds from picking the phase to seeing plans.
let startedAt: number | null = null;
export const clock = {
  start() { startedAt = Date.now(); },
  /** Stops the clock and returns the seconds, or null if it wasn't running. */
  stop(): number | null {
    const secs = startedAt === null ? null : Math.round((Date.now() - startedAt) / 1000);
    startedAt = null;
    return secs;
  },
  running: () => startedAt !== null,
  seconds: () => (startedAt === null ? 0 : Math.round((Date.now() - startedAt) / 1000)),
};
