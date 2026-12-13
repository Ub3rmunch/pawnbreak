// Home: the three phases as big tiles, then smaller rows (Before you move, History).
import { singlePiece } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import { load } from '../store.ts';

export function homeScreen(): string {
  const checks = content.checklist.steps.length;
  return `<h1>Stuck? Pick the phase.</h1><p class="lead">Nothing obvious on the board. Let's find you a plan.</p>
  <div class="home">
    <button class="tile" data-a="opening">${singlePiece('wP', 'var(--opening)')}<span class="name">Opening</span><small>Getting your pieces out</small><kbd>O</kbd></button>
    <button class="tile" data-a="middlegame">${singlePiece('wN', 'var(--middlegame)')}<span class="name">Middlegame</span><small>Pawns still on, pieces out</small><kbd>M</kbd></button>
    <button class="tile" data-a="endgame">${singlePiece('wK', 'var(--endgame)')}<span class="name">Endgame</span><small>A few pieces left</small><kbd>E</kbd></button>
  </div>
  <div class="rows">
    <button data-a="checklist"><span>${esc(content.checklist.title)}</span><small>${checks} quick checks <kbd>C</kbd></small></button>
    <button data-a="history"><span>History</span><small>${load('history').length} past plans ›</small></button>
  </div>
  <p class="fine">For study, casual, daily and bot games. Rated live games on chess.com and lichess don't allow outside help.</p>`;
}
