// What the app is showing right now, and how Back works.
// Screens read `app.view`; actions change it with go() and then the app re-renders.
import type { Passer } from './types.ts';
import type { Answers } from './logic/rank.ts';
import type { PieceCounts } from './logic/endgame.ts';
import { load } from './store.ts';

/** How the user reached the plans screen. Stored in History, so it can be reopened. */
export type PlanSource =
  | { kind: 'opening' }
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
  // "Before you move": `step` is the open question (steps.length = the last screen);
  // `answers` holds yes (true) / no (false) per question. Moving between questions adds no history entry.
  | { name: 'checklist'; step: number; answers: (boolean | null)[] };

/** A side sheet on top of the screen: pick your side of a shape, or answer an endgame group's question. */
export type Sheet =
  | { kind: 'side'; shape: number }
  | { kind: 'group'; group: string };

export const app: {
  view: View;
  sheet: Sheet | null;
  debug: boolean;
} = {
  view: { name: 'home' },
  sheet: null,
  debug: load('debug'),
};

// Screens live in the browser's own history, so its Back and Forward buttons work.
// Each entry stores its screen; changes made on a screen (answers, picked plan) are saved
// into its entry before leaving. Switching plans or steps on a screen adds no entry.
interface Entry { view: View; depth: number }
let depth = 0;

/** Show a new screen; Back returns to the current one. */
export function go(view: View): void {
  history.replaceState({ view: app.view, depth } satisfies Entry, '');
  depth++;
  app.view = view;
  app.sheet = null;
  history.pushState({ view, depth } satisfies Entry, '', '#' + view.name);
  window.scrollTo(0, 0);
}

/** Back: close the sheet if one is open, else go to the previous screen (never off the site). */
export function goBack(): boolean {
  if (app.sheet) { app.sheet = null; return true; }
  if (depth > 0) history.back(); // the popstate listener re-renders
  return false;
}

/** Called once at start: restores the screen after a reload, and follows the browser's Back/Forward. */
export function startHistory(render: () => void): void {
  const saved = history.state as Entry | null;
  if (saved?.view) { app.view = saved.view; depth = saved.depth; }
  else history.replaceState({ view: app.view, depth } satisfies Entry, '', '#' + app.view.name);
  window.addEventListener('popstate', (e) => {
    const entry = e.state as Entry | null;
    app.view = entry?.view ?? { name: 'home' };
    depth = entry?.depth ?? 0;
    app.sheet = null;
    render();
  });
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
