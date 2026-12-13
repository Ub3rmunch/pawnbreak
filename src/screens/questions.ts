// "Describe the pawns": 5 questions with the usual answer already picked.
// Each answer is a small picture of pawns (from questions.yaml), so you can match it to your board.
import { drawBoard, pawnFen } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import type { Answers } from '../logic/rank.ts';
import type { PawnPicture } from '../types.ts';

/** Ranks 3 to 6 and files b to g: the middle of the board, where these questions are decided. */
export const pawnPicture = (p: PawnPicture, label: string, decorative = false) =>
  drawBoard({ fen: pawnFen(p.mine, p.theirs), flip: false, marks: p.marks.map((s) => [s, 'target']) }, label, { ranks: [3, 6], files: ['b', 'g'], className: 'pic', decorative });

export function questionsScreen(answers: Answers): string {
  const rows = content.questions.map((q) => {
    const buttons = q.answers.map((a) => {
      const on = answers[q.id] === a;
      return `<button class="ans ${on ? 'on' : ''}" aria-pressed="${on}" data-a="answer" data-q="${q.id}" data-o="${esc(a)}">${pawnPicture(q.pictures[a], a, true)}<span>${esc(a)}</span></button>`;
    }).join('');
    return `<div class="q"><p>${esc(q.text)}</p><div class="seg pics" role="group" aria-label="${esc(q.text)}">${buttons}</div></div>`;
  }).join('');
  return `<h2>Describe the pawns</h2><p class="lead">The usual answer is picked. Change only what's different.</p>
  <div class="qs">${rows}</div>
  <div class="gorow"><button class="go" data-a="show-answers">Show me plans <kbd>Enter</kbd></button></div>`;
}
