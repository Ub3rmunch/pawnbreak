// The plans screen: the ranked list on the left, the big board on the right.
import { drawBoard, pawnFen } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import { findSide } from '../logic/rank.ts';
import { app, type View } from '../state.ts';
import type { Evidence, Plan } from '../types.ts';
import { richText, type TextContext } from '../text/rich.ts';
import { sidePawns } from './middlegame.ts';

type PlansView = Extract<View, { name: 'plans' }>;

/** Text about the plan's own board (or no board: you play White). */
// `links`: hover links only where the text's own board is the big one on screen.
const planContext = (p: Plan, links = true): TextContext => ({ fen: p.board?.fen, youAreBlack: !!p.board?.flip, links });
const stepContext = (step: { fen: string }, p: Plan, links = true): TextContext => ({ fen: step.fen, youAreBlack: !!p.board?.flip, links });
const rich = (text: string, p: Plan, links = true) => richText(text, planContext(p, links));

const EVIDENCE_LABEL: Record<Evidence, [string, string]> = {
  tested: ['Tested', '#7fd36b'], thin: ['Thin evidence', '#e9c53b'], untested: ['Untested', '#c9c3b4'], gap: ['No plan yet', '#ff8c84'],
};

function boardPane(v: PlansView, p: Plan): string {
  if (v.showHow && p.how) {
    const step = p.how[v.step];
    const steps = p.how.map((h, i) =>
      `<button class="step ${i === v.step ? 'on' : ''}" data-a="step" data-i="${i}">${drawBoard(h, h.text)}<span><b>${i + 1}.</b> ${richText(h.text, stepContext(h, p, false))}</span></button>`).join('');
    return `<div class="frame">${drawBoard(step, step.text, { coords: true })}</div><p class="cap"><b>Step ${v.step + 1} of ${p.how.length}.</b> ${richText(step.text, stepContext(step, p))}</p>
    <div class="steps">${steps}</div>`;
  }
  if (p.board) return `<div class="frame">${drawBoard(p.board, p.verdict, { coords: true })}</div>`;
  if (v.source.kind === 'shape') {
    // No worked board yet: show the user's pawn shape instead.
    const { shape, index } = findSide(v.source.side, content);
    const [mine, theirs] = sidePawns(shape, index);
    const caption = p.evidence === 'gap' ? 'Your pawns are on the orange squares.' : 'Your pawns are on the orange squares. A worked example board is coming.';
    return `<div class="frame">${drawBoard({ fen: pawnFen(mine, theirs), flip: false }, shape.label, { highlight: mine })}</div><p class="cap">${caption}</p>`;
  }
  return `<div class="frame">${drawBoard({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', flip: false }, 'Empty board')}</div><p class="cap">A worked example board is coming.</p>`;
}

function planCard(v: PlansView, id: string, i: number): string {
  const p = content.plans[id];
  const open = i === v.index;
  // Opening ideas come in order, so they get numbers. Other plans are alternatives:
  // numbers would read as steps of one plan (Ahmed), so they get none.
  const badge = v.source.kind === 'opening' ? `<span class="n">${i + 1}</span>` : '';
  const header = `<div class="hd">${badge}<span class="v">${rich(p.verdict, p, open)}</span></div>`;
  if (!open) return `<button class="idea" data-a="pick" data-i="${i}">${header}</button>`;

  const seen = v.seenBefore[id] || 0;
  const shrunk = seen >= content.settings.shrinkAfter && !v.whyOpen; // seen often: show the verdict only
  let body = header;
  if (app.debug) {
    const [word, colour] = EVIDENCE_LABEL[p.evidence];
    body += `<p class="dbg"><span style="color:${colour}">● ${word}.</span> ${esc(p.evidenceNote)}</p>`;
  }
  if (shrunk) {
    body += `<p class="seen">You've seen this ${seen} times.</p><div class="acts"><button class="ghost" data-a="why">Why, and when to wait</button></div>`;
  } else {
    body += `<p class="why"><b>Why it works:</b> ${rich(p.why, p)}</p>`;
    if (p.waitIf) body += `<p class="wait"><b>Wait if</b> ${rich(p.waitIf, p)}.</p>`;
  }
  const buttons: string[] = [];
  if (p.how) buttons.push(`<button class="ghost" data-a="how">${v.showHow ? 'Back to the idea' : 'Show me how'} <kbd>H</kbd></button>`);
  if (p.evidence === 'gap' && v.source.kind === 'shape') buttons.push(`<button class="go" style="margin:0" data-a="describe">Describe the pawns instead</button>`);
  // The Opening's last idea says "the opening is over": offer the next phase.
  if (v.source.kind === 'opening' && i === v.ids.length - 1) buttons.push(`<button class="go" style="margin:0" data-a="middlegame">Go to Middlegame <kbd>M</kbd></button>`);
  if (buttons.length) body += `<div class="acts">${buttons.join('')}</div>`;
  return `<div class="idea on">${body}</div>`;
}

export function plansScreen(v: PlansView): string {
  const p = content.plans[v.ids[v.index]];
  const countLine = v.source.kind === 'endgame' && v.source.passer !== 'NoPawns' ? `<div class="count">${esc(content.settings.countLine)}</div>` : '';
  const ordered = v.source.kind === 'opening';
  const keys = v.ids.length > 1
    ? `<p class="keys"><kbd>←</kbd> <kbd>→</kbd>${ordered ? ` or <kbd>1</kbd>–<kbd>${v.ids.length}</kbd>` : ''} switch ${ordered ? 'ideas' : 'plans'}</p>` : '';
  // Alternatives, not steps: an "or" between the cards says so.
  const cards = v.ids.map((id, i) => planCard(v, id, i)).join(ordered ? '' : '<p class="or" aria-hidden="true">or</p>');
  const timing = app.debug && v.secs != null ? `<p class="dbg">Found in ${v.secs} s</p>` : '';
  return `<div class="plans"><section class="blist" aria-label="Plans">${countLine}${cards}
  ${keys}${timing}</section>
  <section class="bpane" aria-label="Board">${boardPane(v, p)}</section></div>`;
}
