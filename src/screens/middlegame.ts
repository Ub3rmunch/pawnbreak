// "Which shape are your pawns in?" and the "Which side are you on?" sheet.
import { shapePicture, swapSides } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import type { Shape, Square } from '../types.ts';

/** Side 0 is drawn as written in shapes.yaml; side 1 is the same pawns seen from the other side. */
export function sidePawns(shape: Shape, sideIndex: number): [Square[], Square[]] {
  return sideIndex === 0 ? [shape.mine, shape.theirs] : swapSides(shape.mine, shape.theirs);
}

export function middlegameScreen(): string {
  const tiles = content.shapes.map((s, i) =>
    `<button class="tile" data-a="shape" data-i="${i}">${shapePicture(s.mine, s.theirs, false, s.label)}<span class="name">${esc(s.label)}</span><kbd>${i + 1}</kbd></button>`).join('');
  return `<h2>Which shape are your pawns in?</h2><p class="lead">Look at the middle files. You'll pick your side next.</p>
  <div class="grid">${tiles}</div>
  <button class="none" data-a="describe">None of these. Describe the pawns instead <kbd>0</kbd></button>`;
}

export function sideSheet(shapeIndex: number): string {
  const shape = content.shapes[shapeIndex];
  const tiles = shape.sides.map((side, i) => {
    const [mine, theirs] = sidePawns(shape, i);
    return `<button class="tile" data-a="side" data-id="${side.id}">${shapePicture(mine, theirs, true, side.label)}<span class="name">${esc(side.label)}</span><kbd>${i + 1}</kbd></button>`;
  }).join('');
  return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="Which side are you on?" data-stop="1">
  <h2>Which side are you on?</h2><p class="lead">${esc(shape.label)}. Your pawns are on the orange squares, at the bottom.</p>
  <div class="sides">${tiles}</div></div></div>`;
}
