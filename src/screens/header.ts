// The breadcrumb trail at the top ("Middlegame › Your lone d-pawn").
import { content } from '../content.ts';
import { esc } from '../html.ts';
import { app } from '../state.ts';

export function breadcrumbs(): string {
  const v = app.view;
  const kind = v.name === 'plans' ? v.source.kind : null;
  const crumbs: [string, string | null][] = [];
  if (v.name === 'middlegame' || v.name === 'questions' || (kind && kind !== 'endgame')) crumbs.push(['Middlegame', 'middlegame']);
  if (v.name === 'endgame' || kind === 'endgame') crumbs.push(['Endgame', 'endgame']);
  if (v.name === 'questions' || kind === 'questions') crumbs.push(['Your description', 'questions']);
  if (v.name === 'plans' && kind !== 'questions') crumbs.push([v.context, kind === 'shape' ? 'middlegame' : 'endgame']);
  if (v.name === 'learn' || v.name === 'learn-shape') crumbs.push(['Learn', 'learn']);
  if (v.name === 'learn-shape') crumbs.push([content.shapes[v.index].label, null]);
  if (v.name === 'history') crumbs.push(['History', null]);
  return crumbs.map(([text, to], i) => {
    const sep = i ? '<span aria-hidden="true">›</span>' : '';
    const link = to && (i < crumbs.length - 1 || v.name === 'plans');
    return sep + (link ? `<button data-a="crumb" data-to="${to}">${esc(text)}</button>` : `<span>${esc(text)}</span>`);
  }).join('');
}
