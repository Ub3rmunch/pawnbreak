// Learn: the pawn shapes and endgames, for between games.
import { pieceIcons, shapePicture } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import { load } from '../store.ts';
import type { Shape } from '../types.ts';
import { sidePawns } from './middlegame.ts';

export function learnScreen(): string {
  const seen = load('seen');
  // Times met = for each side, the most-shown plan's count, summed over sides.
  const met = (s: Shape) => s.sides.reduce((sum, side) => sum + side.plans.reduce((m, id) => Math.max(m, seen[id] || 0), 0), 0);
  const shapes = content.shapes.map((s, i) =>
    `<button class="tile" data-a="learn-shape" data-i="${i}">${shapePicture(s.mine, s.theirs, false, s.label)}<span class="name">${esc(s.label)}</span><small style="color:var(--mute)">${met(s) ? `You've met it ${met(s)} times` : 'Not met yet'}</small></button>`).join('');
  const groups = content.groups.map((g) =>
    `<button class="tile" data-a="group" data-id="${g.id}">${pieceIcons(g.icons)}<span class="name">${esc(g.label)}</span></button>`).join('');
  // Only the two basic mates: "Something else" has no plan to learn.
  const mates = content.noPawnGroups.filter((g) => g.type && g.type.startsWith('mate')).map((g) =>
    `<button class="tile" data-a="group" data-id="${g.id}">${pieceIcons(g.icons)}<span class="name">${esc(g.label)}</span></button>`).join('');
  return `<h2>Learn the pawn shapes</h2><p class="lead">For between games: how to spot each shape and what to do in it.</p>
  <div class="grid">${shapes}</div>
  <h2 style="margin-top:32px">Endgames</h2><div class="eg">${groups}</div>
  <h2 style="margin-top:32px">No pawns left</h2><div class="eg">${mates}</div>`;
}

export function learnShapeScreen(index: number): string {
  const sh = content.shapes[index];
  const sides = sh.sides.map((side, i) => {
    const [mine, theirs] = sidePawns(sh, i);
    const plans = side.plans.map((id) =>
      `<button class="row" data-a="side" data-id="${side.id}"><span>${esc(content.plans[id].verdict)}</span><span aria-hidden="true">›</span></button>`).join('');
    return `<div class="side-h">${shapePicture(mine, theirs, sh.sides.length > 1, side.label)}<h3>${esc(side.label || 'Both sides')}</h3></div>
    <div class="list">${plans}</div>`;
  }).join('');
  return `<div class="learn"><div class="frame" style="width:100%">${shapePicture(sh.mine, sh.theirs, false, sh.label)}</div><div><h2>${esc(sh.label)}</h2><p class="why"><b>How to spot it:</b> ${esc(sh.spot)}</p>
  ${sides}</div></div>`;
}
