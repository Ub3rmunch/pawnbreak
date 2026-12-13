import { singlePiece } from '../board/board.ts';
import { load } from '../store.ts';

export function homeScreen(): string {
  return `<h1>Stuck? Pick the phase.</h1><p class="lead">Nothing obvious on the board. Let's find you a plan.</p>
  <div class="home">
    <button class="tile" data-a="middlegame">${singlePiece('wN', false)}<span class="name">Middlegame</span><small>Pawns still on, pieces out</small><kbd>M</kbd></button>
    <button class="tile" data-a="endgame">${singlePiece('wK', true)}<span class="name">Endgame</span><small>A few pieces left</small><kbd>E</kbd></button>
  </div>
  <div class="rows">
    <button data-a="learn"><span>Learn the pawn shapes</span><small>For between games ›</small></button>
    <button data-a="history"><span>History</span><small>${load('history').length} past plans ›</small></button>
  </div>
  <p class="fine">For study, casual, daily and bot games. Rated live games on chess.com and lichess don't allow outside help.</p>`;
}
