// "Before you move": every question on one page, so it can be scanned at a glance.
// Answering shows more: a yes opens what to do. "How to check" opens on request.
// It ends on "you need a plan" and links nowhere else, on purpose.
import { content } from '../content.ts';
import { esc } from '../html.ts';
import type { View } from '../state.ts';

type ChecklistView = Extract<View, { name: 'checklist' }>;

function question(v: ChecklistView, i: number): string {
  const s = content.checklist.steps[i], answer = v.answers[i];
  const next = v.answers.indexOf(null) === i; // the keys Y and N answer this one
  const yn = (val: 'yes' | 'no') => {
    const on = answer === (val === 'yes');
    const key = next ? ` <kbd>${val === 'yes' ? 'Y' : 'N'}</kbd>` : '';
    return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-a="check" data-i="${i}" data-v="${val}">${val === 'yes' ? 'Yes' : 'No'}${key}</button>`;
  };
  const state = answer === true ? 'yes' : answer === false ? 'no' : next ? 'next' : '';
  const todo = answer === true ? `<div class="todo"><b>Do this:</b> ${esc(s.yes)}</div>` : '';
  return `<li class="ckq ${state}">
    <div class="ckrow"><span class="n">${i + 1}</span><h2 id="q-${s.id}">${esc(s.ask)}</h2>
      <div class="seg ckyn" role="group" aria-labelledby="q-${s.id}">${yn('yes')}${yn('no')}</div></div>
    <details><summary>How to check</summary><ul class="look">${s.look.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>
    ${todo}</li>`;
}

/** Shown once every question has an answer. */
function ending(v: ChecklistView): string {
  if (v.answers.includes(null)) return '';
  const { end, found } = content.checklist;
  const e = v.answers.includes(true) ? found : end;
  return `<div class="ckend" role="status"><h2>${esc(e.title)}</h2><p class="big">${esc(e.text)}</p>
  <button class="ghost" data-a="check-restart">Check again <kbd>R</kbd></button></div>`;
}

export function checklistScreen(v: ChecklistView): string {
  const { title, lead, steps } = content.checklist;
  return `<h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p>
  <ol class="cklist">${steps.map((_, i) => question(v, i)).join('')}</ol>${ending(v)}`;
}
