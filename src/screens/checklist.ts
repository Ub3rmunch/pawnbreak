// "Before you move": one yes/no question at a time. A yes shows what to do.
// It ends on "you need a plan" and links nowhere else, on purpose.
import { content } from '../content.ts';
import { esc } from '../html.ts';
import type { View } from '../state.ts';

type ChecklistView = Extract<View, { name: 'checklist' }>;

/** The row of dots at the top: one per question plus the end. Each jumps to its question. */
function pips(v: ChecklistView): string {
  const { steps } = content.checklist;
  const dot = (i: number, label: string) => {
    const a = v.answers[i];
    const state = i === v.step ? 'cur' : a === true ? 'yes' : a === false ? 'no' : '';
    const said = a === true ? ', yes' : a === false ? ', no' : '';
    return `<button class="pip ${state}" data-a="check-step" data-i="${i}" aria-label="${esc(label + said)}" ${i === v.step ? 'aria-current="step"' : ''}>${i < steps.length ? i + 1 : '✓'}</button>`;
  };
  return `<nav class="pips" aria-label="Questions">${steps.map((_, i) => dot(i, `Question ${i + 1}`)).join('<i></i>')}<i></i>${dot(steps.length, 'End')}</nav>`;
}

function question(v: ChecklistView): string {
  const { steps } = content.checklist;
  const s = steps[v.step], answer = v.answers[v.step];
  const yn = (val: 'yes' | 'no', key: string) =>
    `<button class="${answer === (val === 'yes') ? 'on' : ''}" aria-pressed="${answer === (val === 'yes')}" data-a="check" data-v="${val}">${val === 'yes' ? 'Yes' : 'No'} <kbd>${key}</kbd></button>`;
  const todo = answer === true
    ? `<div class="todo" role="status"><b>Do this:</b> ${esc(s.yes)}</div>
       <div class="gorow"><button class="go" data-a="check-next">${v.step + 1 < steps.length ? 'Next question' : 'Finish'} <kbd>Enter</kbd></button></div>`
    : '';
  return `<div class="ck"><p class="ckn">Question ${v.step + 1} of ${steps.length}</p>
  <h2>${esc(s.ask)}</h2>
  <ul class="look">${s.look.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
  <div class="seg ckyn">${yn('yes', 'Y')}${yn('no', 'N')}</div>${todo}</div>`;
}

function ending(v: ChecklistView): string {
  const { steps, end, found } = content.checklist;
  const yesSteps = steps.filter((_, i) => v.answers[i] === true);
  const e = yesSteps.length ? found : end;
  const list = yesSteps.length ? `<ul class="look">${yesSteps.map((s) => `<li>${esc(s.yes)}</li>`).join('')}</ul>` : '';
  return `<div class="ck end"><h2>${esc(e.title)}</h2>${list}<p class="big">${esc(e.text)}</p>
  <div class="acts"><button class="ghost" data-a="check-restart">Check again <kbd>R</kbd></button></div></div>`;
}

export function checklistScreen(v: ChecklistView): string {
  const { title, lead, steps } = content.checklist;
  return `<h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p>${pips(v)}
  ${v.step < steps.length ? question(v) : ending(v)}`;
}
