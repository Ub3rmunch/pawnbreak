// Starts the app: draws the current screen into <main>, and sends clicks and keys to actions.ts.
import './style/fonts.css';
import './style/base.css';
import './style/screens.css';
import './style/plans.css';
import { act, openStoryboard } from './actions.ts';
import { highlightSquares } from './board/board.ts';
import { pieceSprite } from './board/sprite.ts';
import { content } from './content.ts';
import { esc } from './html.ts';
import { handleKey } from './keys.ts';
import { endgameScreen, groupSheet } from './screens/endgame.ts';
import { checklistScreen } from './screens/checklist.ts';
import { breadcrumbs } from './screens/header.ts';
import { historyScreen } from './screens/history.ts';
import { homeScreen } from './screens/home.ts';
import { middlegameScreen, sideSheet } from './screens/middlegame.ts';
import { plansScreen } from './screens/plans.ts';
import { questionsScreen } from './screens/questions.ts';
import { app, clock, startHistory } from './state.ts';

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

function screen(): string {
  const v = app.view;
  switch (v.name) {
    case 'home': return homeScreen();
    case 'middlegame': return middlegameScreen();
    case 'questions': return questionsScreen(v.answers);
    case 'endgame': return endgameScreen(v.passer, v.pieces);
    case 'plans': return plansScreen(v);
    case 'history': return historyScreen();
    case 'checklist': return checklistScreen(v);
  }
}

export function render(): void {
  let html = screen();
  if (app.sheet?.kind === 'side') html += sideSheet(app.sheet.shape);
  if (app.sheet?.kind === 'group') html += groupSheet(app.sheet.group);
  $('#main').innerHTML = html;
  $('#trail').innerHTML = breadcrumbs();
  const v = app.view.name;
  $('#nRecent').classList.toggle('on', v === 'history');
  $('#timer').hidden = !(app.debug && clock.running());
  $('#dbgT').setAttribute('aria-pressed', String(app.debug));
  $('#dbgBox').style.display = app.debug ? 'contents' : 'none';
}

function start(): void {
  document.body.insertAdjacentHTML('afterbegin', pieceSprite());

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const button = target.closest<HTMLElement>('[data-a]');
    if (!button) return;
    // A click inside a sheet must not close it: only clicks on the dark backdrop do.
    if (button.dataset.a === 'close' && target.closest('[data-stop]')) return;
    act(button.dataset.a!, { ...button.dataset });
    render();
  });
  // Hovering a board word in plan text ("c-file", "their c-pawn") lights up its squares on the big board.
  const boardOf = () => document.querySelector<SVGSVGElement>('.bpane .frame svg');
  document.addEventListener('mouseover', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('.term');
    const svg = boardOf();
    if (svg) highlightSquares(svg, t?.dataset.sq?.split(' ') ?? []);
  });
  document.addEventListener('keydown', (e) => { if (handleKey(e)) render(); });

  $('#brand').onclick = () => { act('home'); render(); };
  $('#nRecent').onclick = () => { act('history'); render(); };
  $('#dbgT').onclick = () => { act('debug'); render(); };
  $('#reset').onclick = () => { act('clear-history'); render(); };

  const stories = $<HTMLSelectElement>('#story');
  stories.innerHTML += content.storyboards.map((s) => `<option value="${s.id}">${esc(s.phase)}: ${esc(s.title)}</option>`).join('');
  stories.onchange = () => { const id = stories.value; stories.value = ''; openStoryboard(id); render(); };

  // The debug timer ticks while the user looks for a plan.
  setInterval(() => { if (app.debug && clock.running()) $('#timer').textContent = clock.seconds() + ' s'; }, 500);

  startHistory(render);
  render();

  // Keep a copy of the app for offline use (only in the built site, not while developing).
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
}

start();
