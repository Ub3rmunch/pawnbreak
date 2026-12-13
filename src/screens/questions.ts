// "Describe the pawns": 5 questions with the usual answer already picked.
import { content } from '../content.ts';
import { esc } from '../html.ts';
import type { Answers } from '../logic/rank.ts';

export function questionsScreen(answers: Answers): string {
  const rows = content.questions.map((q) => {
    const buttons = q.answers.map((a) =>
      `<button class="${answers[q.id] === a ? 'on' : ''}" aria-pressed="${answers[q.id] === a}" data-a="answer" data-q="${q.id}" data-o="${esc(a)}">${esc(a)}</button>`).join('');
    return `<div class="q"><p>${esc(q.text)}</p><div class="seg" role="group" aria-label="${esc(q.text)}">${buttons}</div></div>`;
  }).join('');
  return `<h2>Describe the pawns</h2><p class="lead">The usual answer is picked. Change only what's different.</p>
  <div class="qs">${rows}
  <button class="go" data-a="show-answers">Show me plans <kbd>Enter</kbd></button></div>`;
}
