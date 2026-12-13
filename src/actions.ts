// Everything a tap or a key can do. Buttons name their action in data-a="..." and pass
// details in other data-* attributes; main.ts sends each click here.
import { content } from './content.ts';
import { noPieces, PIECE_MAX, resolveEndgame, piecesLabel, type PieceKind } from './logic/endgame.ts';
import { defaultAnswers, plansFor } from './logic/rank.ts';
import { app, clock, go, type PlanSource } from './state.ts';
import { exportAll, HISTORY_LIMIT, load, save } from './store.ts';
import type { Passer } from './types.ts';

export type Data = Record<string, string | undefined>;

/** Opens the plans screen, counts the first plan as seen and adds it to History. */
export function openPlans(source: PlanSource): void {
  const { ids, context } = plansFor(source, content);
  const secs = clock.stop();
  const seen = load('seen');
  const seenBefore = Object.fromEntries(ids.map((id) => [id, seen[id] || 0]));
  seen[ids[0]] = (seen[ids[0]] || 0) + 1;
  save('seen', seen);
  if (source.kind !== 'opening') { // the Opening is reading, not a lookup: keep it out of History
    const history = load('history');
    history.unshift({ at: Date.now(), context, source, first: content.plans[ids[0]].verdict, secs, helped: null });
    save('history', history.slice(0, HISTORY_LIMIT));
  }
  go({ name: 'plans', source, ids, context, index: 0, showHow: false, step: 0, seenBefore, whyOpen: false, secs });
}

/** Opens an endgame type from the endgame screen. */
function openEndgame(type: string, first?: string[], label?: string): void {
  const v = app.view;
  const onEndgameScreen = v.name === 'endgame';
  openPlans({
    kind: 'endgame',
    end: type,
    passer: onEndgameScreen ? v.passer : 'None',
    pieces: onEndgameScreen ? structuredClone(v.pieces) : null,
    first: first ?? (onEndgameScreen && app.sheet ? v.pending?.first : undefined) ?? [],
    label: label ?? (onEndgameScreen && app.sheet ? v.pending?.label : undefined) ?? null,
  });
}

function focusSoon(selector: string) {
  setTimeout(() => document.querySelector<HTMLElement>(selector)?.focus(), 0);
}

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Runs one action. The caller re-renders afterwards. */
export function act(action: string, d: Data = {}): void {
  const v = app.view;
  switch (action) {
    case 'home': clock.stop(); go({ name: 'home' }); break;
    case 'opening': clock.start(); openPlans({ kind: 'opening' }); break;
    case 'middlegame': clock.start(); go({ name: 'middlegame' }); break;
    case 'endgame': clock.start(); go({ name: 'endgame', passer: 'None', pieces: noPieces() }); break;
    case 'history': go({ name: 'history' }); break;
    case 'checklist': go({ name: 'checklist', step: 0, answers: content.checklist.steps.map(() => null) }); break;

    // "Before you move". "No" goes straight on; "yes" shows what to do, then "next" goes on.
    case 'check': {
      if (v.name !== 'checklist' || v.step >= v.answers.length) break;
      v.answers[v.step] = d.v === 'yes';
      if (d.v === 'no') v.step++;
      break;
    }
    case 'check-next': if (v.name === 'checklist') v.step = Math.min(v.step + 1, v.answers.length); break;
    case 'check-step': if (v.name === 'checklist') v.step = Number(d.i); break;
    case 'check-restart': if (v.name === 'checklist') Object.assign(v, { step: 0, answers: v.answers.map(() => null) }); break;

    case 'shape': { // a shape tile: one side opens plans, two sides ask which side first
      const shape = content.shapes[Number(d.i)];
      if (!shape) break;
      if (shape.sides.length === 1) openPlans({ kind: 'shape', side: shape.sides[0].id });
      else { app.sheet = { kind: 'side', shape: Number(d.i) }; focusSoon('.sides .tile'); }
      break;
    }
    case 'side': openPlans({ kind: 'shape', side: d.id! }); break;
    case 'close': app.sheet = null; break;

    case 'describe': if (!clock.running()) clock.start(); go({ name: 'questions', answers: defaultAnswers(content) }); break;
    case 'answer': if (v.name === 'questions') v.answers[d.q!] = d.o!; break;
    case 'show-answers': if (v.name === 'questions') openPlans({ kind: 'questions', answers: { ...v.answers } }); break;

    case 'passer': if (v.name === 'endgame') v.passer = d.o as Passer; break;
    case 'piece': {
      if (v.name !== 'endgame') break;
      const counts = v.pieces[d.w as 'me' | 'them'], kind = d.k as PieceKind;
      counts[kind] = (counts[kind] + 1) % (PIECE_MAX[kind] + 1);
      focusSoon(`[data-a="piece"][data-w="${d.w}"][data-k="${d.k}"]`);
      break;
    }
    case 'show-endgame': {
      if (v.name !== 'endgame') break;
      const noPawns = v.passer === 'NoPawns';
      const answer = resolveEndgame(v.pieces, noPawns, content);
      const label = piecesLabel(v.pieces, noPawns);
      if (answer.askGroup) { // bishops: ask "same colour squares?" first
        v.pending = { label, first: answer.first };
        app.sheet = { kind: 'group', group: answer.askGroup };
        focusSoon('.eopt');
      } else {
        openEndgame(answer.type!, answer.first, label);
      }
      break;
    }
    case 'end': openEndgame(d.id!); break;

    case 'pick': if (v.name === 'plans') Object.assign(v, { index: Number(d.i), showHow: false, step: 0, whyOpen: false }); break;
    case 'why': if (v.name === 'plans') v.whyOpen = true; break;
    case 'how': if (v.name === 'plans') Object.assign(v, { showHow: !v.showHow, step: 0 }); break;
    case 'step': if (v.name === 'plans') v.step = Number(d.i); break;

    case 'crumb': {
      const src = v.name === 'plans' ? v.source : null;
      if (d.to === 'middlegame') go({ name: 'middlegame' });
      else if (d.to === 'endgame') go({ name: 'endgame', passer: src?.kind === 'endgame' ? src.passer : 'None', pieces: (src?.kind === 'endgame' && src.pieces) || noPieces() });
      else if (d.to === 'questions') go({ name: 'questions', answers: src?.kind === 'questions' ? { ...src.answers } : defaultAnswers(content) });
      break;
    }

    case 'helped': {
      const history = load('history');
      if (history[Number(d.i)]) history[Number(d.i)].helped = d.v === '1';
      save('history', history);
      break;
    }
    case 'reopen': {
      const entry = load('history')[Number(d.i)];
      if (!entry) break;
      const { ids, context } = plansFor(entry.source, content);
      go({ name: 'plans', source: entry.source, ids, context, index: 0, showHow: false, step: 0, seenBefore: {}, whyOpen: false, secs: null });
      break;
    }
    case 'export': download(`pawnbreak-history-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll(), null, 2)); break;

    case 'debug': app.debug = !app.debug; save('debug', app.debug); break;
    case 'clear-history': save('seen', {}); save('history', []); clock.stop(); go({ name: 'home' }); break;
  }
}

/** Debug mode: jump straight to a phase 5 storyboard's plans (or its questions). */
export function openStoryboard(id: string): void {
  const s = content.storyboards.find((x) => x.id === id);
  if (!s) return;
  if (s.seenBefore) { // pretend the plan was seen often, to show the shrunk card
    const seen = load('seen');
    seen[s.seenBefore] = Math.max(seen[s.seenBefore] || 0, content.settings.shrinkAfter);
    save('seen', seen);
  }
  clock.start();
  if (s.shapeSide) { go({ name: 'middlegame' }); openPlans({ kind: 'shape', side: s.shapeSide }); }
  else if (s.answers) { go({ name: 'questions', answers: { ...s.answers } }); }
  else { go({ name: 'endgame', passer: s.passedPawns ?? 'None', pieces: noPieces() }); openPlans({ kind: 'endgame', end: s.endgame!, passer: s.passedPawns ?? 'None' }); }
}
