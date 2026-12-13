// History: every plan the user opened, with a one-tap "Did it help?" for the trial log.
import { esc } from '../html.ts';
import { app } from '../state.ts';
import { load } from '../store.ts';

export function historyScreen(): string {
  const entries = load('history');
  if (!entries.length) {
    return `<h2>History</h2><div class="empty">No plans yet. Each plan you open shows up here, so you can tell us if it helped.</div>`;
  }
  const rows = entries.map((x, i) => {
    const when = new Date(x.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const timing = app.debug && x.secs != null ? `, found in ${x.secs} s` : '';
    return `<div class="row"><div><b>${esc(x.first)}</b><small>${esc(x.context)}, ${when}${timing}</small></div>
    <div class="yn" role="group" aria-label="Did it help?"><button class="${x.helped === true ? 'on' : ''}" aria-pressed="${x.helped === true}" data-a="helped" data-i="${i}" data-v="1">Yes</button><button class="${x.helped === false ? 'on' : ''}" aria-pressed="${x.helped === false}" data-a="helped" data-i="${i}" data-v="0">No</button></div>
    <button class="ghost" data-a="reopen" data-i="${i}">Open</button></div>`;
  }).join('');
  return `<h2>History</h2><p class="lead">Did the first plan help? One tap each.</p><div class="list">${rows}</div>
  <div class="acts" style="margin-top:16px"><button class="ghost" data-a="export">Export history (JSON file)</button></div>`;
}
