// The breadcrumb trail at the top ("Middlegame › Your lone d-pawn").
import { esc } from '../html.ts';
import { app, type PlanSource } from '../state.ts';

/** The phase each way into the plans screen belongs to: [crumb text, action that opens it]. */
const PHASE: Record<PlanSource['kind'], [string, string]> = {
  opening: ['Opening', 'opening'],
  shape: ['Middlegame', 'middlegame'],
  questions: ['Middlegame', 'middlegame'],
  endgame: ['Endgame', 'endgame'],
};

export function breadcrumbs(): string {
  const v = app.view;
  const crumbs: [string, string | null][] = [];
  if (v.name === 'middlegame' || v.name === 'questions') crumbs.push(PHASE.shape);
  if (v.name === 'endgame') crumbs.push(PHASE.endgame);
  if (v.name === 'questions') crumbs.push(['Your description', 'questions']);
  if (v.name === 'plans') {
    const kind = v.source.kind;
    if (kind === 'opening') crumbs.push([PHASE.opening[0], null]); // the Opening has no screen before its plans
    else {
      crumbs.push(PHASE[kind]);
      if (kind === 'questions') crumbs.push(['Your description', 'questions']);
      else crumbs.push([v.context, PHASE[kind][1]]);
    }
  }
  if (v.name === 'history') crumbs.push(['History', null]);
  if (v.name === 'checklist') crumbs.push(['Before you move', null]);
  return crumbs.map(([text, to], i) => {
    const sep = i ? '<span aria-hidden="true">›</span>' : '';
    const link = to && (i < crumbs.length - 1 || v.name === 'plans');
    return sep + (link ? `<button data-a="crumb" data-to="${to}">${esc(text)}</button>` : `<span>${esc(text)}</span>`);
  }).join('');
}
